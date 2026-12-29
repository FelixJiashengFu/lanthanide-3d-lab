import fit from "./energy.json" with { type: "json" };
import type { Vec3 } from "../geometry";

export type System = "aqua8" | "aqua9" | "nitride";
export type Engine = "orbmol" | "chgnet" | "mace";
export type Pose = { system: "aqua8" | "aqua9"; height: number; twist: number };
export type Job = {
  system: System;
  engine: Engine;
  ion: string;
  distance: number;
  height?: number;
  twist?: number;
};
export type Prediction = {
  engine: Engine;
  system: System;
  ion: string;
  distance: number;
  delta: number;
  energy: number;
  reference: number;
  maxForce: number;
  forces: Vec3[];
  pressureGPa?: number;
  meanLnMoment?: number;
  charge?: number;
  multiplicity?: number;
  ms: number;
};

export const engineNames = { orbmol: "OrbMol", chgnet: "CHGNet", mace: "MACE-MP-0" };
export function domain(system: System) {
  return system === "nitride"
    ? { center: 5.05, half: 0.5, min: 4.55, max: 5.55, step: 0.01, symbol: "a", unit: "eV/原子" }
    : { center: 2.45, half: 0.25, min: 2.2, max: 2.7, step: 0.005, symbol: "R", unit: "eV/簇" };
}

// Fixed-shape kernel regressors from engine/train.py. Never extrapolate in R, a or shape.
type Curve = { w: number[]; anchors: number[]; mae: number; max: number };
const curves: Record<string, Curve> = fit.curves;
export function potential(job: Job) {
  const { engine, system, ion, distance, height, twist } = job;
  const curve = curves[[system, engine, ion].join("-")];
  if (!curve) throw new RangeError("没有对应的引擎、元素或结构。");
  const { center, half, min, max, step } = domain(system);
  if (!(distance >= min && distance <= max)) throw new RangeError("距离超出模型范围。");
  if (height !== undefined || twist !== undefined) throw new RangeError("形变构型须用完整引擎计算。");
  function forward(t: number) {
    const [a, b, c, ...kernel] = curve.w;
    return kernel.reduce(
      (sum, w, i) => {
        const z = (t - (i / 10 - 1)) / fit.sigma;
        return sum + w * Math.exp(-0.5 * z * z);
      },
      a + b * t + c * t * t,
    );
  }
  const zero = forward(0);
  const predict = (x: number) => forward((x - center) / half) - zero;
  const points = Array.from({ length: 101 }, (_, i) => {
    const x = Number((min + i * step).toFixed(3));
    return { x, y: predict(x), teacher: i % 5 === 0 ? curve.anchors[i / 5] : undefined };
  });
  const low = points.reduce((a, b) => (a.y <= b.y ? a : b));
  return { delta: predict(distance), points, low, mae: curve.mae, max: curve.max };
}

export function validResult(job: Job, r: Prediction) {
  const count = job.system === "nitride" ? 8 : job.system === "aqua8" ? 25 : 28;
  return (
    r.engine === job.engine &&
    r.system === job.system &&
    r.ion === job.ion &&
    r.distance === job.distance &&
    [r.delta, r.energy, r.reference, r.maxForce, r.ms].every(Number.isFinite) &&
    Math.abs(r.energy - r.reference - r.delta) < 1e-7 &&
    (job.system === "nitride"
      ? Number.isFinite(r.pressureGPa)
      : r.charge === 3 && Number.isInteger(r.multiplicity)) &&
    (job.engine !== "chgnet" || Number.isFinite(r.meanLnMoment)) &&
    Array.isArray(r.forces) &&
    r.forces.length === count &&
    r.forces.every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))
  );
}

export type Site = { element: string; xyz: Vec3 };
// Same atom order as engine/systems.py. Each Ln–O direction is the H–O–H bisector.
export function atomicSites(job: Job, axes: Vec3[]): Site[] {
  const { system, ion, distance } = job;
  if (system === "nitride") {
    const fcc = [
      [0, 0, 0],
      [0, 0.5, 0.5],
      [0.5, 0, 0.5],
      [0.5, 0.5, 0],
    ];
    return [...fcc, ...fcc.map((p) => p.map((v) => 0.5 - v))].map((v, i) => ({
      element: i < 4 ? ion : "N",
      xyz: v.map((x) => x * distance) as Vec3,
    }));
  }
  if (axes.length !== (system === "aqua9" ? 9 : 8)) throw new RangeError("水合层数目不符。");
  const sites: Site[] = [{ element: ion, xyz: [0, 0, 0] }];
  const half = (104.52 * Math.PI) / 360;
  for (const axis of axes) {
    const [x, , z] = axis;
    const rho = Math.hypot(x, z);
    const tangent = [-z / rho, 0, x / rho];
    const oxygen = axis.map((v) => v * distance) as Vec3;
    sites.push({ element: "O", xyz: oxygen });
    for (const sign of [-1, 1]) {
      const xyz = axis.map(
        (u, i) => oxygen[i] + 0.9572 * (Math.cos(half) * u + sign * Math.sin(half) * tangent[i]),
      ) as Vec3;
      sites.push({ element: "H", xyz });
    }
  }
  return sites;
}

export function xyzText(job: Job, sites: Site[], spin: number) {
  const a = job.distance;
  const metadata =
    job.system === "nitride"
      ? 'Lattice="' + [a, 0, 0, 0, a, 0, 0, 0, a].join(" ") + '" pbc="T T T"'
      : "charge=3 multiplicity=" + spin + ' pbc="F F F"';
  return (
    [
      sites.length,
      metadata + " Properties=species:S:1:pos:R:3",
      ...sites.map(({ element, xyz }) => [element, ...xyz.map((v) => v.toFixed(9))].join(" ")),
    ].join("\n") + "\n"
  );
}

export function energyCsv(job: Job, result: ReturnType<typeof potential>) {
  const { symbol, center } = domain(job.system);
  const unit = job.system === "nitride" ? "atom" : "cluster";
  return [
    "source,teacher,system,element," +
      symbol +
      "_A,reference_A,delta_eV_per_" +
      unit +
      ",precomputed_teacher_delta_eV_per_" +
      unit +
      ",holdout_mae_eV_per_" +
      unit,
    ...result.points.map(({ x, y, teacher }) =>
      [
        "browser-rbf",
        engineNames[job.engine],
        job.system,
        job.ion,
        x,
        center,
        y.toFixed(9),
        teacher ?? "",
        result.mae,
      ].join(","),
    ),
  ].join("\r\n");
}
