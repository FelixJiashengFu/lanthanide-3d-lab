import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ancestors, byId, concepts, domains, search } from "../app/research/knowledge/index.ts";
import { conceptNames, domainTitles, related } from "../app/research/knowledge/names.ts";
import { ions } from "../app/research/spinModel.ts";
import { depths, lintDomain, load } from "../scripts/knowledge-lint.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const elements = read("../app/research/elements.json");
const paths = read("../app/research/knowledge/paths.json");

test("every concept is complete, its TeX renders and its worked numbers recompute", async () => {
  const known = new Set(concepts.map((c) => c.id));
  const files = await load();
  assert.equal(files.length, domains.length);
  assert.deepEqual(
    files.flatMap(({ domain, checks }) => lintDomain(domain, checks, known)),
    [],
  );
});

test("concept ids are unique and prerequisites form an acyclic graph", () => {
  assert.equal(byId.size, concepts.length);
  const depth = depths(concepts);
  for (const c of concepts) {
    for (const p of c.prereq) assert.ok(depth.get(p) < depth.get(c.id), `${p} 应先于 ${c.id}`);
    assert.ok(!ancestors(c.id).has(c.id));
  }
  assert.ok(ancestors("single-molecule-magnet").has("terms"));
});

test("learning paths never place a concept before its prerequisite", () => {
  for (const { id, steps } of paths) {
    assert.equal(new Set(steps).size, steps.length, id);
    steps.forEach((step, i) => {
      assert.ok(byId.has(step), `${id}: ${step}`);
      for (const later of steps.slice(i + 1))
        assert.ok(!ancestors(step).has(later), `${id}: ${later} 应排在 ${step} 之前`);
    });
  }
});

test("titles duplicated outside the atlas chunk match the knowledge files", () => {
  for (const [id, name] of Object.entries(conceptNames)) assert.equal(byId.get(id)?.name, name, id);
  assert.deepEqual(
    domainTitles.map((d) => [...d]),
    domains.map((d) => [d.id, d.title]),
  );
  for (const id of [...Object.values(related).flat(), ...elements.flatMap((e) => e.links)])
    assert.ok(id in conceptNames, id);
});

test("search ranks titles first and requires every word", () => {
  assert.equal(search("judd-ofelt")[0].id, "judd-ofelt");
  assert.equal(search("天线效应")[0].id, "antenna");
  assert.ok(search("SmI₂").some((c) => c.id === "samarium-iodide"));
  assert.deepEqual(search("天线效应 qwertyuiop"), []);
  assert.deepEqual(search("  "), []);
});

test("quiz answers are spread out and length does not give them away", () => {
  const quiz = concepts.flatMap((c) => c.quiz);
  const share = [0, 1, 2].map((i) => quiz.filter((q) => q.correct === i).length / quiz.length);
  assert.ok(Math.max(...share) < 0.5, share.join(" "));
  const longest = quiz.filter((q) => q.a.every((a, i) => i === q.correct || a.length < q.a[q.correct].length));
  assert.ok(longest.length / quiz.length < 0.5, `${longest.length} / ${quiz.length}`);
});

test("element archive: electron counts, radii and ionization energies are consistent", () => {
  const core = { "[Ar]": 18, "[Kr]": 36, "[Xe]": 54 };
  const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  assert.equal(elements.length, 17);
  for (const e of elements) {
    const [noble, shells] = e.config.split(" ");
    const occupied = [...shells.matchAll(/\d[spdf]([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g)].map(([, n]) =>
      Number([...n].map((c) => digits.indexOf(c)).join("")),
    );
    assert.equal(core[noble] + occupied.reduce((a, b) => a + b, 0), e.z, e.symbol);
    assert.ok(e.i1 < e.i2 && e.i2 < e.i3 && e.i3 < e.i4, e.symbol);
    assert.ok(e.r6 < e.r8 && (e.r9 === null || e.r8 < e.r9), e.symbol);
  }
  const series = elements.filter((e) => e.z >= 57);
  assert.deepEqual(series.map((e) => e.symbol), [...ions]);
  for (const key of ["r6", "r8", "r9"])
    for (let i = 1; i < series.length; i++) assert.ok(series[i][key] < series[i - 1][key], series[i].symbol);
  const [sm, eu, gd] = ["Sm", "Eu", "Gd"].map((s) => {
    const e = elements.find((item) => item.symbol === s);
    return e.crust / e.chondrite;
  });
  assert.ok(Math.abs(eu / Math.sqrt(sm * gd) - 0.88) < 0.005);
});
