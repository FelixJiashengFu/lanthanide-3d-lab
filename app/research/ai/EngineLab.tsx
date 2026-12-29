"use client";

import { useState } from "react";
import { coordinates, measure, referenceHeight } from "../geometry";
import { groundTerm, ions } from "../spinModel";
import {
  atomicSites,
  domain,
  energyCsv,
  engineNames,
  potential,
  validResult,
  xyzText,
  type Engine,
  type Job,
  type Pose,
  type Prediction,
  type Site,
  type System,
} from "./energy";
import { Tutor, useLocal, usePost } from "./Local";
import { EnergyPlot, SiteView } from "./Plots";

type Props = { ion: number; selectIon: (i: number) => void; pose?: Pose };
const fileLink = (s: string) => "data:text/plain;charset=utf-8," + encodeURIComponent(s);
const formatMeV = (v: number) => (1000 * v).toFixed(3);
const formatEnergy = (v: number) => (v > 0 ? "+" : "") + v.toFixed(4);

function RunButton({ job, onResult }: { job: Job; onResult: (r?: Prediction) => void }) {
  const { submit, pending, error, cancel } = usePost<Prediction>("calculate");
  async function run() {
    onResult();
    const response = await submit(job, (r) => validResult(job, r));
    if (response) onResult(response);
  }
  return (
    <div className="ai-run">
      {pending ? (
        <button type="button" onClick={cancel}>
          停止等待
        </button>
      ) : (
        <button type="button" onClick={run}>
          运行完整 {engineNames[job.engine]}
        </button>
      )}
      <p role="status">
        {error || (pending ? "首次加载可能需要一两分钟…" : "本机 CPU · 单点能量与逐原子力")}
      </p>
    </div>
  );
}

function FullRun({
  job,
  sites,
  preview,
  result,
  viewForces,
}: {
  job: Job;
  sites: Site[];
  preview?: number;
  result: Prediction;
  viewForces: () => void;
}) {
  const name = engineNames[job.engine];
  const { unit, center } = domain(job.system);
  return (
    <section className="ai-live" aria-label="完整引擎复算" id="ai-result">
      <h4>{name} · 本机单点结果</h4>
      <dl className="readings">
        <div>
          <dt>相对能量 / {unit}</dt>
          <dd>{formatEnergy(result.delta)}</dd>
        </div>
        <div>
          <dt>最大原子力 / eV·Å⁻¹</dt>
          <dd>{result.maxForce.toExponential(3)}</dd>
        </div>
        {preview !== undefined && (
          <div>
            <dt>代理绝对偏差 / {job.system === "nitride" ? "meV·原子⁻¹" : "meV·簇⁻¹"}</dt>
            <dd>{formatMeV(Math.abs(result.delta - preview))}</dd>
          </div>
        )}
        {result.pressureGPa !== undefined && (
          <div>
            <dt>静水压力 / GPa</dt>
            <dd>{result.pressureGPa.toFixed(3)}</dd>
          </div>
        )}
        {result.meanLnMoment !== undefined && (
          <div>
            <dt>{job.ion} 位点平均磁矩 / μB</dt>
            <dd>{result.meanLnMoment.toFixed(3)}</dd>
          </div>
        )}
      </dl>
      <p>
        当前能量 {result.energy.toFixed(6)} {unit}，{center.toFixed(2)} Å 参考能量{" "}
        {result.reference.toFixed(6)} {unit}。相同输入复用本机结果。
        {job.system === "nitride" && "理想晶胞中原子力可因对称性趋于零，是否需要改变晶格常数还要看压力。"}
      </p>
      {job.engine === "orbmol" && (
        <button type="button" className="ai-view-force" onClick={viewForces}>
          在三维结构中查看受力 ↑
        </button>
      )}
      <a
        className="go-lab"
        download={"ORBITAL-" + job.ion + "-" + job.system + "-" + job.engine + ".json"}
        href={fileLink(
          JSON.stringify(
            {
              input: job,
              positionsAngstrom: sites,
              units: { energy: unit, forces: "eV/Angstrom", pressure: "GPa", moment: "muB" },
              referenceDistanceAngstrom: center,
              result,
            },
            null,
            2,
          ),
        )}
      >
        导出结构、能量与逐原子力 JSON
      </a>
    </section>
  );
}

