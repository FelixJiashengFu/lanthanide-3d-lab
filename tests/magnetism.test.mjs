import assert from "node:assert/strict";
import test from "node:test";
import { axialField, groundTerm, spinOrbit } from "../app/research/spinModel.ts";

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}

test("Hund ground terms and Landé moments across La³⁺–Lu³⁺", () => {
  const terms = Array.from({ length: 15 }, (_, n) => groundTerm(n));
  assert.deepEqual(
    terms.map((t) => `${2 * t.S + 1}${t.letter}_${t.J}`),
    [
      "1S_0",
      "2F_2.5",
      "3H_4",
      "4I_4.5",
      "5I_4",
      "6H_2.5",
      "7F_0",
      "8S_3.5",
      "7F_6",
      "6H_7.5",
      "5I_8",
      "4I_7.5",
      "3H_6",
      "2F_3.5",
      "1S_0",
    ],
  );
  assert.equal(terms[6].g, null);
  assert.equal(terms[6].mu, 0);
  close(terms[5].g, 2 / 7);
  close(terms[7].mu, Math.sqrt(63));
  close(terms[9].g, 4 / 3);
  assert.throws(() => groundTerm(15), RangeError);
  assert.throws(() => axialField(terms[7], 0, 1, 0), RangeError);
});

test("LS multiplet populations count degeneracies, and SOC sign changes the order", () => {
  const eu = spinOrbit(groundTerm(6), 500, 298);
  assert.deepEqual(
    eu.map((r) => r.delta),
    [0, 500, 1500, 3000, 5000, 7500, 10500],
  );
  close(eu[1].population / eu[0].population, 3 * Math.exp(-500 / 298));
  close(spinOrbit(groundTerm(6), 550, 298)[1].population, 0.31720773, 1e-8);
  for (let n = 0; n <= 14; n++) {
    const term = groundTerm(n);
    const levels = spinOrbit(term, 1000, 1);
    assert.equal(levels.find((r) => r.delta === 0).q, term.J);
    close(
      levels.reduce((p, r) => p + r.population, 0),
      1,
    );
  }
});

test("Dy³⁺ axial splitting at zero field, field reversal and the low-T limit", () => {
  const dy = groundTerm(9);
  const zero = axialField(dy, -0.15, 0, 8);
  assert.equal(zero.rows.length, 16);
  assert.equal(new Set(zero.rows.map((r) => r.delta)).size, 8);
  assert.equal(zero.moment, 0);
  assert.deepEqual(
    zero.rows.filter((r) => !r.delta).map((r) => r.q),
    [-7.5, 7.5],
  );
  const high = axialField(dy, -0.5, 7, 1);
  close(high.moment, 10);
  close(high.moment, -axialField(dy, -0.5, -7, 1).moment);
});

test("Curie limit and derivative of the thermally averaged moment", () => {
  const gd = groundTerm(7);
  const zero = axialField(gd, 0.25, 0, 8);
  assert.ok(zero.rows.every((r) => r.delta === 0 && r.population === 1 / 8));
  close(zero.chiT, (4.71425 * 63) / 3);
  const h = 1e-4;
  const along = (b) => axialField(groundTerm(8), 0.1, b, 15);
  const derivative = (along(2 + h).moment - along(2 - h).moment) / (2 * h);
  close(along(2).chiT, (derivative * 15 * 4.71425) / 0.671713815, 1e-6);
});
