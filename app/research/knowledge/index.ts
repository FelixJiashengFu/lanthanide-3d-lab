import electronic from "./electronic.json" with { type: "json" };
import redox from "./redox.json" with { type: "json" };
import coordination from "./coordination.json" with { type: "json" };
import resources from "./resources.json" with { type: "json" };
import photophysics from "./photophysics.json" with { type: "json" };
import magnetism from "./magnetism.json" with { type: "json" };
import materials from "./materials.json" with { type: "json" };
import catalysis from "./catalysis.json" with { type: "json" };
import biomedical from "./biomedical.json" with { type: "json" };
import methods from "./methods.json" with { type: "json" };
import computation from "./computation.json" with { type: "json" };

export type Question = { q: string; a: string[]; correct: number; explain: string };
export type Term = { zh: string; en: string; def: string };
export type Concept = {
  id: string;
  name: string;
  en: string;
  question: string;
  core: string;
  body: string[];
  formula?: string;
  symbols?: string;
  example: { title: string; tex?: string; text: string };
  pitfall: string;
  evidence: string;
  prereq: string[];
  lab?: string;
  terms?: Term[];
  quiz: Question[];
  refs: { label: string; href: string }[];
};
export type Domain = { id: string; title: string; lead: string; concepts: Concept[] };

export const domains: Domain[] = [
  electronic,
  redox,
  coordination,
  resources,
  photophysics,
  magnetism,
  materials,
  catalysis,
  biomedical,
  methods,
  computation,
];

export const concepts = domains.flatMap((d) => d.concepts);
export const byId = new Map(concepts.map((c) => [c.id, c]));
export const domainOf = new Map(domains.flatMap((d) => d.concepts.map((c) => [c.id, d] as const)));
export const next = new Map(
  concepts.map((c) => [c.id, concepts.filter((other) => other.prereq.includes(c.id)).map((o) => o.id)]),
);
export const sourceCount = new Set(concepts.flatMap((c) => c.refs.map((r) => r.href))).size;

/** Every concept that has to come first, including indirect ones. */
export function ancestors(id: string) {
  const found = new Set<string>();
  const queue = [...(byId.get(id)?.prereq ?? [])];
  for (let current = queue.pop(); current; current = queue.pop()) {
    if (found.has(current)) continue;
    found.add(current);
    queue.push(...(byId.get(current)?.prereq ?? []));
  }
  return found;
}

const folded = concepts.map((c) => {
  const flat = (text: string) => text.toLowerCase().replace(/[_^{}]/g, "");
  const terms = (c.terms ?? []).map((t) => t.zh + " " + t.en).join(" ");
  return {
    concept: c,
    title: flat(`${c.name} ${c.en} ${c.id}`),
    lead: flat(`${c.question} ${c.core} ${terms}`),
    text: flat(`${c.body.join(" ")} ${c.example.title} ${c.example.text} ${c.pitfall} ${c.evidence}`),
  };
});

/** All words must occur. Title matches rank above the lead, and the lead above body text. */
export function search(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return folded
    .map(({ concept, title, lead, text }) => {
      const score = words.map((w) => (title.includes(w) ? 9 : lead.includes(w) ? 3 : text.includes(w) ? 1 : 0));
      return { concept, score: score.includes(0) ? 0 : score.reduce<number>((a, b) => a + b, 0) };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.concept);
}
