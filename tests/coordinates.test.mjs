import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCoordinates, example, maxDonors } from "../app/research/coordinateAnalysis.ts";

test("distorted octahedron example has the expected tilted pair and radii", () => {
  const data = analyzeCoordinates(example);
  assert.equal(data.donors.length, 6);
  assert.equal(data.closest.first.name, "O1");
  assert.equal(data.closest.second.name, "O5");
  assert.ok(Math.abs(data.closest.angle - (Math.atan2(2.4, 0.2) * 180) / Math.PI) < 1e-10);
  assert.ok(Math.abs(data.mean - (4 * 2.3 + 2.4 + Math.hypot(0.2, 2.4)) / 6) < 1e-12);
});

test("translation, unequal lengths and a collinear 180 degree pair", () => {
  const data = analyzeCoordinates("La 3 4 5\r\nO 5 4 5\n\nN 0 4 5");
  assert.equal(data.min, 2);
  assert.equal(data.max, 3);
  assert.equal(data.mean, 2.5);
  assert.equal(data.sd, 0.5);
  assert.equal(data.closest.angle, 180);
  assert.equal(analyzeCoordinates("Lu 0 0 0\nF\t2e0 0 0\nF 0 +2.0 .0").closest.angle, 90);
});

test("bad input never returns misleading measurements", () => {
  for (const text of [
    "",
    "O 0 0 0",
    "Gd 0 0 0\nO 2 0 0",
    "x".repeat(4097),
    ...["Xx 1 0 2", "O 1 0", "O Infinity 1 1", "O NaN 2 1", "O 1e500 0 0", "O 0 0 0", "O 1 0 0"].map(
      (row) => "Eu 0 0 0\nN 1 0 0\n" + row,
    ),
  ]) {
    assert.ok(analyzeCoordinates(text).error);
  }
  const rows = ["La 0 0 0", ...Array.from({ length: maxDonors }, (_, i) => `O 0 ${i + 1} 0`)];
  assert.equal(analyzeCoordinates(rows.join("\n")).donors.length, maxDonors);
  assert.ok(analyzeCoordinates(rows.join("\n") + "\nO -1 0 0").error);
});
