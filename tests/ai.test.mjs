import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  atomicSites,
  domain,
  energyCsv,
  potential,
  validResult,
  xyzText,
} from "../app/research/ai/energy.ts";
import { inverseShell, decayShape } from "../app/research/ai/signals.ts";
import { coordinates } from "../app/research/geometry.ts";
import { ions, groundTerm } from "../app/research/spinModel.ts";
import { reference, spectrum } from "../app/research/scattering.ts";
import { syntheticDecay, fitDecay } from "../app/research/decayModel.ts";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + " vs " + b);
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const inputs = { system: "aqua9", ion: "Gd", engine: "orbmol", distance: 2.42 };

test("all 60 browser potentials reproduce the 1,200 withheld teacher predictions within the reported errors", () => {
  const holdout = JSON.parse(readFileSync(new URL("./ai-holdout.json", import.meta.url)));
  const lanes = [
    ["aqua8", "orbmol"],
    ["aqua9", "orbmol"],
    ["nitride", "chgnet"],
    ["nitride", "mace"],
  ];
  assert.equal(Object.keys(holdout).length, 60);
  for (const [system, engine] of lanes) {
    const { min, max, center } = domain(system);
    for (const ion of ions) {
      const job = { system, ion, engine, distance: center };
      const model = potential(job);
      const targets = holdout[[system, engine, ion].join("-")];
      assert.equal(targets.length, 20);
      assert.equal(model.delta, 0);
      assert.equal(model.points.length, 101);
      assert.equal(model.points.filter((p) => Number.isFinite(p.teacher)).length, 21);
      assert.ok(model.points.every((p) => Number.isFinite(p.y) && p.y >= model.low.y));
      const errors = targets.map((label, i) => {
        const distance = min + ((max - min) * (i + 0.5)) / 20;
        return Math.abs(potential({ ...job, distance }).delta - label);
      });
      close(Math.max(...errors), model.max);
      close(errors.reduce((s, e) => s + e, 0) / 20, model.mae);
      assert.ok(model.max < (engine === "chgnet" ? 0.006 : 0.0013));
      assert.ok(model.mae < 0.001);
    }
  }
});

test("surrogates reject unknown chemistry, mismatched engines, shape changes and extrapolation", () => {
  for (const change of [
    { engine: "mace" },
    { engine: "chgnet" },
    { system: "nitride" },
    { ion: "U" },
    { distance: Infinity },
    { distance: NaN },
    { distance: 2.71 },
    { distance: 2.19 },
    { height: 0.8 },
    { twist: 0 },
  ])
    assert.throws(() => potential({ ...inputs, ...change }), RangeError);
  const csv = energyCsv(inputs, potential(inputs)).split("\r\n");
  assert.equal(csv.length, 102);
  assert.match(csv[0], /precomputed_teacher_delta_eV_per_cluster/);
  assert.ok(csv[1].startsWith("browser-rbf,OrbMol,aqua9,Gd,2.2,2.45,"));
  assert.equal(csv[2].split(",")[7], "");
});

test("full aqua coordinates include rigid, outward-oriented water, charge and multiplicity", () => {
  for (const cn of [8, 9]) {
    const job = { ...inputs, system: "aqua" + cn };
    const sites = atomicSites(job, coordinates("ln" + cn));
    assert.equal(sites.length, cn * 3 + 1);
    assert.equal(sites[0].element, "Gd");
    for (let i = 1; i < sites.length; i += 3) {
      const [o, h1, h2] = sites.slice(i, i + 3).map((v) => v.xyz);
      close(Math.hypot(...o), job.distance);
      close(dist(o, h1), 0.9572);
      close(dist(o, h2), 0.9572);
      close(dist(h1, h2), 2 * 0.9572 * Math.sin((104.52 * Math.PI) / 360));
      assert.ok(Math.hypot(...h1) > job.distance && Math.hypot(...h2) > job.distance);
    }
    const xyz = xyzText(job, sites, groundTerm(7).unpaired + 1);
    assert.match(xyz, /charge=3 multiplicity=8 pbc="F F F"/);
    assert.equal(xyz.trim().split("\n").length, 3 * cn + 3);
  }
});

test("rocksalt extended XYZ contains 4 + 4 distinct positions in the periodic cell", () => {
  const job = { ...inputs, system: "nitride", engine: "chgnet", distance: 5 };
  const sites = atomicSites(job, []);
  assert.equal(sites.length, 8);
  assert.equal(sites.filter((v) => v.element === "N").length, 4);
  assert.equal(new Set(sites.map((v) => v.xyz.join(","))).size, 8);
  assert.match(xyzText(job, sites, 8), /Lattice="5 0 0 0 5 0 0 0 5" pbc="T T T"/);
  const result = {
    ...job,
    delta: 0.1,
    energy: -9.9,
    reference: -10,
    ms: 54,
    maxForce: 0,
    forces: sites.map(() => [0, 0, 0]),
    meanLnMoment: 6.98,
    pressureGPa: -2,
  };
  assert.ok(validResult(job, result));
  for (const invalid of [
    { engine: "mace" },
    { ion: "Dy" },
    { distance: 4.97 },
    { delta: -0.1 },
    { meanLnMoment: undefined },
    { forces: [] },
    { pressureGPa: NaN },
  ]) {
    assert.equal(validResult(job, { ...result, ...invalid }), false);
  }
});

test("EXAFS network sees only samples and preserves N × S₀² degeneracy", () => {
  const ref = inverseShell(spectrum(reference, 7).points);
  const same = inverseShell(spectrum({ ...reference, count: 8, amplitude: 0.9 }, 16).points);
  close(ref.radius, reference.radius, 0.003);
  close(ref.product, 7.2, 0.04);
  close(ref.sigma2, reference.sigma2, 0.0002);
  assert.deepEqual(ref, same);
  for (const radius of [2.2, 2.3, 2.4, 2.55, 2.7, 2.8]) {
    const estimate = inverseShell(spectrum({ ...reference, radius }, 12).points);
    close(estimate.radius, radius, 0.01);
  }
  assert.throws(() => inverseShell([]), RangeError);
});

test("decay screening is scale invariant and declines sparse, gapped and out-of-domain data", () => {
  for (const mixed of [false, true]) {
    for (const tau of [0.238, 1, 7.2]) {
      const text = syntheticDecay(tau, mixed);
      const fit = fitDecay(text);
      const result = decayShape(fit);
      assert.equal(result.label, mixed ? "更像双组分" : "更像单指数");
      const scaled = fit.points.map((p) => [p.t * 3, p.intensity * 5].join(" ")).join("\n");
      close(decayShape(fitDecay(scaled)).score, result.score);
    }
  }
  assert.match(decayShape(fitDecay("0 16\n1 4\n2 1")).reason, /13/);
  const data = (f) => fitDecay(Array.from({ length: 21 }, (_, i) => f(i)).join("\n"));
  assert.match(decayShape(data((i) => i + " " + Math.exp(-i / 100))).reason, /超出/);
  assert.match(decayShape(data((i) => (i < 10 ? i : i + 10) + " " + Math.exp(-i / 5))).reason, /采样/);
});
