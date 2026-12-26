import test from "node:test";
import assert from "node:assert/strict";
import { coordinates, edgesFor, heightScan, measure, modelKeys, rotate } from "../app/research/geometry.ts";
import { reference, spectrum, weightedSignal } from "../app/research/scattering.ts";

function close(actual, expected, eps = 1e-10) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);
}

test("unit shells, correct number of pairs and rotation invariance", () => {
  for (const m of modelKeys) {
    const ps = coordinates(m);
    ps.forEach((p) => close(Math.hypot(...p), 1));
    for (const power of [1, 2, 6]) {
      const a = measure(ps, power);
      const b = measure(
        ps.map((p) => rotate(p, 0.21, 1.2)),
        power,
      );
      assert.equal(a.pairs.length, (ps.length * (ps.length - 1)) / 2);
      close(a.energy, b.energy);
      close(a.closest.angle, b.closest.angle);
    }
  }
  close(measure(coordinates("tetra")).closest.angle, (Math.acos(-1 / 3) * 180) / Math.PI);
  close(measure(coordinates("transition")).energy, 12 / Math.sqrt(2) + 1.5);
  close(measure(coordinates("ln12")).closest.angle, (Math.atan(2) * 180) / Math.PI);
});

test("three caps face the rectangular facets and each has four equidistant corners", () => {
  const ps = coordinates("ln9");
  const edges = edgesFor(ps);
  assert.equal(edges.length, 21);
  for (let j = 6; j < 9; j++) {
    const links = edges.filter((p) => p.j === j);
    assert.equal(links.length, 4);
    links.forEach((p) => close(p.distance, links[0].distance));
    const sums = ps[j].map((_, i) => links.reduce((s, e) => s + ps[e.i][i], 0));
    sums.forEach((x, i) => close(x / Math.hypot(...sums), ps[j][i]));
  }
});

test("height scans distinguish Coulomb and maximum minimum-angle objectives", () => {
  for (const [model, min, max] of [
    ["ln8", 0.68, 0.6],
    ["ln9", 0.99, 1.12],
  ]) {
    const points = heightScan(model, 1, 45);
    assert.equal(points.length, 121);
    assert.equal(points.reduce((a, b) => (a.energy < b.energy ? a : b)).h, min);
    assert.equal(points.reduce((a, b) => (a.angle > b.angle ? a : b)).h, max);
  }
  assert.equal(edgesFor(coordinates("ln8", 0.7, 0)).length, 12);
  assert.equal(edgesFor(coordinates("ln8")).length, 16);
});

test("EXAFS degeneracy, damping, distance resolution and finite window", () => {
  const same = spectrum({ ...reference, count: 8, amplitude: 0.9 }, 12);
  close(same.rms, 0);
  close(same.resolution, Math.PI / 18);
  close(same.nInd, 27 / Math.PI);
  assert.equal(same.points[0].k, 3);
  assert.equal(same.points.at(-1).k, 12);
  assert.ok(spectrum({ ...reference, radius: 2.56 }, 12).rms > 0.05);
  close(weightedSignal(10, { ...reference, sigma2: 0.01 }) / weightedSignal(10, reference), Math.exp(-0.8));
});

test("harmonic mode converts SI to wavenumber and kJ/mol, and softens with isotope mass", async () => {
  const { stretch } = await import("../app/research/vibration.ts");
  const light = stretch(160, 16),
    heavy = stretch(160, 18);
  close(light.energy(0.1), 4.817712608);
  close(light.frequency / heavy.frequency, Math.sqrt(heavy.reduced / light.reduced));
  assert.ok(light.frequency > 430 && light.frequency < 440);
  assert.equal(stretch(0, 16).frequency, 0);
  close(stretch(-160, 16).energy(-0.1), -light.energy(0.1));
});
