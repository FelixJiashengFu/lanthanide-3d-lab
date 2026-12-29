"""Serve the built single-file lab and its three model endpoints on loopback only."""
import argparse
import json
import sys
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib.util import find_spec
from threading import Lock

from calculators import calculate
from systems import Job
from tutor import MODEL, explain, local_tutor
from weights import MODULES, ROOT, checkpoint, verify

HTML = ROOT / "outputs/lanthanide-3d-lab.html"
API = "/api/orbital/"
MAX_BYTES = 8192


def detect():
    enabled = []
    for name, module in MODULES.items():
        try:
            if find_spec(module) and find_spec("torch") and find_spec("ase"):
                verify(*checkpoint(name))
                enabled.append(name)
        except (OSError, ValueError) as error:
            print(f"{name} unavailable: {error}", file=sys.stderr)
    return enabled


# Local classroom launcher only, never a public HTTP service.
# https://docs.python.org/3/library/http.server.html
class LabServer(ThreadingHTTPServer):
    def __init__(self, port, html, engines, tutor_port=None):
        super().__init__(("127.0.0.1", port), Handler)
        self.host = f"127.0.0.1:{self.server_port}"
        self.origin = "http://" + self.host
        self.engines = engines
        self.tutor_port = tutor_port
        self.busy = Lock()
        self.chat_busy = Lock()
        self.html = html.replace(
            "<head>", '<head><meta name="orbital-local" content="1">', 1
        ).encode("utf-8")


class Handler(BaseHTTPRequestHandler):
    server: LabServer
    timeout = 15

    def send(self, status, body):
        is_html = isinstance(body, bytes)
        payload = body if is_html else json.dumps(body, ensure_ascii=False, allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", ("text/html" if is_html else "application/json") + "; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; "
                         "style-src 'unsafe-inline'; font-src data:; img-src data:; "
                         "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(payload)

    def allowed(self):
        return (self.headers.get_all("Host") == [self.server.host]
                and self.headers.get("Origin", self.server.origin) == self.server.origin
                and self.headers.get("Sec-Fetch-Site") in (None, "none", "same-origin"))

    def do_GET(self):
        if not self.allowed():
            return self.send(403, {"error": "仅允许使用本机实验室页面。"})
        if self.path == "/":
            return self.send(200, self.server.html)
        if self.path == API + "status":
            return self.send(200, {"engines": self.server.engines,
                                   "tutor": MODEL if self.server.tutor_port else None})
        if self.path == "/favicon.ico":
            self.send_response(204)
            return self.end_headers()
        self.send(404, {"error": "未找到资源。"})

    def do_POST(self):
        if (not self.allowed() or self.headers.get_all("Origin") != [self.server.origin]
                or self.headers.get("X-Orbital-Lab") != "1"):
            return self.send(403, {"error": "仅允许来自本机实验室的请求。"})
        if self.path not in (API + "calculate", API + "explain"):
            return self.send(404, {"error": "未知功能。"})
        if self.headers.get_content_type() != "application/json":
            return self.send(415, {"error": "请输入 JSON。"})
        sizes = self.headers.get_all("Content-Length", [])
        if (len(sizes) != 1 or len(sizes[0]) > 5 or not sizes[0].isascii() or not sizes[0].isdigit()
                or int(sizes[0]) > MAX_BYTES or "Transfer-Encoding" in self.headers):
            return self.send(413, {"error": "输入过长或长度不明确。"})
        try:
            data = json.loads(self.rfile.read(int(sizes[0])))
            chat = self.path == API + "explain"
            if not chat:
                job = Job.parse(data)
                if job.engine not in self.server.engines:
                    return self.send(503, {"error": "没有找到对应的本机模型，请检查依赖和权重。"})
            lock = self.server.chat_busy if chat else self.server.busy
            if not lock.acquire(blocking=False):
                return self.send(429, {"error": "本机仍在计算上一组输入，请稍后重试。"})
            try:
                result = explain(self.server.tutor_port, data) if chat else calculate(job)
            finally:
                lock.release()
            self.send(200, result)
        except (json.JSONDecodeError, UnicodeError, RecursionError):
            self.send(400, {"error": "请检查输入格式。"})
        except ValueError as error:
            self.send(400, {"error": str(error)[:150]})
        except (BrokenPipeError, ConnectionResetError):
            pass  # The user may have changed the controls while the model was loading.
        except Exception:
            traceback.print_exc()
            self.send(503, {"error": "本机引擎运行失败，请检查启动窗口或稍后重试。"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8766)
    parser.add_argument("--open", action="store_true")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--start-ollama", action="store_true", help="run a temporary, local-only Ollama")
    group.add_argument("--ollama-port", type=int, help="use an existing loopback-only Ollama")
    args = parser.parse_args()
    if not HTML.is_file():
        parser.error("Run npm run offline first.")
    engines = detect()
    with local_tutor(args.start_ollama, args.ollama_port) as tutor:
        with LabServer(args.port, HTML.read_text(encoding="utf-8"), engines, tutor) as server:
            url = server.origin + "/#ai"
            print(f"{url}  |  Models: {', '.join(engines) or 'browser only'}  |  "
                  f"Tutor: {MODEL if tutor else 'off'}  |  Stop: Ctrl+C", flush=True)
            if args.open:
                webbrowser.open(url)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()
