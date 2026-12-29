import { type ReactNode, useState } from "react";
import type { Question } from "./knowledge";
import { domainTitles } from "./knowledge/names";
import { Rich } from "./Rich";

type Props = { item: Question; onAnswer?: (correct: boolean) => void; children?: ReactNode };

/** One question. The parent remounts it with a key to clear the answer. */
export function Choice({ item, onAnswer, children }: Props) {
  const [answer, setAnswer] = useState<number | null>(null);
  const state = (i: number) =>
    answer === null ? "" : i === item.correct ? "correct" : answer === i ? "wrong" : "dim";
  return (
    <>
      <div className="answers">
        {item.a.map((option, i) => (
          <button
            type="button"
            key={option}
            disabled={answer !== null}
            onClick={() => {
              setAnswer(i);
              onAnswer?.(i === item.correct);
            }}
            className={state(i)}
          >
            <i>{String.fromCharCode(65 + i)}</i>
            <span>
              <Rich text={option} />
            </span>
          </button>
        ))}
      </div>
      {answer !== null && (
        <div className="feedback" role="status">
          <b>{answer === item.correct ? "✓ 回答正确" : "✕ 再想一下"}</b>
          <p>
            <Rich text={item.explain} />
          </p>
          {children}
        </div>
      )}
    </>
  );
}

const mixed = "mixed";

export default function Quiz({ questions }: { questions: Question[] }) {
  const [set, setSet] = useState({ id: mixed, items: questions });
  const [topics, setTopics] = useState<{ id: string; title: string; items: Question[] }[]>([]);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const item = set.items[step];
  const last = step === set.items.length - 1;

  // The question bank shares a chunk with the atlas, so it is fetched only when someone asks for it.
  async function choose(id: string) {
    let bank = topics;
    if (id !== mixed && !bank.length) {
      try {
        const { domains } = await import("./knowledge");
        bank = domains.map((d) => ({ id: d.id, title: d.title, items: d.concepts.flatMap((c) => c.quiz) }));
        setTopics(bank);
        setFailed(false);
      } catch {
        setFailed(true);
        return;
      }
    }
    setSet({ id, items: bank.find((t) => t.id === id)?.items ?? questions });
    setStep(0);
    setScore(0);
    setRound((r) => r + 1);
  }

  return (
    <div className="quiz">
      <div className="quiz-top">
        <label>
          题目范围
          <select value={set.id} onChange={(e) => choose(e.target.value)}>
            <option value={mixed}>综合</option>
            {domainTitles.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <span>
          {step + 1} / {set.items.length}
        </span>
        <b>答对 {score}</b>
      </div>
      {failed && <p role="alert">题库没有载入成功，请检查网络后重选。</p>}
      <h3>
        <Rich text={item.q} />
      </h3>
      <Choice
        key={`${round}-${step}`}
        item={item}
        onAnswer={(correct) => correct && setScore((s) => s + 1)}
      >
        <button
          type="button"
          onClick={() => {
            setStep(last ? 0 : step + 1);
            if (last) {
              setScore(0);
              setRound((r) => r + 1);
            }
          }}
        >
          {last ? "再做一遍" : "下一题 →"}
        </button>
      </Choice>
    </div>
  );
}
