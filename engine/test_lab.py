"""Run with python engine/test_lab.py, add --live for real CPU single points."""
import http.client
import json
import math
import subprocess
import sys
import threading
import unittest
from dataclasses import asdict, replace
from unittest.mock import patch

from calculators import calculate, evaluate
from serve import API, LabServer
from systems import Job, IONS, sites
from tutor import explain
from weights import ROOT

LIVE = "--live" in sys.argv
if LIVE:
    sys.argv.remove("--live")
AQUA = Job("orbmol", "aqua9", "Gd", 2.42)
NITRIDE = Job("chgnet", "nitride", "Gd", 4.98)
CUSTOM = {"system": "water-shell", "engine": "orbmol", "ion": "Gd",
          "oxygen": [[2.3, 0, 0], [-2.3, 0, 0], [0, 2.3, 0], [0, -2.3, 0],
                     [.2, 0, 2.4], [0, 0, -2.4]]}


def payload(job):
    return {k: v for k, v in asdict(job).items() if v is not None}


class Systems(unittest.TestCase):
    def test_custom_shell(self):
        job = Job.parse(CUSTOM)
        self.assertEqual(len(sites(job)), 19)
        for atom, source in zip(sites(job)[1::3], CUSTOM["oxygen"], strict=True):
            self.assertEqual(list(atom[1:]), source)
        for oxygen in sites(job.reference)[1::3]:
            self.assertAlmostEqual(math.hypot(*oxygen[1:]), 2.45)
        for change in ({"engine": "mace"}, {"ion": "Fe"}, {"oxygen": []},
                       {"oxygen": [[0, 0, 0]] * 7}, {"oxygen": [[1, 2, True]] * 8},
                       {"oxygen": [[2.3, 0, 0]] * 8}, {"distance": 2.4}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                sites(Job.parse({**CUSTOM, **change}))

    def test_spin_and_domain(self):
        self.assertEqual([replace(AQUA, ion=i).spin for i in IONS], [1,2,3,4,5,6,7,8,7,6,5,4,3,2,1])
        self.assertEqual(Job.parse(payload(AQUA)), AQUA)
        self.assertEqual(Job.parse(payload(NITRIDE)), NITRIDE)
        for invalid in [{"engine": "mace"}, {"ion": "Y"}, {"ion": []}, {"system": "nitride"},
                        {"system": []}, {"charge": 0}, {"distance": math.nan}, {"distance": 1.e18},
                        {"twist": 90}, {"height": True}, {"height": .1}, {"height": None}]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                Job.parse({**payload(AQUA), **invalid})
        with self.assertRaisesRegex(ValueError, "2.10"):
            sites(replace(AQUA, height=.30))

    def test_export_matches_actual_engine_structure_for_each_family(self):
        jobs = [AQUA, replace(AQUA, system="aqua8", height=.81, twist=31),
                replace(AQUA, height=1.11), replace(AQUA, system="aqua8"), NITRIDE]
        # Also exercise a nonstandard shape to catch swapped axes or a sign convention.
        js = """
import {coordinates} from './app/research/geometry.ts';
import {atomicSites} from './app/research/ai/energy.ts';
const jobs=JSON.parse(process.argv[1]);
console.log(JSON.stringify(jobs.map(j => atomicSites(j, j.system === 'nitride' ? []
    : coordinates(j.system === 'aqua8' ? 'ln8':'ln9',j.height,j.twist)))));
"""
        output = subprocess.check_output(
            ["node", "--experimental-strip-types", "--input-type=module", "-e", js,
             json.dumps(list(map(payload, jobs)))], cwd=ROOT
        )
        for job, exported in zip(jobs, json.loads(output), strict=True):
            for atom, front in zip(sites(job), exported, strict=True):
                self.assertEqual(atom[0], front["element"])
                self.assertLess(math.dist(atom[1:], front["xyz"]), 1e-10)

    def test_no_prompt_without_local_model(self):
        with self.assertRaises(OSError):
            explain(None, {"lesson":"结构测定", "facts":"模拟", "question":"壳层距离？"})
        with self.assertRaises(ValueError):
            explain(None, {"lesson":"结构测定", "facts":"模拟", "question":"x"*301})


class LocalApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = LabServer(0, "<html><head></head></html>", ["orbmol"])
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=3)

    def request(self, path, body=None, origin=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=4)
        headers = {"Origin": origin or self.server.origin, "Content-Type": "application/json", "X-Orbital-Lab": "1"}
        try:
            conn.request("GET" if body is None else "POST", path, body, headers)
            response = conn.getresponse()
            return response.status, response.read()
        finally:
            conn.close()

    def test_local_document_and_status(self):
        status, page = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn(b'orbital-local', page)
        status, reply = self.request(API + "status")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(reply), {"engines": ["orbmol"], "tutor": None})

    def test_local_input_checks_and_busy(self):
        path = API + "calculate"
        sample = json.dumps(payload(AQUA))
        with patch("serve.calculate", return_value={"delta": .12}) as predict:
            self.assertEqual(self.request(path, sample, "https://example.invalid")[0], 403)
            self.assertEqual(self.request(path, "x" * 8200)[0], 413)
            self.assertEqual(self.request(path, "{")[0], 400)
            self.assertEqual(self.request(path, json.dumps(payload(NITRIDE)))[0], 503)
            with self.server.busy:
                self.assertEqual(self.request(path, sample)[0], 429)
            predict.assert_not_called()
            status, reply = self.request(path, sample)
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(reply)["delta"], .12)
            predict.assert_called_once_with(AQUA)


