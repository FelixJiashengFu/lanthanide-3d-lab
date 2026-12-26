import assert from "node:assert/strict";
import test from "node:test";
import { contractionFit } from "../app/research/contractionFit.ts";

test("six-coordinate Ln3+ least-squares fit and residual signs", () => {
  const radii = [
    1.032, 1.01, 0.99, 0.983, 0.97, 0.958, 0.947, 0.938, 0.923, 0.912, 0.901, 0.89, 0.88, 0.868, 0.861,
  ];
  const { intercept, slope, r2, rmse, residuals } = contractionFit(radii);
  assert.equal(intercept.toFixed(5), "1.01988");
  assert.equal(slope.toFixed(5), "-0.01176");
  assert.equal(r2.toFixed(4), "0.9932");
  assert.equal((100 * rmse).toFixed(2), "0.42");
  assert.ok(residuals[0] > 0 && residuals[14] > 0);
  assert.ok(residuals.slice(2, 7).every((r) => r < 0));
  assert.ok(Math.abs(residuals.reduce((s, r) => s + r, 0)) < 1e-12);
  assert.ok(Math.abs(residuals.reduce((s, r, i) => s + i * r, 0)) < 1e-12);
});
