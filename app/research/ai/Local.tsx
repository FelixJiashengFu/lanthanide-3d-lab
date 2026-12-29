"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Engine } from "./energy";

type Status = { engines: Engine[]; tutor: string | null; error?: string };
const empty: Status = { engines: [], tutor: null };
const LocalContext = createContext(empty);
const api = "/api/orbital/";

export function LocalProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState(empty);
  // Only the dedicated loopback server inserts this marker. File and hosted versions
  // never contact localhost. https://react.dev/reference/react/useEffect#fetching-data-with-effects
  useEffect(() => {
    if (location.hostname !== "127.0.0.1" || !document.querySelector('meta[name="orbital-local"]')) return;
    const abort = new AbortController();
    fetch(api + "status", { signal: abort.signal, mode: "same-origin", redirect: "error" })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = (await response.json()) as Partial<Status> | null;
        if (
          !Array.isArray(data?.engines) ||
          !data.engines.every((name) => ["orbmol", "chgnet", "mace"].includes(name)) ||
          !(data.tutor === null || typeof data.tutor === "string")
        )
          throw new Error();
        setStatus({ engines: data.engines, tutor: data.tutor });
      })
      .catch(() => {
        if (!abort.signal.aborted) setStatus({ ...empty, error: "未能连接本机服务，重启后请刷新页面。" });
      });
    return () => abort.abort();
  }, []);
  return <LocalContext.Provider value={status}>{children}</LocalContext.Provider>;
}

export const useLocal = () => useContext(LocalContext);

type State<T> = { pending?: boolean; result?: T; error?: string };

// Callers key their result component by all scientific inputs. A late response must
// never appear under a different structure. https://developer.mozilla.org/en-US/docs/Web/API/AbortController
export function usePost<T>(path: "calculate" | "explain") {
  const [state, setState] = useState<State<T>>({});
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  function cancel() {
    request.current?.abort();
    request.current = null;
    setState({});
  }
  async function submit(body: object, validate: (data: T) => boolean) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ pending: true });
    const timer = setTimeout(() => controller.abort(), 180000);
    try {
      const response = await fetch(api + path, {
        method: "POST",
        body: JSON.stringify(body),
        signal: controller.signal,
        redirect: "error",
        mode: "same-origin",
        headers: { "Content-Type": "application/json", "X-Orbital-Lab": "1" },
      });
      const result = (await response.json()) as (T & { error?: string }) | null;
      if (request.current !== controller) return;
      if (!response.ok) {
        setState({ error: typeof result?.error === "string" ? result.error : "请求失败，请重试。" });
      } else if (!result || !validate(result)) {
        setState({ error: "引擎返回了不匹配的数据，本次结果已丢弃。" });
      } else {
        setState({ result });
        return result;
      }
    } catch {
      if (request.current === controller) {
        setState({
          error: controller.signal.aborted ? "等待超时，请稍后重试。" : "连接中断，请检查本机服务。",
        });
      }
    } finally {
      clearTimeout(timer);
      if (request.current === controller) request.current = null;
    }
  }
  return { ...state, submit, cancel };
}

type TutorProps = { lesson: string; facts: string; prompt: string };
export function Tutor(props: TutorProps) {
  const { tutor } = useLocal();
  if (!tutor) return null;
  return (
    <details className="ai-tutor">
      <summary>让 Qwen3 解读当前读数</summary>
      <TutorQuestion key={props.facts} {...props} model={tutor} />
    </details>
  );
}

function TutorQuestion({ lesson, facts, prompt, model }: TutorProps & { model: string }) {
  const [question, setQuestion] = useState(prompt);
  const { pending, result, error, submit, cancel } = usePost<{
    model: string;
    answer: string;
    truncated: boolean;
  }>("explain");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending && question.trim()) {
          submit(
            { lesson, facts, question: question.trim() },
            (data) => data.model === model && typeof data.answer === "string" && !!data.answer.trim(),
          );
        }
      }}
    >
      <p>
        <b>发给本机模型的摘要</b>　{facts}
      </p>
      <label>
        向本机助教提问
        <textarea
          rows={2}
          maxLength={300}
          value={question}
          disabled={pending}
          onChange={(e) => {
            cancel();
            setQuestion(e.target.value);
          }}
        />
      </label>
      <div className="ai-actions">
        {pending ? (
          <button type="button" onClick={cancel}>
            停止等待
          </button>
        ) : (
          <button type="submit" disabled={!question.trim()}>
            生成讲解
          </button>
        )}
        <span>{model} · 只向本机发送上方摘要和问题。生成内容可能有误，请对照公式核实。</span>
      </div>
      <div role="status">
        {pending && <p>本机正在生成讲解…</p>}
        {error && <p className="limit">{error}</p>}
        {result && (
          <p className="ai-answer">
            {result.answer}
            {result.truncated && "（已到回复长度上限）"}
          </p>
        )}
      </div>
    </form>
  );
}
