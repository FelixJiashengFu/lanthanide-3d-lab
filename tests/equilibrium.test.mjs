import assert from "node:assert/strict";
import test from "node:test";
import { defaults, hydrolysis, speciate, sweep, curveCSV } from "../app/research/equilibrium-model.ts";

function close(value, expected) {
  assert.ok(Math.abs(value - expected) <= 1e-12 * Math.abs(expected), `${value} ≠ ${expected}`);
}

test("speciation conserves metal and ligand and respects mass action across the slider bounds", () => {
  for (const ion of Object.keys(hydrolysis))
    for (const logBeta of [3, 10])
      for (const pKa of [4, 9])
        for (const metalUM of [10, 500])
          for (const ratio of [0, 0.1, 1, 1.2, 3]) {
            const m = metalUM * 1e-6;
            for (const p of sweep({ ion, logBeta, pKa, metalUM, ratio })) {
              assert.ok(
                p.aqua >= 0 && p.hydroxo >= 0 && p.ligand >= 0 && p.protonated >= 0 && p.complex >= 0,
              );
              close(p.aqua + p.hydroxo + p.complex, m);
              close(p.ligand + p.protonated + p.complex, m * ratio);
              close(p.aqua * p.ligand * 10 ** logBeta, p.complex);
              close(p.hydroxo / p.aqua, 10 ** (p.pH - hydrolysis[ion]));
              if (ratio) close(p.protonated / p.ligand, 10 ** (pKa - p.pH));
            }
          }
});

test("half hydrolysis at the literature pKh with no ligand", () => {
  const result = speciate({ ...defaults, ratio: 0 }, 7.83);
  close(result.aqua, 50e-6);
  close(result.hydroxo, result.aqua);
  assert.equal(result.complex, 0);
});

test("the binding maximum is centered on the mean of pKa and pKh", () => {
  const peak = (defaults.pKa + hydrolysis[defaults.ion]) / 2;
  const left = speciate(defaults, peak - 1);
  const right = speciate(defaults, peak + 1);
  close(left.complex, right.complex);
  assert.ok(speciate(defaults, peak).complex > left.complex);
});

test("CSV preserves the simulated species, units and conditions", () => {
  const points = sweep(defaults);
  const [header, ...rows] = curveCSV(defaults, points).split("\r\n");
  assert.equal(rows.length, 181);
  assert.match(header, /ML_mol_L/);
  assert.equal(rows[0].split(",")[8], "2");
  assert.equal(rows.at(-1).split(",")[8], "11");
  assert.ok(
    rows.every(
      (row) => row.startsWith("simulated,Gd,25,7.83,") && row.split(",").length === header.split(",").length,
    ),
  );
});
