"""Rebuild the small energy surrogates and their genuinely withheld test labels."""
import argparse
import json
from hashlib import sha256
from pathlib import Path

from calculators import evaluate
from systems import IONS, Job, RANGES, SYSTEMS
from weights import ROOT, checkpoint

import numpy as np

# Withhold every midpoint. Training centers are -1, -0.9, ..., 1.
GRID = np.linspace(-1, 1, 41)
CENTERS = GRID[::2]
WIDTH = 0.23
RIDGE = 1e-8
OUTPUT = ROOT / "app/research/ai/energy.json"
LABELS = ROOT / "tests/ai-holdout.json"


def features(x):
    kernel = np.exp(-0.5 * ((x[:, None] - CENTERS) / WIDTH) ** 2)
    trend = np.column_stack([np.ones_like(x), x, x ** 2])
    return np.column_stack([trend, kernel])


def fit(y):
    # Gaussian kernel ridge regression with an unpenalized quadratic mean.
    a = features(CENTERS)
    matrix = np.block([[a[:, :3], a[:, 3:] + RIDGE * np.eye(len(CENTERS))],
                       [np.zeros((3, 3)), a[:, :3].T]])
    return np.linalg.solve(matrix, np.r_[y, [0., 0., 0.]]).round(12)


def teacher(system, engine, ion, cache, resume):
    file = cache / f"{system}-{engine}-{ion}.json"
    if resume and file.is_file():
        return np.array(json.loads(file.read_text()))
    center, half = RANGES[system]
    values = [evaluate(Job(engine, system, ion, round(center + t * half, 6)))["energy"] for t in GRID]
    delta = np.array(values) - values[len(GRID) // 2]
    file.write_text(json.dumps(delta.tolist(), allow_nan=False))
    return delta


def build(resume=False):
    fingerprint = sha256()
    for source in ("systems.py", "calculators.py", "requirements.txt"):
        fingerprint.update((Path(__file__).parent / source).read_bytes())
    for name in ("chgnet", "mace", "orbmol"):
        fingerprint.update(checkpoint(name)[1].encode())
    fingerprint.update(GRID.tobytes())
    cache = ROOT / "work" / ("scans-" + fingerprint.hexdigest()[:12])
    cache.mkdir(parents=True, exist_ok=True)
    curves, tests = {}, {}
    for system, engines in SYSTEMS.items():
        for engine in engines:
            for ion in IONS:
                key = f"{system}-{engine}-{ion}"
                target = teacher(system, engine, ion, cache, resume)
                weights = fit(target[::2])
                prediction = features(GRID[1::2]) @ weights - (features(np.array([0])) @ weights)[0]
                deviation = np.abs(prediction - target[1::2])
                print(f"{key:22} mean {deviation.mean()*1000:.4f} max {deviation.max()*1000:.4f} meV", flush=True)
                curves[key] = {"w": weights.tolist(), "anchors": target[::2].round(12).tolist(),
                               "mae": round(deviation.mean(), 11),
                               "max": round(deviation.max(), 11)}
                tests[key] = target[1::2].round(12).tolist()
    OUTPUT.parent.mkdir(exist_ok=True)
    for path, obj in [(LABELS, tests), (OUTPUT, {"sigma": WIDTH, "curves": curves})]:
        path.write_text(json.dumps(obj, allow_nan=False, separators=(",", ":")).replace(',"aqua', ',\n"aqua')
                        .replace(',"nitride', ',\n"nitride') + "\n")
    print(f"{len(curves)} curves, {len(curves)*21} training and {len(curves)*20} test points")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--resume", action="store_true", help="reuse completed local scans")
    build(parser.parse_args().resume)
