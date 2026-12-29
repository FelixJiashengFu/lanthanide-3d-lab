"use client";

import { useState } from "react";
import { Tutor } from "./ai/Local";
import { Formula } from "./Formula";
import {
  defaults,
  hydrolysis,
  speciate,
  sweep,
  curveCSV,
  type Conditions,
  type Point,
} from "./equilibrium-model";

function exportData(conditions: Conditions, points: Point[]) {
  const csv = new Blob([curveCSV(conditions, points)], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(csv);
  link.download = `ORBITAL-${conditions.ion}-speciation-simulation.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const species = [
  { key: "complex", title: "ML 配合物", color: "#ffd166", dash: "none" },
  { key: "aqua", title: "M³⁺ 水合离子", color: "#63e6ff", dash: "10 5" },
  { key: "hydroxo", title: "MOH²⁺ 水解", color: "#ef9bd2", dash: "2 5" },
] as const;

const inputs = [
  { key: "logBeta", title: "本征 log₁₀ β°", min: 3, max: 10, step: 0.1 },
  { key: "pKa", title: "配体 pKₐ", min: 4, max: 9, step: 0.1 },
  { key: "ratio", title: "配体 / 金属总量比", min: 0, max: 3, step: 0.1 },
  { key: "metalUM", title: "总金属浓度 (μM)", min: 10, max: 500, step: 10 },
] as const;

function percent(fraction: number) {
  if (fraction > 0 && fraction < 0.0005) return "<0.05%";
  if (fraction < 1 && fraction > 0.9995) return ">99.95%";
  return `${(100 * fraction).toFixed(1)}%`;
}

function concentration(molar: number) {
  const value = molar * 1e6;
  return (value > 0 && value < 0.01 ? value.toExponential(2) : value.toFixed(2)) + " μM";
}

function Plot({ points, current, total }: { points: Point[]; current: Point; total: number }) {
  const x = (pH: number) => 56 + 53 * (pH - 2);
  const y = (fraction: number) => Number((240 - 196 * fraction).toFixed(4));
  const cursor = x(current.pH);
  return (
    <svg
      viewBox="0 0 560 282"
      role="img"
      aria-label="模拟物种分布图。横轴为 pH，纵轴为三类物种分别占总金属的百分比，竖线标记当前 pH。"
      fontSize="16"
      fill="#bed1e3"
      style={{ width: "100%", height: "auto" }}
    >
      <text x="6" y="22">
        金属占比随 pH 的变化
      </text>
      <text x="536" y="22" textAnchor="end" fill="#edf7ff">
        pH {current.pH.toFixed(3)}
      </text>
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line x1="56" x2="533" y1={y(t / 100)} y2={y(t / 100)} stroke="#314760" />
          <text x="48" y={y(t / 100) + 5} textAnchor="end">
            {t}%
          </text>
        </g>
      ))}
      {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((t) => (
        <text key={t} x={x(t)} y="265" textAnchor="middle">
          {t}
        </text>
      ))}
      <line x1={cursor} x2={cursor} y1="36" y2="246" stroke="#edf7ff" strokeOpacity=".75" />
      {species.map(({ key, color, dash }) => (
        <g key={key}>
          <polyline
            points={points.map((v) => `${x(v.pH).toFixed(2)},${y(v[key] / total).toFixed(2)}`).join(" ")}
            stroke={color}
            strokeWidth="3.3"
            strokeDasharray={dash}
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx={cursor}
            cy={y(current[key] / total)}
            r="5"
            stroke="#08121f"
            strokeWidth="2"
            fill={color}
          />
        </g>
      ))}
    </svg>
  );
}

export default function Equilibrium() {
  const [conditions, setConditions] = useState<Conditions>(defaults);
  const [pH, setPH] = useState(6);
  const { ion, pKa, metalUM, logBeta, ratio } = conditions;
  const pKh = hydrolysis[ion];
  const peak = (pKa + pKh) / 2;
  const current = speciate(conditions, pH);
  const total = metalUM * 1e-6;
  const points = sweep(conditions);

  return (
    <div className="study">
      <h3>提高 pH，金属就能结合更多配体吗？</h3>
      <p>
        把水合镧系离子记作 M³⁺。酸性强时，H⁺ 占据配体的结合位点。pH 升高后，配位水又逐渐失去质子。拖动
        pH，观察这两种竞争如何改变 ML 的占比。
      </p>
      <div className="study-grid">
        <div className="controls">
          <label>
            一级水解参数
            <select
              value={ion}
              onChange={(event) =>
                setConditions({ ...conditions, ion: event.target.value as Conditions["ion"] })
              }
            >
              {Object.entries(hydrolysis).map(([symbol, value]) => (
                <option key={symbol} value={symbol}>
                  {symbol}³⁺ · pKₕ = {value.toFixed(2)}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="equilibrium-pH">
            溶液 pH <output htmlFor="equilibrium-pH">{pH.toFixed(3)}</output>
            <input
              id="equilibrium-pH"
              aria-label="溶液 pH"
              type="range"
              min={2}
              max={11}
              step={0.005}
              value={pH}
              onChange={(event) => setPH(+event.target.value)}
            />
          </label>
          {inputs.map(({ key, title, min, max, step }) => (
            <label key={key} htmlFor={`equilibrium-${key}`}>
              {title}{" "}
              <output htmlFor={`equilibrium-${key}`}>{conditions[key].toFixed(step < 1 ? 1 : 0)}</output>
              <input
                id={`equilibrium-${key}`}
                aria-label={title}
                type="range"
                min={min}
                max={max}
                step={step}
                value={conditions[key]}
                onChange={(event) => setConditions({ ...conditions, [key]: +event.target.value })}
              />
            </label>
          ))}
          <button type="button" onClick={() => setPH(peak)}>
            定位 β′ 峰值 · pH {peak.toFixed(3)}
          </button>
          <button
            type="button"
            onClick={() => {
              setPH(6);
              setConditions(defaults);
            }}
          >
            恢复初始条件
          </button>
          <button type="button" onClick={() => exportData(conditions, points)}>
            导出模拟曲线 CSV
          </button>
        </div>
        <figure>
          <Plot points={points} current={current} total={total} />
          <dl className="readings" aria-live="polite">
            {species.map(({ key, title, color, dash }) => (
              <div key={key}>
                <dt>
                  <svg
                    aria-hidden="true"
                    style={{ display: "inline-block", width: 28, height: 12, marginRight: 6 }}
                    viewBox="0 0 28 12"
                  >
                    <line
                      x1="2"
                      x2="26"
                      y1="6"
                      y2="6"
                      stroke={color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={dash}
                    />
                  </svg>
                  {title}
                </dt>
                <dd style={{ color }}>{percent(current[key] / total)}</dd>
              </div>
            ))}
            <div>
              <dt>条件 log₁₀ β′</dt>
              <dd>{current.logConditional.toFixed(3)}</dd>
            </div>
            <div>
              <dt>已结合 [ML]</dt>
              <dd>{concentration(current.complex)}</dd>
            </div>
            <div>
              <dt>可结合 [L]</dt>
              <dd>{concentration(current.ligand)}</dd>
            </div>
          </dl>
          <figcaption>
            {ratio === 0
              ? "尚未加入配体。此时 ML 为零，在 pH = pKₕ 时水合离子与一级水解产物各占一半。"
              : ratio < 1
                ? `配体不足。在 1∶1 模型中，即使结合力很强，也只能络合至多 ${percent(ratio)} 的金属。`
                : `在当前配比下，模型给出的 ML 最高占比为 ${percent(speciate(conditions, peak).complex / total)}。保持配比，降低总浓度，比较峰高与峰位。`}{" "}
            切换金属只改变水解参数，配体参数保持不变。
          </figcaption>
        </figure>
      </div>
      <p className="limit">
        教学模拟 · 25 °C，pH 由外界固定。仅 pKₕ 引自零离子强度外推值，配体为假想的一元酸
        HL。未计入高阶水解、多核物种、沉淀及缓冲液配位。尤其在碱性区，真实溶液可能已浑浊，曲线不能用于选定制备条件。
      </p>
      <Tutor
        lesson="溶液平衡"
        prompt="为什么提高 pH 不一定能提高络合比例？"
        facts={
          ion +
          "³⁺，pH=" +
          pH.toFixed(3) +
          "，配体 pKₐ=" +
          pKa +
          "，pKₕ=" +
          pKh +
          "，log β=" +
          logBeta +
          "，配体与金属总量比 " +
          ratio +
          "，ML 占金属的 " +
          ((current.complex / total) * 100).toFixed(2) +
          "%。低 pH 有配体质子化，高 pH 有金属水解。改变 pH 对照物种分布。假想体系忽略沉淀。"
        }
      />
      <details open>
        <summary>从两个副反应推到络合峰位</summary>
        <p>
          取标准浓度 c° = 1 mol L⁻¹，在理想稀溶液近似下用 [i]/c° 表示活度。用小写 m、l、x 分别表示 M³⁺、L 和
          ML 的这种无量纲浓度，暂略去配体及络合物的电荷。唯一结合反应是 M + L ⇌ ML，故 β° = x/(ml)。
        </p>
        <Formula
          tex={String.raw`\mathrm{HL}\rightleftharpoons\mathrm H^++\mathrm L,\qquad u=\frac{[\mathrm{HL}]}{[\mathrm L]}=10^{\mathrm pK_a-\mathrm{pH}}`}
        />
        <Formula
          tex={String.raw`\mathrm M^{3+}+\mathrm H_2\mathrm O\rightleftharpoons\mathrm{MOH}^{2+}+\mathrm H^+,\qquad v=\frac{[\mathrm{MOH}^{2+}]}{[\mathrm M^{3+}]}=10^{\mathrm{pH}-\mathrm pK_h}`}
        />
        <p>
          总浓度 Mₜ、Lₜ 也除以 c°。扣掉已结合的 x，剩余金属中可参与络合的比例为
          1/(1+v)，剩余配体中可用的比例为 1/(1+u)。代入 β° 即可消去 m 和 l。
        </p>
        <Formula tex={String.raw`M_T-x=m(1+v),\quad L_T-x=l(1+u)`} />
        <Formula tex={String.raw`\beta'=\frac{x}{(M_T-x)(L_T-x)}=\frac{\beta^\circ}{(1+u)(1+v)}`} />
        <p>
          改变 pH 时，uv 恒定。分母 1 + u + v + uv 在 u = v 时最小，因为 u + v ≥
          2√(uv)。两种总浓度固定且都大于零时，左式随 x 单调增加，所以 β′ 和 ML
          占比同时达到峰值。配体为零时，β′ 仍可由右式求得，x 恒为零。
        </p>
        <Formula
          tex={String.raw`\mathrm{pH}_{\max}=\frac{\mathrm pK_a+\mathrm pK_h}{2}=\frac{${pKa.toFixed(1)}+${pKh.toFixed(2)}}{2}=${peak.toFixed(3)}`}
        />
      </details>
      <details>
        <summary>求解物种浓度，检查质量守恒</summary>
        <p>
          将条件常数式展开，用 d = 1/β′。二次方程的物理解应落在 0
          到两种总浓度中较小者之间。将较小根的分子有理化，避免弱结合时两个相近的大数相减。
        </p>
        <Formula tex={String.raw`x^2-(M_T+L_T+d)x+M_T L_T=0`} />
        <Formula tex={String.raw`x=\frac{2M_TL_T}{M_T+L_T+d+\sqrt{(M_T-L_T)^2+2d(M_T+L_T)+d^2}}`} />
        <p>
          当前 [M³⁺] = {concentration(current.aqua)}，[MOH²⁺] = {concentration(current.hydroxo)}，[ML] ={" "}
          {concentration(current.complex)}，相加回到 {metalUM} μM。配体一侧，[HL] ={" "}
          {concentration(current.protonated)}，加上 [L] 和 [ML] 回到 {(metalUM * ratio).toFixed(1)}{" "}
          μM。显示值经过舍入。导出的 CSV 按 0.05 个 pH 单位取样，所有浓度均为 mol L⁻¹。
        </p>
      </details>
      <details>
        <summary>怎样用滴定曲线检验这个模型？</summary>
        <ol>
          <li>
            <b>分别确定副反应。</b>
            恒温并固定背景电解质与离子强度。用相同介质校准玻璃电极，做酸碱空白。单独滴定 HL 得到
            pKₐ，金属空白约束水解。避免吸收 CO₂ 引入碳酸盐。实测介质中的浓度常数需要重新确定。
          </li>
          <li>
            <b>对比不同配比。</b>
            记录多个金属与配体配比下每次加入的体积、平衡电位和等待时间。检查正反向滴定是否重合，出现浑浊时先检查沉淀。可同步采集吸收光谱，寻找独立的物种证据。
          </li>
          <li>
            <b>全局拟合。</b>对每个体积 Vᵢ 校正稀释，补齐质子平衡或电荷守恒，数值求出
            pH，再由电极校准曲线预测电位 E。以实测电位的不确定度 σᵢ 加权，拟合共享的参数 θ。图中 pH
            是给定量，不能直接代替这个滴定模型。
          </li>
        </ol>
        <Formula
          tex={String.raw`\hat\theta=\arg\min_\theta\sum_i\left[\frac{E_i^{\rm obs}-E^{\rm calc}(V_i;\theta)}{\sigma_i}\right]^2`}
        />
        <p>
          将标准化残差对体积作图。连续同号可能来自电极漂移、尚未平衡或遗漏 ML₂
          等物种。保留一组配比检验预测，按独立滴定批次重采样估计置信区间。若曲线几乎全程饱和，可引入常数已知的竞争配体，重新设计测量区间。
        </p>
      </details>
      <details>
        <summary>平衡组成相同，交换速度能差多少？</summary>
        <p>
          标准反应自由能由无量纲本征常数决定。在 298.15 K，当前 log₁₀ β° = {logBeta.toFixed(1)} 对应 ΔᵣG° ={" "}
          {((-8.314462618 * 298.15 * Math.LN10 * logBeta) / 1000).toFixed(2)} kJ mol⁻¹。解离速度还取决于从 ML
          到过渡态的活化自由能。
        </p>
        <Formula
          tex={String.raw`\Delta_rG^\circ=-RT\ln\beta^\circ,\qquad k_{\rm off}\approx\frac{k_BT}{h}e^{-\Delta G^\ddagger_{\rm off}/RT}`}
        />
        <p>
          对理想单步可逆结合，β° = c°k<sub>on</sub>/k<sub>off</sub>
          。若两个速率常数都减小千倍，平衡曲线保持不变。当游离金属被迅速捕获、再结合可忽略且捕获剂不直接进攻
          ML 时，解离半衰期 ln 2/k<sub>off</sub> 却增大千倍。
        </p>
        <p>
          用竞争配体捕获释放的金属，跟踪吸收或发光随时间的变化。改变捕获剂浓度与酸度，检查观测速率是否出现平台或酸催化项。内配位水交换和整条螯合配体脱离对应不同过程，需分别测量。
        </p>
      </details>
      <div className="refs">
        <a href="https://doi.org/10.1016/S0277-5387(99)00332-0" target="_blank" rel="noreferrer">
          Klungness &amp; Byrne · 一级水解常数
        </a>
        <a href="https://goldbook.iupac.org/terms/view/F02485" target="_blank" rel="noreferrer">
          IUPAC · 形成常数
        </a>
        <a href="https://doi.org/10.1351/pac198254122675" target="_blank" rel="noreferrer">
          IUPAC · 稳定常数测定指南
        </a>
        <a href="https://doi.org/10.1002/jmri.21966" target="_blank" rel="noreferrer">
          Sherry 等 · 螯合与动力学
        </a>
      </div>
    </div>
  );
}