@unittest.skipUnless(LIVE, "add --live to load all three neural potentials")
class FullModels(unittest.TestCase):
    def test_custom_shell_energy(self):
        job = Job.parse(CUSTOM)
        result = calculate(job)
        self.assertEqual(result["multiplicity"], 8)
        self.assertEqual(result["positions"], sites(job))
        self.assertEqual(len(result["forces"]), 19)
        self.assertAlmostEqual(result["delta"], result["energy"] - result["reference"])

    def test_forces_pressure_and_reference(self):
        for job in [AQUA, NITRIDE, replace(NITRIDE, engine="mace"),
                    replace(AQUA, system="aqua8", ion="Eu", height=.74, twist=34)]:
            with self.subTest(engine=job.engine, system=job.system):
                result = calculate(job)
                self.assertAlmostEqual(calculate(job.reference)["delta"], 0., places=10)
                self.assertAlmostEqual(result["delta"], result["energy"] - result["reference"])
                self.assertEqual(len(sites(job)), len(result["forces"]))
                self.assertTrue(math.isfinite(result["maxForce"]))
                h = .001 if job.engine != "chgnet" else .002
                plus = evaluate(replace(job, distance=job.distance + h))["energy"]
                minus = evaluate(replace(job, distance=job.distance - h))["energy"]
                derivative = (plus - minus) / (2*h)
                if job.system == "nitride":
                    # Eight atoms/cell. p = -dE_cell/dV, V = a³ and eV/Å³ to GPa.
                    pressure = -derivative * 8 * 160.2176634 / (3 * job.distance**2)
                    print(job.engine, "GPa model/finite difference", result["pressureGPa"], pressure)
                    self.assertAlmostEqual(pressure, result["pressureGPa"], delta=.06)
                    if job.engine == "chgnet":
                        self.assertTrue(math.isfinite(result["meanLnMoment"]))
                else:
                    self.assertEqual(result["multiplicity"], job.spin)
                    self.assertEqual(result["charge"], 3)
                    # Along a rigid radial scan all three atoms move with the O direction.
                    atoms = sites(job)
                    gradient = -sum(sum(f * x / job.distance for f, x in zip(force, atoms[i][1:]))
                                    for i in range(1, len(atoms), 3) for force in result["forces"][i:i+3])
                    print(job.engine, "eV/A projected/finite difference", gradient, derivative)
                    self.assertAlmostEqual(gradient, derivative, delta=.003)


if __name__ == "__main__":
    unittest.main(verbosity=2)
