import assert from "node:assert/strict";
import test from "node:test";
import { channels, decayCSV, fitDecay, photon, syntheticDecay } from "../app/research/decayModel.ts";

test("representative Eu and Er photons use vacuum wavelengths", () => {
  const eu = photon(612);
  assert.equal(Math.round(eu.wavenumber), 16340);
  assert.ok(Math.abs(eu.ev - 2.02589) < 1e-5);
  assert.equal(photon(1530).ev.toFixed(3), "0.810");
});

test("weaker sensitization lowers overall yield at unchanged lifetime", () => {
  assert.deepEqual(channels(400, 600, 0.5), { tauMs: 1, intrinsic: 0.4, overall: 0.2 });
  const direct = channels(400, 600, 1);
  assert.equal(direct.tauMs, 1);
  assert.equal(direct.overall, 0.4);
  assert.equal(channels(400, 0, 0.5).intrinsic, 1);
});

test("exact exponential fit recovers decay and CSV preserves units and data origin", () => {
  const fit = fitDecay("0, 1e3\n0.5\t500\n1， 250\n  1.5 125");
  assert.ok(Math.abs(fit.tauMs - 0.5 / Math.log(2)) < 1e-12);
  assert.equal(fit.rSquared, 1);
  assert.ok(fit.standardError < 1e-12);
  const csv = decayCSV(fit, "custom").split("\r\n");
  assert.equal(csv.length, 5);
  assert.match(csv[0], /time_ms.*log_residual.*tau_ms/);
  assert.match(csv[2], /^custom,0.5,500,/);
});

test("synthetic mixed signal exposes systematic residuals hidden by high R²", () => {
  for (const tau of [1, 10, 1000 / 4200]) {
    const single = fitDecay(syntheticDecay(tau, false));
    assert.ok(Math.abs(single.tauMs / tau - 1) < 0.01);
    const mixed = fitDecay(syntheticDecay(tau, true));
    assert.ok(mixed.rSquared > 0.98);
    assert.ok(mixed.points[0].residual > 0);
    assert.ok(mixed.points[5].residual < 0);
    assert.ok(mixed.points.at(-1).residual > 0);
  }
});

test("invalid time or intensity and non-decaying datasets are rejected", () => {
  const bad = [
    "",
    "0, 2\n1, 1",
    "0 3\n1 2\n2 0",
    "0 3\n1 2\n1 1",
    "0 3\n2 2\n1 1",
    "0 1\n1 2\n2 3",
    "0 2\n1 2\n2 2",
    "0,3\n1, 2, 1\n2,1",
    "0,1e999\n1,2\n2,1",
    "0,,3\n1,2\n2,1",
    Array.from({ length: 501 }, (_, i) => [i, 502 - i].join(",")).join("\n"),
  ];
  for (const raw of bad) assert.ok(fitDecay(raw).error);
});
