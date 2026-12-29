// Structural and numerical checks for app/research/knowledge/*.json.
// Usage: node scripts/knowledge-lint.mjs [domain ...]
import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import katex from "katex";

const root = new URL("../", import.meta.url);
const folder = new URL("app/research/knowledge/", root);
const checkFolder = new URL("tests/knowledge-checks/", root);

export const anchors = [
  "lab",
  "structure",
  "magnetism",
  "lifetimes",
  "equilibria",
  "ai",
  "blocks",
  "trend",
  "compare",
  "spectra",
  "applications",
  "deeper",
  "inorganic",
  "math",
  "elements",
];
const required = ["id", "name", "en", "question", "core", "body", "example", "pitfall", "evidence"];
const allowed = [...required, "formula", "symbols", "prereq", "lab", "terms", "quiz", "refs"];

const plain = (s) => s.replace(/[_^]\{([^{}]*)\}/g, "$1");
const length = (s) => [...plain(s)].length;

function prose(text, min, max, where, fail) {
  if (typeof text !== "string") return fail(`${where}: 需要字符串`);
  const n = length(text);
  if (n < min || n > max) fail(`${where}: ${n} 字，应在 ${min}–${max}`);
  if (/[$\\]|\*\*|<\/?[a-z]/i.test(text)) fail(`${where}: 正文不能含 TeX、Markdown 或 HTML`);
  if (/[_^]/.test(plain(text))) fail(`${where}: 上下标须写成 _{…} 或 ^{…}`);
  if (/[\u4e00-\u9fff],|,[\u4e00-\u9fff]|[\u4e00-\u9fff][;?!]|——/.test(text))
    fail(`${where}: 中文须用全角标点，且不用破折号`);
}

function tex(source, where, fail) {
  try {
    katex.renderToString(source, { displayMode: true, throwOnError: true, trust: false, strict: "error" });
  } catch (error) {
    fail(`${where}: ${error.message}`);
  }
}

/** Evaluate a trusted, repository-owned arithmetic expression. */
export const evaluate = (expr) => new Function("Math", `"use strict"; return (${expr});`)(Math);

export function lintDomain(domain, checks, knownIds) {
  const errors = [];
  const names = new Set();
  for (const key of ["id", "title", "lead"]) if (!domain[key]) errors.push(`${domain.id}: 缺少 ${key}`);
  for (const c of domain.concepts) {
    const fail = (message) => errors.push(`${domain.id}/${c.id} ${message}`);
    for (const key of required) if (!c[key]) fail(`缺少 ${key}`);
    for (const key of Object.keys(c)) if (!allowed.includes(key)) fail(`多余字段 ${key}`);
    if (!/^[a-z][a-z0-9-]*$/.test(c.id ?? "")) fail("id 格式不符");
    if (names.has(c.name)) fail("名称重复");
    names.add(c.name);
    if (length(c.name ?? "") > 20) fail("name 过长");
    if (!/？$/.test(c.question ?? "")) fail("question 须以全角问号结尾");
    prose(c.question, 8, 40, "question", fail);
    prose(c.core, 25, 130, "core", fail);
    if (!Array.isArray(c.body) || c.body.length < 2 || c.body.length > 4) fail("body 须 2–4 段");
    c.body?.forEach((p, i) => prose(p, 50, 280, `body[${i}]`, fail));
    prose(c.pitfall, 20, 170, "pitfall", fail);
    prose(c.evidence, 20, 220, "evidence", fail);
    if (c.formula) {
      tex(c.formula, "formula", fail);
      prose(c.symbols, 6, 200, "symbols", fail);
    }
    prose(c.example?.title, 5, 40, "example.title", fail);
    prose(c.example?.text, 30, 320, "example.text", fail);
    if (c.example?.tex) tex(c.example.tex, "example.tex", fail);
    for (const id of c.prereq ?? []) if (!knownIds.has(id)) fail(`未知前置 ${id}`);
    if (c.lab && !anchors.includes(c.lab)) fail(`未知锚点 ${c.lab}`);
    for (const t of c.terms ?? []) {
      if (!t.zh || !t.en) fail("术语须含 zh 与 en");
      prose(t.def, 10, 90, `术语 ${t.zh}`, fail);
    }
    if (!c.quiz?.length || c.quiz.length > 2) fail("须有 1–2 道题");
    for (const q of c.quiz ?? []) {
      prose(q.q, 8, 130, "quiz.q", fail);
      prose(q.explain, 15, 170, "quiz.explain", fail);
      if (!Array.isArray(q.a) || q.a.length < 3 || q.a.length > 4) fail("选项须 3–4 个");
      if (new Set(q.a).size !== q.a?.length) fail("选项重复");
      if (!Number.isInteger(q.correct) || !q.a?.[q.correct]) fail("正确项越界");
    }
    if (!c.refs?.length || c.refs.length > 5) fail("须有 1–5 条来源");
    for (const r of c.refs ?? []) {
      if (!r.label || !/^https:\/\/\S+$/.test(r.href ?? "")) fail(`来源无效 ${r.href}`);
      if (/doi\.org\//.test(r.href) && !/^https:\/\/doi\.org\/10\.\d{4,9}\/\S+$/.test(r.href))
        fail(`DOI 格式不符 ${r.href}`);
    }
    if (!checks.some((k) => k.concept === c.id)) fail("算例没有对应的数值核对");
  }
  for (const k of checks) {
    const where = `${domain.id}/${k.concept} 核对「${k.note}」`;
    if (!domain.concepts.some((c) => c.id === k.concept)) errors.push(`${where}: 概念不存在`);
    let got;
    try {
      got = evaluate(k.expr);
    } catch (error) {
      errors.push(`${where}: ${error.message}`);
      continue;
    }
    if (!(k.tol > 0) || !(Math.abs(got - k.value) <= k.tol))
      errors.push(`${where}: 算得 ${got}，文中为 ${k.value} ± ${k.tol}`);
  }
  return errors;
}

/** Depth is the longest prerequisite chain. Throws when the graph has a cycle. */
export function depths(concepts) {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const depth = new Map();
  const visit = (id, trail) => {
    if (depth.has(id)) return depth.get(id);
    if (trail.includes(id)) throw new Error("前置关系成环：" + [...trail, id].join(" → "));
    const own = Math.max(-1, ...(byId.get(id).prereq ?? []).map((p) => visit(p, [...trail, id]))) + 1;
    depth.set(id, own);
    return own;
  };
  for (const c of concepts) visit(c.id, []);
  return depth;
}

const json = async (url) => JSON.parse(await readFile(url, "utf8"));

export async function load() {
  const files = (await readdir(folder)).filter((f) => f.endsWith(".json") && f !== "paths.json");
  return Promise.all(
    files.map(async (file) => ({
      domain: await json(new URL(file, folder)),
      checks: await json(new URL(file, checkFolder)).catch(() => []),
    })),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const pick = process.argv.slice(2);
  const all = await load();
  const known = new Set(all.flatMap(({ domain }) => domain.concepts.map((c) => c.id)));
  // Authors work on one file at a time, so the planned ids can be supplied from outside.
  if (process.env.KNOWLEDGE_IDS) for (const id of process.env.KNOWLEDGE_IDS.split(",")) known.add(id);
  const errors = all
    .filter(({ domain }) => !pick.length || pick.includes(domain.id))
    .flatMap(({ domain, checks }) => lintDomain(domain, checks, known));
  console.log(errors.length ? errors.join("\n") : "知识库检查通过");
  process.exitCode = errors.length ? 1 : 0;
}
