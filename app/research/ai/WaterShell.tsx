"use client";

import { groundTerm, ions } from "../spinModel";
import type { Vec3 } from "../geometry";
import { SiteView } from "./Plots";
import { usePost } from "./Local";
import type { Prediction } from "./energy";

type Atom = [string, number, number, number];
type WaterResult = Omit<Prediction, "system"> & {
  system: "water-shell";
  positions: Atom[];
  referencePositions: Atom[];
};
type Props = { ion: string; oxygen: Vec3[] };

export default function WaterShell({ ion, oxygen }: Props) {
  const { result, error, pending, submit, cancel } = usePost<WaterResult>("calculate");
  const index = ions.findIndex((s) => s === ion);
  const spin = groundTerm(index).unpaired + 1;
  const data = { engine: "orbmol", system: "water-shell", ion, oxygen };
  const count = 1 + 3 * oxygen.length;
  function valid(r: WaterResult) {
    return (
      r.system === data.system &&
      r.ion === ion &&
      r.engine === data.engine &&
      r.charge === 3 &&
      r.multiplicity === spin &&
      Math.abs(r.delta - (r.energy - r.reference)) < 1e-7 &&
      [r.maxForce, r.delta, r.energy, r.reference, r.distance].every(Number.isFinite) &&
      Array.isArray(r.forces) &&
      r.forces.length === count &&
      r.forces.every((f) => f.length === 3 && f.every(Number.isFinite)) &&
      [r.positions, r.referencePositions].every(
        (sites) =>
          Array.isArray(sites) &&
          sites.length === count &&
          sites.every(
            ([el, ...v], i) =>
              el === (i === 0 ? ion : i % 3 === 1 ? "O" : "H") && v.length === 3 && v.every(Number.isFinite),
          ),
      ) &&
      oxygen.every((point, i) => point.every((v, j) => v === r.positions[1 + i * 3][j + 1]))
    );
  }
  return (
    <div className="ai-shell">
      <h4>把这组坐标作为水合簇计算</h4>
      <p>
        仅当 {oxygen.length} 个氧都来自配位水、中心为 {ion}³⁺ 时使用。保留每个 Ln–O
        向量，沿朝外方向补上理想化氢原子。 水绕 Ln–O
        的取向由坐标轴约定，改变坐标系可能改变补氢结果。请勿用于羧酸根、氧化物或其他配体。
      </p>
      <div className="ai-actions">
        {pending ? (
          <button type="button" onClick={cancel}>
            停止等待
          </button>
        ) : (
          <button type="button" onClick={() => submit(data, valid)}>
            按 {oxygen.length} 个水分子补氢并运行 OrbMol
          </button>
        )}
        <span>点击后仅向本机发送元素和相对坐标。电荷 +3，多重度 {spin}。</span>
      </div>
      <div aria-live="polite">
        {error && <p className="limit">{error}</p>}
        {pending && <p>正在构建水合簇并计算参考能量…</p>}
        {result && (
          <>
            <SiteView
              job={result}
              sites={result.positions.map(([element, ...xyz]) => ({ element, xyz }))}
              forces={result.forces}
            />
            <dl className="readings">
              <div>
                <dt>全原子数</dt>
                <dd>{count}</dd>
              </div>
              <div>
                <dt>ΔE / eV·簇⁻¹</dt>
                <dd>{result.delta.toFixed(4)}</dd>
              </div>
              <div>
                <dt>最大原子力 / eV·Å⁻¹</dt>
                <dd>{result.maxForce.toFixed(4)}</dd>
              </div>
            </dl>
            <p>
              参考簇保留输入方向，将所有 Ln–O 键长统一为 2.45
              Å。能量差只比较这两个固定构型。拖动模型检查补氢取向。
            </p>
            <a
              className="go-lab"
              download={"ORBITAL-" + ion + "-water-shell.json"}
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(
                  JSON.stringify(
                    {
                      input: data,
                      units: { distance: "Angstrom", energy: "eV/cluster", forces: "eV/Angstrom" },
                      referenceDistanceAngstrom: 2.45,
                      result,
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              导出两组完整坐标、能量与原子力 JSON
            </a>
          </>
        )}
      </div>
    </div>
  );
}
