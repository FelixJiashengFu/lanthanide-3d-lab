"""Optional local Qwen. No model pulls, auto-discovery of remote endpoints or cloud fallback."""
import http.client
import json
import os
import shutil
import socket
import subprocess
import time
from contextlib import contextmanager

MODEL = "qwen3:0.6b"
LESSONS = {"配位几何", "结构测定", "离子磁性", "发光寿命", "溶液平衡", "AI 引擎"}


def local_request(port, path, payload=None, timeout=3):
    # Only this machine is contacted. http.client neither uses proxy settings nor follows redirects.
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    try:
        body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode()
        conn.request("GET" if body is None else "POST", path, body, {"Content-Type": "application/json"})
        reply = conn.getresponse()
        if reply.status != 200:
            raise OSError("Ollama 未能完成请求。")
        return json.loads(reply.read(256 * 1024))
    finally:
        conn.close()


def available(port):
    # https://docs.ollama.com/api/tags
    try:
        models = local_request(port, "/api/tags").get("models", [])
        return any(m.get("name") == MODEL and not m.get("remote_host") and not m.get("remote_model")
                   and m.get("size", 0) > 0 for m in models)
    except (ValueError, OSError, http.client.HTTPException, AttributeError, TypeError):
        return False


@contextmanager
def local_tutor(start, port):
    if not start:
        yield port if port and available(port) else None
        return
    binary = shutil.which("ollama")
    if not binary:
        print("Ollama not installed. Only numerical engines will be enabled.")
        yield None
        return
    # The child inherits the user's existing model directory. No changes to global settings.
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    process = subprocess.Popen(
        [binary, "serve"], env={
            **os.environ, "OLLAMA_HOST": f"127.0.0.1:{port}", "OLLAMA_NO_CLOUD": "1",
            "OLLAMA_NOPRUNE": "1", "OLLAMA_NUM_PARALLEL": "1",
            "CUDA_VISIBLE_DEVICES": "-1", "ROCR_VISIBLE_DEVICES": "-1",
        }, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    try:
        deadline = time.monotonic() + 25
        found = False
        while process.poll() is None and time.monotonic() < deadline:
            try:
                local_request(port, "/api/tags", timeout=8)
                found = available(port)
                break
            except (OSError, http.client.HTTPException, ValueError):
                time.sleep(.25)
        if not found:
            print(f"Local {MODEL} not found. Numerical engines are independent of Ollama.")
        yield port if found else None
    finally:
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


def explain(port, request):
    if not isinstance(request, dict) or set(request) != {"lesson", "facts", "question"}:
        raise ValueError("请提供实验主题、读数与问题。")
    lesson, facts, question = (request[k] for k in ("lesson", "facts", "question"))
    if (not all(isinstance(x, str) and x.strip() for x in (lesson, facts, question))
            or lesson not in LESSONS or len(question) > 300 or len(facts) > 1200):
        raise ValueError("请核对实验主题，问题限 300 字。")
    if not port or not available(port):
        raise OSError("本机未加载 Qwen3。")
    # https://docs.ollama.com/api/chat
    reply = local_request(port, "/api/chat", {
        "model": MODEL, "think": False, "stream": False, "keep_alive": "2m",
        "options": {"temperature": 0.1, "num_predict": 280, "num_ctx": 2048, "num_gpu": 0, "num_thread": 4},
        "messages": [
            {"role": "system", "content": (
                "你是镧系化学实验助教。只用简体中文，依据给出的读数和边界直接回答问题，限三句话。"
                "不要引入额外数值，不要声称做过实验、量化计算或查阅文献。证据不足请说明。"
                "最后给一个可通过本页调参检查的建议。"
            )},
            {"role": "user", "content": f"实验：{lesson}\n已知信息：{facts}\n问题：{question}"},
        ],
    }, timeout=90)
    answer = reply.get("message", {}).get("content", "").strip()
    if not answer or reply.get("done") is not True:
        raise OSError("未收到完整的本地回复。")
    return {"model": MODEL, "answer": answer[:2000], "truncated": reply.get("done_reason") == "length"}
