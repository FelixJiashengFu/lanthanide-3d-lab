"use client";

import { useState } from "react";
import { DecayAI } from "./ai/SignalPanels";
import { Tutor } from "./ai/Local";
import { Formula } from "./Formula";
import { channels, decayCSV, fitDecay, photon, syntheticDecay, type DecayFit } from "./decayModel";

type EmitterProps = { index: number; onSelect: (i: number) => void };

const lines = [
  {
    ion: "Ce³⁺",
    nm: 370,
    transition: "5d → 4f",
    note: "取 Ca₃MgSi₂O₈:Ce³⁺ 中的宽带峰作例子。外层 5d 轨道受晶体场和晶格振动影响较大，换基质可显著改变峰位。",
  },
  {
    ion: "Eu³⁺",
    nm: 612,
    transition: "⁵D₀ → ⁷F₂",
    note: "红光带的强度对局域环境敏感。可与同一上能级出发的 ⁵D₀ → ⁷F₁ 磁偶极带比较。",
  },
  {
    ion: "Tb³⁺",
    nm: 545,
    transition: "⁵D₄ → ⁷F₅",
    note: "该绿光带只占 ⁵D₄ 发射的一部分。只积分这一带会漏掉其他终态的光子。",
  },
  {
    ion: "Er³⁺",
    nm: 1530,
    transition: "⁴I₁₃/₂ → ⁴I₁₅/₂",
    note: "近红外小能隙更易被高频振动桥接。可在相同温度下比较含 O–H 与 O–D 的样品，检验多声子失活。",
  },
  {
    ion: "Yb³⁺",
    nm: 980,
    transition: "²F₅/₂ → ²F₇/₂",
    note: "吸收与发射谱带会重叠。改变浓度或光程，检查自吸收是否改变了表观峰形与衰减。",
  },
];

function PhotonScale({ index, onSelect }: EmitterProps) {
  const line = lines[index];
  const { ev, wavenumber } = photon(line.nm);
  return (
    <div className="study-grid">
      <div className="controls">
        <label>
          发射中心
          <select value={index} onChange={(e) => onSelect(Number(e.target.value))}>
            {lines.map((l, i) => (
              <option key={l.ion} value={i}>
                {l.ion} · {l.nm} nm
              </option>
            ))}
          </select>
        </label>
        <p>
          {line.transition}。{line.note}
        </p>
      </div>
      <figure>
        <Formula tex={String.raw`\Delta E=h\nu=hc\tilde\nu,\quad \tilde\nu=\frac{1}{\lambda_{\rm vac}}`} />
        <dl className="readings">
          <div>
            <dt>代表波长</dt>
            <dd>{line.nm} nm</dd>
          </div>
          <div>
            <dt>波数</dt>
            <dd>{wavenumber.toFixed(0)} cm⁻¹</dd>
          </div>
          <div>
            <dt>单光子能量</dt>
            <dd>{ev.toFixed(3)} eV</dd>
          </div>
        </dl>
        <figcaption>
          把示例波长近似视作真空波长。1 nm = 10⁻⁷ cm，故用 10⁷
          除以波长的纳米数即可得波数。峰位反映初末态能量差，无法单独给出发射概率。
        </figcaption>
      </figure>
    </div>
  );
}

function fmt(value: number, digits = 3) {
  if (Math.abs(value) < 1e-12) return "0";
  return Number(value.toPrecision(digits)).toString();
}

