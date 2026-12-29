"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { Formula } from "../Formula";
import { Choice } from "../Quiz";
import { Rich } from "../Rich";
import { ancestors, byId, concepts, type Concept, domainOf, domains, next, search, sourceCount } from "./index";
import paths from "./paths.json" with { type: "json" };

const labs: Record<string, string> = {
  lab: "配位几何实验",
  structure: "结构测定实验",
  magnetism: "离子磁性实验",
  lifetimes: "发光寿命实验",
  equilibria: "溶液平衡实验",
  ai: "AI 引擎",
  blocks: "元素分区",
  trend: "镧系收缩曲线",
  compare: "高配位的来源",
  spectra: "光学指纹",
  applications: "材料应用",
  deeper: "能级层次",
  inorganic: "无机理论",
  math: "数学专题",
  elements: "元素档案",
};
const glossary = concepts
  .flatMap((c) => (c.terms ?? []).map((t) => ({ ...t, id: c.id })))
  .sort((a, b) => a.en.localeCompare(b.en, "en", { sensitivity: "base" }));

type Open = (event: MouseEvent, id: string) => void;
function ConceptLink({ id, onOpen, children }: { id: string; onOpen: Open; children?: React.ReactNode }) {
  return (
    <a href={"#k-" + id} onClick={(e) => onOpen(e, id)}>
      {children ?? byId.get(id)?.name}
    </a>
  );
}