export default function EngineLab({ ion, selectIon, pose }: Props) {
  const { engines, tutor, error } = useLocal();
  const [aqua, setAqua] = useState<Pose["system"]>(pose?.system ?? "aqua9");
  const [solid, setSolid] = useState(false);
  const [crystalEngine, setCrystalEngine] = useState<"chgnet" | "mace">("chgnet");
  const [aquaR, setAquaR] = useState(2.42);
  const [lattice, setLattice] = useState(4.98);
  const [showAtoms, setShowAtoms] = useState(false);
  const [forceRevision, setForceRevision] = useState(0);
  const [usePose, setUsePose] = useState(!!pose);
  const [last, setLast] = useState<{ input: string; result: Prediction }>();
  const system: System = solid ? "nitride" : aqua;
  const selected = solid ? lattice : aquaR,
    setDistance = solid ? setLattice : setAquaR;
  const engine: Engine = solid ? crystalEngine : "orbmol";
  const term = groundTerm(ion),
    symbol = term.symbol;
  const cn = system === "aqua8" ? 8 : 9;
  const geometry = cn === 8 ? "ln8" : "ln9";
  const adopted = pose && pose.system === system && usePose ? pose : undefined;
  const h = adopted?.height ?? referenceHeight(geometry),
    twist = adopted?.twist ?? 45;
  const altered = !solid && (h !== referenceHeight(geometry) || (cn === 8 && twist !== 45));
  const job: Job = {
    system,
    engine,
    ion: symbol,
    distance: selected,
    ...(altered ? { height: h, ...(cn === 8 ? { twist } : {}) } : {}),
  };
  const { center, min, max, step, unit } = domain(system);
  const spin = term.unpaired + 1;
  const axes = solid ? [] : coordinates(geometry, h, twist);
  const sites = atomicSites(job, axes);
  const crowded = !solid && measure(axes).closest.distance * Math.min(selected, center) < 2.1;
  const curve = altered ? undefined : potential(job);
  const other = solid ? potential({ ...job, engine: engine === "mace" ? "chgnet" : "mace" }) : undefined;
  const atEdge = curve && [min, max].includes(curve.low.x);
  const atomsVisible = showAtoms || altered;
  const formula = solid ? symbol + "N" : "[" + symbol + "(H₂O)" + (cn === 8 ? "₈" : "₉") + "]³⁺";
  const name = engineNames[engine];
  const current = curve?.points.find((p) => p.x === selected)?.teacher;
  const file = "ORBITAL-" + symbol + "-" + system + "-" + engine;
  const input = JSON.stringify(job);
  const result = last?.input === input ? last.result : undefined;
  const ready = engines.includes(engine);
  return (
    <div className="study ai-lab">
      <h3>{solid ? "晶格拉伸时，两个模型的预测一致吗？" : "拉伸水合层，能量怎样变化？"}</h3>
      <p>
        {solid
          ? "保持岩盐结构不变，比较 CHGNet 和 MACE-MP-0 的相对能量曲线。每个引擎用自己的参考能量归零。"
          : "改变金属与水氧之间的距离，观察同一水合簇的能量变化。切到全原子结构，转动模型查看水分子的朝向。"}
      </p>
      <div className="study-grid">
        <div className="controls">
          <div className="ai-switch" role="group" aria-label="研究体系">
            <button type="button" aria-pressed={!solid} onClick={() => setSolid(false)}>
              水合离子
            </button>
            <button type="button" aria-pressed={solid} onClick={() => setSolid(true)}>
              氮化物晶体
            </button>
          </div>
          <label htmlFor="ai-ion">
            镧系元素
            <select id="ai-ion" value={ion} onChange={(e) => selectIon(+e.target.value)}>
              {ions.map((s, i) => (
                <option value={i} key={s}>
                  {i + 57}　{s}
                  {solid ? "N" : "³⁺"}
                </option>
              ))}
            </select>
          </label>
          {!solid ? (
            <label htmlFor="ai-coordination">
              水合层构型
              <select
                id="ai-coordination"
                value={system}
                onChange={(e) => setAqua(e.target.value as Pose["system"])}
              >
                <option value="aqua8">CN8 四方反棱柱</option>
                <option value="aqua9">CN9 三帽三棱柱</option>
              </select>
            </label>
          ) : (
            <label htmlFor="ai-engine">
              主引擎
              <select
                id="ai-engine"
                value={engine}
                onChange={(e) => setCrystalEngine(e.target.value as "chgnet" | "mace")}
              >
                <option value="chgnet">CHGNet 0.3.0</option>
                <option value="mace">MACE-MP-0 small</option>
              </select>
            </label>
          )}
          <label htmlFor="ai-distance">
            {solid ? "晶格常数 a" : symbol + "–O 距离 R"}
            <output>{selected.toFixed(3)} Å</output>
            <input
              id="ai-distance"
              type="range"
              min={min}
              max={max}
              step={step}
              value={selected}
              onChange={(e) => setDistance(+e.target.value)}
            />
          </label>
          <p className="ai-conditions">
            {solid
              ? "周期晶胞 · 4 个金属和 4 个氮"
              : "孤立簇 · 电荷 +3 · 自旋多重度 " +
                spin +
                " · h = " +
                h.toFixed(2) +
                (cn === 8 ? " · φ = " + twist + "°" : "")}
          </p>
          {adopted && <p>已带入配位几何实验的构型。</p>}
          {altered ? (
            <button
              type="button"
              onClick={() => {
                setUsePose(false);
                setShowAtoms(false);
              }}
            >
              恢复参考构型并显示扫描
            </button>
          ) : (
            curve && (
              <button
                type="button"
                onClick={() => {
                  setDistance(curve.low.x);
                  setShowAtoms(false);
                }}
              >
                {atEdge ? "查看边界" : "定位最低点"} · <span>{curve.low.x.toFixed(3)} Å</span>
              </button>
            )
          )}
          <button type="button" onClick={() => setDistance(center)}>
            回到零点 · <span>{center.toFixed(2)} Å</span>
          </button>
          {ready && !crowded && (
            <RunButton
              key={input}
              job={job}
              onResult={(r) => setLast(r ? { input, result: r } : undefined)}
            />
          )}
          {result && (
            <button
              type="button"
              className="ai-jump"
              onClick={() => document.getElementById("ai-result")?.scrollIntoView()}
            >
              <span role="status">
                已复算 · ΔE {formatEnergy(result.delta)} {unit} ↓
              </span>
            </button>
          )}
          <div className="ai-exports">
            <a download={file + ".xyz"} href={fileLink(xyzText(job, sites, spin))}>
              结构 XYZ
            </a>
            {curve && (
              <a download={file + ".csv"} href={fileLink(energyCsv(job, curve))}>
                扫描 CSV
              </a>
            )}
          </div>
        </div>
        <figure id="ai-model">
          <div className="ai-figure-head">
            <div>
              <b>{formula}</b>
              <span>
                {name}
                {result && atomsVisible && !solid
                  ? " · 本机受力结果"
                  : curve
                    ? " · 离线代理"
                    : " · 自定义构型"}
              </span>
            </div>
            <div className="ai-switch" role="group" aria-label="AI 视图">
              <button
                type="button"
                aria-pressed={!atomsVisible}
                disabled={altered}
                onClick={() => setShowAtoms(false)}
              >
                能量曲线
              </button>
              <button type="button" aria-pressed={atomsVisible} onClick={() => setShowAtoms(true)}>
                全原子结构
              </button>
            </div>
          </div>
          {atomsVisible || !curve ? (
            <SiteView key={system + forceRevision} job={job} sites={sites} forces={result?.forces} />
          ) : (
            <EnergyPlot job={job} curve={curve} other={other} onPick={setDistance} />
          )}
          {curve && (
            <dl className="readings" aria-live="polite">
              <div>
                <dt>
                  {name} 代理 ΔE <span>/ {unit}</span>
                </dt>
                <dd>{formatEnergy(curve.delta)}</dd>
              </div>
              {other && (
                <div>
                  <dt>
                    {engine === "mace" ? "CHGNet" : "MACE-MP-0"} 代理 ΔE <span>/ {unit}</span>
                  </dt>
                  <dd>{formatEnergy(other.delta)}</dd>
                </div>
              )}
              <div>
                <dt>网格最低点</dt>
                <dd>{curve.low.x.toFixed(3)} Å</dd>
              </div>
              {!solid && (
                <div>
                  <dt>相对最低点 / {unit}</dt>
                  <dd>{(curve.delta - curve.low.y).toFixed(4)}</dd>
                </div>
              )}
            </dl>
          )}
          <figcaption>
            {atomsVisible
              ? "拖动或按方向键旋转。" +
                (solid
                  ? "边界原子重复显示，导出文件仅含晶胞内 8 个位置。"
                  : "氧为红色，氢为白色。水分子的朝向固定，未优化氢键。")
              : "点选曲线或拖动滑块。圆点来自完整引擎的 21 次预计算，线为浏览器中的径向基函数模型。"}
            {curve && (
              <>
                {" "}
                相对 {center.toFixed(2)} Å 归零。
                {current !== undefined && "当前预计算值 " + formatEnergy(current) + " " + unit + "。"} {name}{" "}
                代理在 20 个留出点的平均绝对误差为 {formatMeV(curve.mae)} {solid ? "meV/原子" : "meV/簇"}。
                {atEdge && "最低点在扫描边界，无法确定区间外趋势。"}
              </>
            )}
            {altered && "当前形变不在离线代理范围内，仅支持完整引擎单点计算。"}
          </figcaption>
        </figure>
      </div>
      {crowded ? (
        <p role="alert" className="limit">
          当前结构或参考结构有两个氧相距不足 2.10 Å。请恢复参考构型，或返回配位几何调整形状。
        </p>
      ) : ready ? (
        result && (
          <FullRun
            job={job}
            sites={sites}
            preview={curve?.delta}
            result={result}
            viewForces={() => {
              setShowAtoms(true);
              setForceRevision((old) => old + 1);
              document.getElementById("ai-model")?.scrollIntoView();
            }}
          />
        )
      ) : (
        <p className="ai-offline">
          {error ?? (altered ? "当前页面未连接完整 OrbMol。" : "当前使用浏览器轻量模型，无需联网。")}{" "}
          要复算单点和原子力，请从项目的本地 AI 启动器打开实验室。
        </p>
      )}
      {curve && (
        <Tutor
          lesson="AI 引擎"
          prompt={solid ? "怎样公平比较两种引擎的能量曲线？" : "能用这条曲线判定溶液里最稳定的配位数吗？"}
          facts={
            formula +
            "，" +
            name +
            " 离线代理在 " +
            selected.toFixed(3) +
            " Å 相对 " +
            center.toFixed(2) +
            " Å 的能量差为 " +
            formatEnergy(curve.delta) +
            " " +
            unit +
            "。" +
            (solid
              ? "每个模型需独立归零，只有同一组成下的相对能量趋势可比较。"
              : "只沿固定构型改变距离，缺少外层溶剂与熵，不同配位数的水分子数不同，不能据此判断溶液中的优先配位数。")
          }
        />
      )}
      <details>
        <summary>引擎、参考结构和误差怎样理解？</summary>
        <p>
          <b>水合簇</b>　OrbMol v1 conservative 以完整原子坐标、总电荷及多重度为输入。按自由 Ln³⁺ 的 4f
          排布指定 2S+1。固定 O–H 为 0.9572 Å，H–O–H 为 104.52°，角平分线沿金属到氧的方向向外。OMol25
          中镧系配合物样本有限，尤其不宜把罕见元素的输出当作基准值。
        </p>
        <p>
          <b>晶体</b>　CHGNet 0.3.0 和 MACE-MP-0 small 处理理想岩盐型
          LnN。没有把孤立离子的自旋态强加给晶体。CHGNet
          的位点磁矩不能直接替代自由离子有效磁矩或实验磁化率。两个引擎的绝对能量基准不同。
        </p>
        <p>
          <b>离线模式</b>　每条曲线在 21 个等间距位置训练，另在 20
          个区间中点验证。误差描述代理对上游模型的复现程度，不包含上游相对实验的误差。最低点来自 101
          个网格位置，只描述给定路径。水合数不同的簇不能直接比较总能。
        </p>
        <p>
          <b>本机模式</b>　项目中先运行 <code>npm run offline</code>，再按 README 安装权重并启动{" "}
          <code>python engine/serve.py</code>。本机已检测到的数值引擎为{" "}
          {engines.map((k) => engineNames[k]).join("、") || "无"}。
          {tutor ? "问答使用 " + tutor + "。" : "可用 --start-ollama 启用已安装的 Qwen3 助教。"}{" "}
          讲解与数值预测相互独立。
        </p>
        <p>结构测定和发光寿命另有两套浏览器神经网络，可以直接检查模拟谱和衰减曲线。</p>
      </details>
      <div className="refs">
        <a href="https://huggingface.co/Orbital-Materials/OrbMol" target="_blank" rel="noreferrer">
          OrbMol 模型卡
        </a>
        <a href="https://arxiv.org/abs/2505.08762" target="_blank" rel="noreferrer">
          OMol25 数据覆盖
        </a>
        <a href="https://chgnet.lbl.gov/" target="_blank" rel="noreferrer">
          CHGNet
        </a>
        <a
          href="https://github.com/ACEsuit/mace-foundations/releases/tag/mace_mp_0"
          target="_blank"
          rel="noreferrer"
        >
          MACE-MP-0
        </a>
        <a href="#structure">AI 反推壳层参数 ↗</a>
        <a href="#lifetimes">AI 检查衰减形状 ↗</a>
      </div>
    </div>
  );
}