function DecayChart({ fit, reference }: { fit: DecayFit; reference: boolean }) {
  const { points } = fit;
  const first = points[0],
    last = points[points.length - 1];
  const upper = Math.max(first.predicted, ...points.map((p) => p.logI));
  const lower = Math.min(last.predicted, ...points.map((p) => p.logI));
  const extent = Math.max(0.001, ...points.map((p) => Math.abs(p.residual)));
  const referenceEnd = Math.min(last.t, first.logI - lower);
  const x = (t: number) => 82 + ((t - first.t) / (last.t - first.t)) * 434;
  const y = (v: number) => Number((38 + ((upper - v) / (upper - lower)) * 142).toFixed(4));
  const r = (v: number) => Number((258 - (v / extent) * 32).toFixed(4));
  const dot = points.length > 80 ? 2 : 4;
  return (
    <svg
      viewBox="0 0 560 340"
      role="img"
      aria-label={`时间分辨发光半对数图与残差，单指数拟合寿命 ${fmt(fit.tauMs)} 毫秒`}
      style={{ width: "100%", height: "auto", fontSize: 15 }}
      fill="#bcd2e5"
    >
      <text x="82" y="19">
        ln I
      </text>
      {reference && (
        <text x="516" y="19" textAnchor="end" fill="#e1adfb">
          τ = 1 ms 参考线
        </text>
      )}
      <text x="82" y="212">
        对数残差
      </text>
      <text x="516" y="335" textAnchor="end">
        t / ms
      </text>
      {[0, 0.5, 1].map((f) => {
        const t = first.t + (last.t - first.t) * f;
        const v = upper - f * (upper - lower);
        const e = extent * (1 - 2 * f);
        return (
          <g key={f}>
            <path
              d={`M${x(t)} 38V180 M${x(t)} 226V290 M82 ${y(v)}H516 M82 ${r(e)}H516`}
              stroke="#274059"
              fill="none"
            />
            <text x="72" y={y(v) + 5} textAnchor="end">
              {fmt(v)}
            </text>
            <text x="72" y={r(e) + 5} textAnchor="end">
              {fmt(e, 2)}
            </text>
            <text x={x(t)} y="313" textAnchor="middle">
              {fmt(t, 4)}
            </text>
          </g>
        );
      })}
      {reference && (
        <line
          x1="82"
          y1={y(first.logI)}
          x2={x(referenceEnd)}
          y2={y(first.logI - referenceEnd)}
          stroke="#e1adfb"
          strokeDasharray="7 4"
          strokeWidth="2"
        />
      )}
      <line
        x1="82"
        y1={y(first.predicted)}
        x2="516"
        y2={y(last.predicted)}
        stroke="#ffd166"
        strokeWidth="2.5"
      />
      <path d="M82 258H516" stroke="#aac8e3" strokeDasharray="5 5" />
      {points.map((p) => (
        <g key={p.t} fill="#63e6ff">
          <title>{`${fmt(p.t, 5)} ms · ln I = ${fmt(p.logI, 5)} · 残差 ${fmt(p.residual, 4)}`}</title>
          <circle cx={x(p.t)} cy={y(p.logI)} r={dot} />
          <line x1={x(p.t)} y1="258" x2={x(p.t)} y2={r(p.residual)} stroke="#63e6ff" />
          <circle cx={x(p.t)} cy={r(p.residual)} r={dot} />
        </g>
      ))}
    </svg>
  );
}