export default function Atlas() {
  const [active, setActive] = useState("contraction");
  const [query, setQuery] = useState("");
  const [pathId, setPathId] = useState("");
  const reader = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const sync = () => {
      const id = window.location.hash.startsWith("#k-") ? window.location.hash.slice(3) : "";
      if (!byId.has(id)) return;
      setActive(id);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => reader.current?.scrollIntoView());
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  // A repeated click on the current concept leaves the fragment unchanged, so no event fires.
  const open: Open = (_, id) => {
    if (window.location.hash === "#k-" + id) {
      setActive(id);
      reader.current?.scrollIntoView();
    }
  };

  const concept = byId.get(active)!;
  const path = paths.find((p) => p.id === pathId);
  const results = search(query);
  const before = ancestors(active);
  const after = new Set(next.get(active));
  const mark = (id: string) => {
    if (id === active) return "current";
    if (path) return path.steps.includes(id) ? "on-path" : "off";
    return before.has(id) ? "before" : after.has(id) ? "after" : "";
  };

  return (
    <div className="atlas">
      <div className="atlas-tools">
        <label>
          搜索概念、术语或化合物
          <input
            type="search"
            value={query}
            placeholder="例如 天线效应、SmI₂、Judd"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          学习路线
          <select value={pathId} onChange={(e) => setPathId(e.target.value)}>
            <option value="">不限路线，自由浏览</option>
            {paths.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}（{p.steps.length} 步）
              </option>
            ))}
          </select>
        </label>
      </div>

      {query.trim() ? (
        <div className="atlas-results" aria-live="polite">
          <p>{results.length ? `找到 ${results.length} 个概念` : "没有匹配的概念，换一个词试试。"}</p>
          <ul>
            {results.slice(0, 12).map((c) => (
              <li key={c.id}>
                <ConceptLink id={c.id} onOpen={open} />
                <span>
                  <Rich text={c.question} />
                </span>
                <small>{domainOf.get(c.id)?.title}</small>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          {path ? (
            <div className="atlas-path">
              <p>{path.goal}</p>
              <ol>
                {path.steps.map((id) => (
                  <li key={id} aria-current={id === active ? "step" : undefined}>
                    <ConceptLink id={id} onOpen={open} />
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="atlas-key">
              当前概念是<b className="current">{concept.name}</b>。<b className="before">金色</b>
              的要先学，<b className="after">青色</b>的可以接着学。
            </p>
          )}
          <div className="atlas-map">
            {domains.map((d) => (
              <div className="atlas-row" key={d.id}>
                <h3>{d.title}</h3>
                <ul>
                  {d.concepts.map((c) => (
                    <li key={c.id} className={mark(c.id)} aria-current={c.id === active ? "true" : undefined}>
                      <ConceptLink id={c.id} onOpen={open} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}

      <Reader key={active} ref={reader} concept={concept} steps={path?.steps} onOpen={open} />
      <Glossary onOpen={open} />
      <p className="atlas-count">
        共 {concepts.length} 个概念、{glossary.length} 条术语，引用 {sourceCount} 条来源。
      </p>
    </div>
  );
}

type ReaderProps = { concept: Concept; steps?: string[]; onOpen: Open; ref: React.Ref<HTMLElement> };
function Reader({ concept: c, steps, onOpen, ref }: ReaderProps) {
  const domain = domainOf.get(c.id)!;
  const order = steps?.includes(c.id) ? steps : domain.concepts.map((item) => item.id);
  const at = order.indexOf(c.id);
  const links = (ids: string[]) => (
    <ul>
      {ids.map((id) => (
        <li key={id}>
          <ConceptLink id={id} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
  return (
    <article className="concept" id="concept" ref={ref} aria-labelledby="concept-title">
      <header>
        <p>
          {domain.title}　<span lang="en">{c.en}</span>
        </p>
        <h3 id="concept-title">
          <Rich text={c.question} />
        </h3>
        <p className="concept-core">
          <Rich text={c.core} />
        </p>
      </header>
      <div className="concept-main">
        {c.body.map((text) => (
          <p key={text}>
            <Rich text={text} />
          </p>
        ))}
        {c.formula && (
          <>
            <Formula tex={c.formula} />
            <p className="concept-symbols">
              <Rich text={c.symbols ?? ""} />
            </p>
          </>
        )}
        <h4>
          算一算：
          <Rich text={c.example.title} />
        </h4>
        {c.example.tex && <Formula tex={c.example.tex} />}
        <p>
          <Rich text={c.example.text} />
        </p>
        <h4>容易想错的地方</h4>
        <p>
          <Rich text={c.pitfall} />
        </p>
        <h4>怎样检验</h4>
        <p>
          <Rich text={c.evidence} />
        </p>
        {c.quiz.map((item) => (
          <section key={item.q} aria-label="自测">
            <h4>
              自测：
              <Rich text={item.q} />
            </h4>
            <Choice item={item} />
          </section>
        ))}
      </div>
      <aside>
        {c.prereq.length > 0 && (
          <div>
            <h4>先学</h4>
            {links(c.prereq)}
          </div>
        )}
        {!!next.get(c.id)?.length && (
          <div>
            <h4>接着学</h4>
            {links(next.get(c.id)!)}
          </div>
        )}
        {c.lab && (
          <div>
            <h4>动手试</h4>
            <a href={"#" + c.lab}>{labs[c.lab]} ↗</a>
          </div>
        )}
        {!!c.terms?.length && (
          <div>
            <h4>术语</h4>
            <dl>
              {c.terms.map((t) => (
                <div key={t.en}>
                  <dt>
                    {t.zh} <span lang="en">{t.en}</span>
                  </dt>
                  <dd>
                    <Rich text={t.def} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <div>
          <h4>来源</h4>
          <ul>
            {c.refs.map((r) => (
              <li key={r.href}>
                <a href={r.href} target="_blank" rel="noreferrer">
                  {r.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="concept-steps" role="navigation" aria-label="相邻概念">
        {at > 0 && (
          <ConceptLink id={order[at - 1]} onOpen={onOpen}>
            ← {byId.get(order[at - 1])?.name}
          </ConceptLink>
        )}
        {at < order.length - 1 && (
          <ConceptLink id={order[at + 1]} onOpen={onOpen}>
            {byId.get(order[at + 1])?.name} →
          </ConceptLink>
        )}
      </div>
    </article>
  );
}

function Glossary({ onOpen }: { onOpen: Open }) {
  const [shown, setShown] = useState(false);
  return (
    <details className="glossary" onToggle={(e) => setShown(e.currentTarget.open)}>
      <summary>中英术语表（{glossary.length} 条）</summary>
      {shown && (
        <table>
          <thead>
            <tr>
              <th scope="col">英文</th>
              <th scope="col">中文</th>
              <th scope="col">含义</th>
              <th scope="col">所在概念</th>
            </tr>
          </thead>
          <tbody>
            {glossary.map((t) => (
              <tr key={t.id + t.en}>
                <td lang="en">{t.en}</td>
                <td>{t.zh}</td>
                <td>
                  <Rich text={t.def} />
                </td>
                <td>
                  <ConceptLink id={t.id} onOpen={onOpen} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