function exportDecay(fit: DecayFit, mode: string) {
  const source = mode === "custom" ? "custom" : `simulation-${mode}`;
  const csv = new Blob([decayCSV(fit, source)], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(csv);
  link.download = `ORBITAL-decay-${source}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function DecayWorkbench() {
  const [kr, setKr] = useState(400);
  const [knr, setKnr] = useState(600);
  const [eta, setEta] = useState(75);
  const [mode, setMode] = useState("single");
  const [raw, setRaw] = useState("");
  const custom = mode === "custom";
  const mixed = mode === "mixed";
  const model = channels(kr, knr, eta / 100);
  const data = custom ? raw : syntheticDecay(model.tauMs, mixed);
  const fit = fitDecay(data);
  return (
    <>
      <h4>从衰减曲线反推激发态寿命</h4>
      <p>
        先切换单、双组分，观察残差的排列。再单独提高非辐射速率，比较寿命和产率。这里模拟毫秒级发光中心，参数与上方离子的实际测量值无关。
      </p>
      <div className="study-grid">
        <div className="controls">
          <label>
            时间分辨发光数据
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="single">模拟 · 单组分</option>
              <option value="mixed">模拟 · 双组分</option>
              <option value="custom">粘贴两列数据</option>
            </select>
          </label>
          {custom ? (
            <>
              <label>
                时间 t / ms，扣背景后强度 I
                <textarea
                  rows={8}
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                  placeholder={"0, 1000\n0.5, 607\n1, 368\n1.5, 223"}
                  spellCheck={false}
                />
              </label>
              <p>每行两个数，逗号或空白分隔，无表头。时间递增，强度为正，支持 3–500 行。在浏览器内计算。</p>
            </>
          ) : (
            <>
              <label htmlFor="lum-kr">
                辐射 kᵣ <output>{kr} s⁻¹</output>
                <input
                  id="lum-kr"
                  type="range"
                  min={100}
                  max={1200}
                  step={25}
                  value={kr}
                  onChange={(e) => setKr(+e.target.value)}
                />
              </label>
              <label htmlFor="lum-knr">
                非辐射 kₙᵣ <output>{knr} s⁻¹</output>
                <input
                  id="lum-knr"
                  type="range"
                  min={0}
                  max={3000}
                  step={25}
                  value={knr}
                  onChange={(e) => setKnr(+e.target.value)}
                />
              </label>
              {mixed ? (
                <p>慢组分寿命 τ = {fmt(model.tauMs)} ms，快组分为 τ/5。初始强度占比分别为 45% 和 55%。</p>
              ) : (
                <>
                  <label htmlFor="lum-eta">
                    敏化效率 η <output>{eta}%</output>
                    <input
                      id="lum-eta"
                      type="range"
                      min={5}
                      max={100}
                      step={5}
                      value={eta}
                      onChange={(e) => setEta(+e.target.value)}
                    />
                  </label>
                  <p>
                    设定 τ = {fmt(model.tauMs)} ms
                    <br />
                    内禀产率 {(100 * model.intrinsic).toFixed(1)}%<br />
                    敏化总产率 {(100 * model.overall).toFixed(1)}%
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setKr(400);
                  setKnr(600);
                  setEta(75);
                }}
              >
                复位速率与效率
              </button>
            </>
          )}
          {"points" in fit && (
            <button type="button" onClick={() => exportDecay(fit, mode)}>
              导出数据与残差 CSV
            </button>
          )}
        </div>
        <figure>
          {"error" in fit ? (
            <p role="status">{fit.error}</p>
          ) : (
            <>
              <DecayChart fit={fit} reference={!mixed && !custom && model.tauMs !== 1} />
              <dl className="readings">
                <div>
                  <dt>单指数拟合 τ</dt>
                  <dd>{fmt(fit.tauMs, 4)} ms</dd>
                </div>
                <div>
                  <dt>τ 的近似标准误</dt>
                  <dd>{fmt(fit.standardError, 2)} ms</dd>
                </div>
                <div>
                  <dt>对数域 R²</dt>
                  <dd>{fit.rSquared.toFixed(4)}</dd>
                </div>
              </dl>
              <figcaption>
                圆点为数据，实线为拟合，下图虚线标出零残差。斜率 {fmt(fit.slope, 4)} ms⁻¹。
                {mixed
                  ? "残差两端偏正、中间偏负。即使 R² 很高，单一寿命也无法描述两个通道。"
                  : custom
                    ? "若残差持续同号或呈弧形，请排查背景、仪器响应或多组分。"
                    : "模拟固定初始信号为 10⁴，加入不超过 2% 的相对扰动。采样窗随 τ 缩放。改变 η 只影响产生激发态的比例，因此归一到相同起点后曲线重合。"}
              </figcaption>
            </>
          )}
        </figure>
      </div>
      {"points" in fit && (
        <>
          <DecayAI fit={fit} />
          <Tutor
            lesson="发光寿命"
            prompt="如何从残差判断单指数模型是否够用？"
            facts={
              (custom ? "手动数据，只提供拟合摘要。" : mixed ? "双组分模拟。" : "单组分模拟。") +
              "点数 " +
              fit.points.length +
              "，单指数拟合寿命 " +
              fmt(fit.tauMs, 4) +
              " ms，对数域 R²=" +
              fit.rSquared.toFixed(5) +
              "。高 R² 不能排除系统偏差，需看残差有无连续同号或弧形，切换模拟示例可比较。"
            }
          />
        </>
      )}
    </>
  );
}

export default function Luminescence(props: EmitterProps) {
  return (
    <div className="study">
      <h3>发光变暗，寿命一定变短吗？</h3>
      <p>
        先把一条发射线换算为能量，再区分三个问题。光子的能量有多大？激发态能存活多久？每吸收一个光子，平均能发出多少个镧系光子？
      </p>
      <PhotonScale {...props} />
      <DecayWorkbench />
      <details open>
        <summary>速率方程与量子产率的推导</summary>
        <p>
          短脉冲结束后，设发光能级上有 N₀ 个激发中心，后续没有补充。每秒以速率常数 kᵣ 辐射跃迁，或以 kₙᵣ
          经振动弛豫等通道失活。两条独立的一级通道相加。
        </p>
        <Formula tex={String.raw`\frac{dN}{dt}=-(k_r+k_{nr})N,\quad N(t)=N_0 e^{-t/\tau}`} />
        <Formula tex={String.raw`\tau=\frac{1}{k_r+k_{nr}},\qquad I(t)\propto k_r N(t)`} />
        <p>
          把每秒发出的光子数对时间积分，再除以初始激发中心数。假定每次辐射失活产生一个光子，内禀产率即辐射通道的分支比。
        </p>
        <Formula
          tex={String.raw`\Phi_{\rm int}=\frac{\int_0^\infty k_rN(t)\,dt}{N_0}=k_r\tau=\frac{\tau}{\tau_{\rm rad}}`}
        />
        <p>
          纯辐射寿命 τ<sub>rad</sub> = 1/kᵣ。若只有 η 比例的配体吸收事件成功布居该能级，敏化总产率为 ηΦ
          <sub>int</sub>。η 下降会让样品变暗，却可保持 τ 不变。单测寿命只确定两种速率之和。
        </p>
        <Formula
          tex={String.raw`k_r=\frac{\Phi_{\rm int}}{\tau},\qquad k_{nr}=\frac{1-\Phi_{\rm int}}{\tau}`}
        />
        <p className="limit">
          反求速率时需独立获得内禀产率，并将 τ
          换算为秒。直接代入配体激发下的总产率会把敏化损失误计为金属中心的非辐射损失。
        </p>
      </details>
      <details>
        <summary>从反演对称性推到选择定则与天线效应</summary>
        <p>
          在具有反演中心的近似中，初末态宇称分别记为 pᵢ、p<sub>f</sub>
          。电偶极算符随空间反演变号。对跃迁矩阵元作一次反演变换，积分值必须保持不变。
        </p>
        <Formula tex={String.raw`M_{fi}=\langle f|\hat{\boldsymbol{\mu}}|i\rangle=-p_f p_i M_{fi}`} />
        <p>
          同一 4fⁿ 构型的宇称均为 (−1)<sup>3n</sup>，故 p<sub>f</sub>pᵢ = +1，电偶极矩阵元为零。Ce³⁺ 的 5d 与
          4f 宇称相反，这条禁阻解除。纯 LS 耦合下电偶极还要求 ΔS = 0，自旋–轨道混合可放松这一限制。
        </p>
        <p>
          无反演中心的场或奇宇称振动可混入相反宇称的构型，让原先禁阻的跃迁获得强度。磁偶极算符则具有偶宇称。研究
          Eu³⁺ 时，可比较经响应校正的 ⁵D₀ → ⁷F₂ 和 ⁵D₀ → ⁷F₁
          积分强度，考察配位环境变化。仅凭这个比值不能唯一指定点群。
        </p>
        <h4>配体如何捕获光子</h4>
        <p>
          一条常见敏化路径从配体单重激发态 S₁ 开始。系间窜越到三重态 T₁
          后，能量转移到镧系激发态，再弛豫到发光能级。若每步均为独立竞争过程，可把各步成功概率相乘。
        </p>
        <Formula
          tex={String.raw`\eta\approx \Phi_{\rm ISC}\frac{k_{\rm ET}}{k_{\rm ET}+k_{\rm loss}}\,\eta_{\rm relax}`}
        />
        <p>
          ET 表示从 T₁ 向金属的能量转移，loss 汇总 T₁
          的其他损失。若存在明显的能量回传、直接单重态转移或缓慢布居，就要联立配体和金属的速率方程，发光曲线甚至可能先上升。
        </p>
      </details>
      <details>
        <summary>怎样拟合寿命并检查误差</summary>
        <p>
          先扣除独立测得的背景。以固定强度单位表示正信号 I，取 yᵢ = ln Iᵢ。单指数对应直线 y = a +
          bt。令残差平方和对 a、b 的偏导数为零，可得
        </p>
        <Formula
          tex={String.raw`b=\frac{\sum_i(t_i-\bar t)(y_i-\bar y)}{\sum_i(t_i-\bar t)^2},\quad a=\bar y-b\bar t,\quad \tau=-1/b`}
        />
        <p>
          图中残差 eᵢ = yᵢ − a − btᵢ。假设对数域误差独立、等方差，估计斜率标准误后，由 τ 对 b 的导数 1/b²
          做一阶误差传播。n 为采样点数，减 2 对应拟合的两个参数。
        </p>
        <Formula
          tex={String.raw`\mathrm{SE}(\tau)\approx\frac{1}{b^2}\sqrt{\frac{\sum_i e_i^2}{(n-2)\sum_i(t_i-\bar t)^2}}`}
        />
        <p className="limit">
          本页只演示对数域等权回归。残差存在系统偏差、斜率接近零或背景不确定时，标准误可能失真。低光子计数取对数会引入偏差，不能直接删除零计数通道。
        </p>
      </details>
      <details>
        <summary>研究设计 · TRPL、积分球与对照实验</summary>
        <ol>
          <li>
            <strong>对照样品。</strong>比较同一配合物在 H₂O 和 D₂O
            中的寿命。控制温度、浓度、酸度与配位物种，配制溶剂空白和游离配体对照。若氘代后寿命变长，优先检验高频
            O–H 振动参与非辐射失活的假说。
          </li>
          <li>
            <strong>稳态光谱。</strong>
            校准波长与探测器响应，检查稀释前后的谱形。用积分球测量空白和样品，依吸收与发射的光子数求量子产率。若数据是单位波长的辐射功率密度，先乘
            λ/(hc) 再积分。记录激发波长以分清配体和金属直接激发。
          </li>
          <li>
            <strong>时间分辨光致发光（TRPL）。</strong>
            固定同一发射窗口，以短脉冲激发。脉冲间隔应足以使上一次发光衰减至背景。毫秒发光可用门控采集，快衰减可用时间相关单光子计数，降低计数率并检查脉冲堆积。
          </li>
          <li>
            <strong>检验模型。</strong>独立测暗计数与仪器响应函数
            IRF。若仪器展宽不可忽略，将响应与候选衰减曲线卷积，加入背景 B，对原始计数进行泊松似然拟合。
          </li>
        </ol>
        <Formula
          tex={String.raw`I_{\rm obs}(t)=B+\mathrm{IRF}*\left[\sum_j A_j e^{-t/\tau_j}\Theta(t)\right]`}
        />
        <p>
          星号表示卷积，阶跃函数 Θ
          使脉冲前的发光为零。检查残差、变更拟合起点并重复独立制样。报告采集时间窗、激发和发射波长、误差与重复数。双指数拟合改善也可能源自背景偏移或能量转移，不能据此断定有两种化学物种。
        </p>
      </details>
      <div className="refs">
        <a href="https://doi.org/10.1039/D6TC00316H" target="_blank" rel="noreferrer">
          Ce³⁺ 宽带实例
        </a>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5592647/" target="_blank" rel="noreferrer">
          Eu³⁺ 跃迁与局域结构
        </a>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9589723/" target="_blank" rel="noreferrer">
          配体敏化动力学
        </a>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10265700/" target="_blank" rel="noreferrer">
          内禀与总产率
        </a>
        <a href="https://doi.org/10.1515/pac-2013-0912" target="_blank" rel="noreferrer">
          IUPAC 时间分辨方法
        </a>
        <a href="https://doi.org/10.1039/D5DT02095F" target="_blank" rel="noreferrer">
          光物理测量指南
        </a>
      </div>
    </div>
  );
}
