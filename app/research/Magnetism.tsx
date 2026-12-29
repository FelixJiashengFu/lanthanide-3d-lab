"use client";

import { useState } from "react";
import { Tutor } from "./ai/Local";
import { Formula } from "./Formula";
import { axialField, groundTerm, ions, spinOrbit } from "./spinModel";

type Props = { index: number; onSelect: (i: number) => void };
type Rows = ReturnType<typeof spinOrbit>;

const quantum = (v: number) => (Number.isInteger(v) ? String(v) : v * 2 + "/2");
const percent = (p: number) => (p < 0.0001 ? "<0.01%" : (p * 100).toFixed(2) + "%");

function LevelChart({ rows, axis }: { rows: Rows; axis: string }) {
  const top = Math.max(...rows.map((r) => r.delta));
  const peak = Math.max(...rows.map((r) => r.population));
  const ceiling = Math.ceil(peak * 10) / 10;
  const dx = 440 / rows.length;
  const half = Math.min(dx * 0.4, 31);
  const step = rows.length > 11 ? 2 : 1;
  return (
    <svg
      viewBox="0 0 508 324"
      role="img"
      aria-label={axis + " 各能级相对最低能的能差与热布居。下方可展开数值表。"}
      fontSize="14"
      fill="#b5cbdd"
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      <text x="8" y="18" fill="#ffd166">
        相对能量 ΔE / k
        <tspan baselineShift="sub" fontSize="11">
          B
        </tspan>
        （K）
      </text>
      <text x="492" y="18" textAnchor="end">
        跨度 {Number(top.toFixed(2))} K
      </text>
      {(top === 0 ? [0] : [0, 0.5, 1]).map((f) => (
        <g key={f} transform={`translate(0 ${148 - f * 106})`}>
          <line x1="52" x2="492" stroke="#29435d" strokeDasharray="3 5" />
          <text x="46" textAnchor="end" y="5" fontSize="13">
            {Number((top * f).toFixed(2))}
          </text>
        </g>
      ))}
      {top === 0 && (
        <text x="272" y="86" textAnchor="middle">
          {rows.length === 1 ? "只有一个态" : "所有子态等能"}
        </text>
      )}
      <text x="17" y="177" fill="#edf7ff">
        {axis}
      </text>
      <text x="8" y="211" fill="#63e6ff">
        热平衡布居
      </text>
      <text x="492" y="211" textAnchor="end">
        最高 {percent(peak)}
      </text>
      {[0, 0.5, 1].map((f) => (
        <g key={f} transform={`translate(0 ${308 - f * 76})`}>
          <line x1="52" x2="492" stroke="#29435d" strokeDasharray="3 5" />
          <text x="46" textAnchor="end" y="5" fontSize="13">
            {Math.round(100 * f * ceiling)}%
          </text>
        </g>
      ))}
      {rows.map(({ q, delta, population }, i) => {
        const y = 148 - (delta / (top || 1)) * 106;
        const h = Number(((population / ceiling) * 76).toFixed(4));
        return (
          <g key={q} transform={`translate(${52 + (i + 0.5) * dx} 0)`}>
            <title>{`${axis} = ${quantum(q)} · ${delta.toFixed(3)} K · ${percent(population)}`}</title>
            <line y1={y} y2="148" stroke="#ffd166" strokeOpacity=".35" strokeDasharray="4 4" />
            <line x1={-half} x2={half} y1={y} y2={y} stroke="#ffd166" strokeWidth="4" />
            {(i % step === 0 || i === rows.length - 1) && (
              <text textAnchor="middle" y="177" fill="#edf7ff">
                {q}
              </text>
            )}
            <rect x={-half} width={2 * half} y={308 - h} height={h} fill="#63e6ff" opacity=".84" />
          </g>
        );
      })}
    </svg>
  );
}

export default function Magnetism({ index, onSelect }: Props) {
  const [view, setView] = useState("field");
  const [b20, setB20] = useState(-0.15);
  const [field, setField] = useState(2);
  const [temperature, setTemperature] = useState(8);
  const [lambda, setLambda] = useState(500);
  const term = groundTerm(index);
  const { symbol, L, S, J, g, mu, letter, sublevels } = term;
  const hasMultiplets = L > 0 && S > 0;
  const soc = hasMultiplets && (view === "soc" || J === 0);
  const multiplets = spinOrbit(term, lambda, temperature);
  const axial = axialField(term, b20, field, temperature);
  const rows = soc ? multiplets : axial.rows;
  const axis = soc ? "J" : "mⱼ";
  const termLabel = (
    <>
      <sup>{2 * S + 1}</sup>
      {letter}
      <sub>{quantum(J)}</sub>
    </>
  );
  const ground = rows.filter((r) => r.delta === 0).map((r) => quantum(r.q));
  const groundLabel = ground.length === rows.length && ground.length > 1 ? "全部等能" : ground.join("，");

  function preset(n: number) {
    onSelect(n);
    setView(n === 6 ? "soc" : "field");
    setB20(-0.15);
    setField(n === 7 ? 2 : 0);
    setTemperature(n === 6 ? 298 : 8);
    setLambda(n === 6 ? 550 : 500);
  }

  function exportLevels() {
    const csv = [
      "model,ion,groundJ,temperature_K,lambda_over_kB_K,B20_over_kB_K,field_T,J,mJ,degeneracy,deltaE_over_kB_K,population",
      ...rows.map(({ q, delta, population }) =>
        [
          soc ? "simulated_LS" : "simulated_axial",
          symbol + "3+",
          J,
          temperature,
          soc ? (index > 7 ? -lambda : lambda) : "",
          soc ? "" : L === 0 ? 0 : b20,
          soc ? "" : field,
          soc ? q : J,
          soc ? "" : q,
          soc ? 2 * q + 1 : 1,
          Number(delta.toFixed(8)),
          population,
        ].join(","),
      ),
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "ORBITAL-" + symbol + "-levels-simulation.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <div className="study">
      <h3>有未成对电子，基态就一定有磁矩吗？</h3>
      <p>
        先看 Gd³⁺ 在磁场中如何偏向低能态，再对照 Eu³⁺ 的六个未成对电子与 J = 0
        基态。选择的离子与镧系收缩图同步。
      </p>
      <div className="study-grid">
        <div className="controls">
          <label>
            三价离子
            <select value={index} onChange={(e) => onSelect(Number(e.target.value))}>
              {ions.map((ion, n) => (
                <option key={ion} value={n}>
                  {ion}³⁺ · 4f^{n}
                </option>
              ))}
            </select>
          </label>
          <label>
            能级尺度
            <select
              value={soc ? "soc" : "field"}
              onChange={(e) => setView(e.target.value)}
              disabled={!hasMultiplets || J === 0}
            >
              <option value="field">基态 J 内 · 晶场与磁场</option>
              <option value="soc">同一 LS 项内 · 自旋–轨道</option>
            </select>
          </label>
          {soc ? (
            <label htmlFor="mag-lambda">
              <span>
                有效 λ / k<sub>B</sub>
              </span>
              <output>
                {index > 7 ? "−" : "+"}
                {lambda} K
              </output>
              <input
                id="mag-lambda"
                type="range"
                min={100}
                max={1000}
                step={10}
                value={lambda}
                onChange={(e) => setLambda(+e.target.value)}
              />
            </label>
          ) : (
            <>
              <label htmlFor="mag-b20">
                <span>
                  轴向晶场 B₂⁰ / k<sub>B</sub>
                </span>
                <output>{(L === 0 ? 0 : b20).toFixed(2)} K</output>
                <input
                  id="mag-b20"
                  type="range"
                  min={-0.5}
                  max={0.5}
                  step={0.01}
                  disabled={L === 0}
                  value={L === 0 ? 0 : b20}
                  onChange={(e) => setB20(+e.target.value)}
                />
              </label>
              <label htmlFor="mag-field">
                <span>轴向磁场 B</span>
                <output>{field.toFixed(1)} T</output>
                <input
                  id="mag-field"
                  type="range"
                  min={-7}
                  max={7}
                  step={0.1}
                  disabled={J === 0}
                  value={field}
                  onChange={(e) => setField(+e.target.value)}
                />
              </label>
            </>
          )}
          <label htmlFor="mag-temp">
            <span>温度 T</span>
            <output>{temperature} K</output>
            <input
              id="mag-temp"
              type="range"
              min={1}
              max={300}
              disabled={J === 0 && !soc}
              value={temperature}
              onChange={(e) => setTemperature(+e.target.value)}
            />
          </label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => preset(7)}>Gd 加场</button>
            <button onClick={() => preset(9)}>Dy 零场</button>
            <button onClick={() => preset(6)}>Eu 室温</button>
          </div>
          <button onClick={exportLevels}>导出模拟能级 CSV</button>
        </div>
        <figure>
          <LevelChart rows={rows} axis={axis} />
          <figcaption>
            {symbol}³⁺ · {termLabel}　
            {groundLabel === "全部等能" ? "全部等能" : `最低能态的 ${axis} = ${groundLabel}`}。
            {soc
              ? "每条线合并了 2J + 1 个子态，蓝柱给出整组布居。改变温度时，能级不动，布居会变。"
              : J === 0
                ? "空壳或满壳在本模型中只有一个态，换用开壳层离子可观察分裂。"
                : L === 0
                  ? "Gd³⁺ 的 L = 0，本页忽略高阶混合造成的小分裂。反转磁场可让两侧的布居互换。"
                  : "每条线代表一个磁子态。将磁场调至零，比较正、负晶场系数各自偏好的 |mⱼ|。"}
          </figcaption>
          <dl className="readings">
            <div>
              <dt>基态 L，S，J</dt>
              <dd>
                {L}，{quantum(S)}，{quantum(J)}
              </dd>
            </div>
            <div>
              <dt>
                Landé 因子 g<sub>J</sub>
              </dt>
              <dd>{g === null ? "未定义" : g.toFixed(3)}</dd>
            </div>
            <div>
              <dt>
                自由离子基态 μ<sub>eff</sub>
              </dt>
              <dd>
                {mu.toFixed(2)} μ<sub>B</sub>
              </dd>
            </div>
            {soc ? (
              <div>
                <dt>基态 J 的总布居</dt>
                <dd>{percent(rows.find((r) => r.q === J)!.population)}</dd>
              </div>
            ) : (
              <div>
                <dt>
                  单离子平均 μ<sub>z</sub>
                </dt>
                <dd>
                  {axial.moment.toFixed(3)} μ<sub>B</sub>
                </dd>
              </div>
            )}
          </dl>
        </figure>
      </div>
      <p className="limit">
        两个尺度分别计算。除 Eu 室温预设采用文献拟合值外，λ 和 B₂⁰ 均为教学参数。
        {index === 6
          ? "Eu³⁺ 的 ⁷F₀ 没有可分裂的 mⱼ 子级，因此展示整组 ⁷Fⱼ。即使温度很低，磁场混入激发态也能产生 Van Vleck 顺磁性。"
          : index === 5
            ? "Sm³⁺ 的低激发态会影响磁性，单取基态 J 通常低估室温实测的有效磁矩。"
            : soc
              ? "此时忽略晶场和磁场，只计算同一 LS 项。高温下其他项也可能有贡献。"
              : "单 J 描述要求热能、晶场和 Zeeman 能量均远小于相邻 J 多重态间隔。"}
      </p>
      <Tutor
        lesson="离子磁性"
        prompt="如何由当前排布求出自旋多重度？"
        facts={
          symbol +
          "³⁺，4f 电子数 " +
          index +
          "。未成对电子数 " +
          term.unpaired +
          "，S=" +
          S +
          "，L=" +
          L +
          "，J=" +
          J +
          "。基态项内自旋多重度固定为 2S+1=" +
          (2 * S + 1) +
          "。调磁场或温度只改变能级分裂或布居，不能改变该项的多重度。当前 " +
          temperature +
          " K。" +
          (soc ? "只演示自旋–轨道分裂。" : "当前磁场 " + field + " T。")
        }
      />
      <details open>
        <summary>从 4f 排布推出 {symbol}³⁺ 的基态项与磁矩</summary>
        <h4>1　按 Hund 规则寻找最大投影</h4>
        <p>
          4f 的轨道角动量量子数 ℓ = 3。先让电子以平行自旋占据不同轨道，再按泡利原理配对，得到最大 M
          <sub>S</sub>。在这个自旋下优先占据较大的 m<sub>ℓ</sub>，使 M<sub>L</sub> 也达到最大。
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, textAlign: "center" }}>
          {sublevels.map(({ m, count }) => (
            <div key={m} style={{ border: "1px solid var(--line)", padding: "6px 0" }}>
              <small>
                {m > 0 ? "+" : ""}
                {m}
              </small>
              <div style={{ color: "var(--gold)", fontSize: 17 }}>{["·", "↑", "↑↓"][count]}</div>
            </div>
          ))}
        </div>
        <p>
          上排是 m<sub>ℓ</sub>，每个箭头代表一个电子。{term.unpaired} 个单占轨道给出 S = {quantum(S)}
          。所有已占电子的 m<sub>ℓ</sub> 之和为 {L}，故 L = {L}，对应字母 {letter}。这个排布用于确定 L 和
          S，耦合后的本征态一般是多个排布的叠加。
        </p>
        <h4>2　耦合角动量，选出最低 J</h4>
        <Formula tex={String.raw`\mathbf J=\mathbf L+\mathbf S,\quad J=|L-S|,\ldots,L+S`} />
        <p>
          {L === 0
            ? "L = 0 时只剩 J = S"
            : index < 7
              ? "少于半满，基态取最小 J = |L − S|"
              : "多于半满，基态取最大 J = L + S"}{" "}
          = {quantum(J)}。将自旋多重度 2S + 1、轨道字母和 J 依次写成 {termLabel}。
        </p>
        <h4>3　将磁矩投影到总角动量</h4>
        <p>
          取 ℏ 为角动量单位，电子自旋 g 因子近似为 2。由 2 S·J = J² + S² − L²，把 −μ<sub>B</sub>(L + 2S) 沿 J
          投影，得到 LS 耦合近似下的 Landé 因子。
        </p>
        <Formula tex={String.raw`g_J=1+\frac{J(J+1)+S(S+1)-L(L+1)}{2J(J+1)}\quad (J>0)`} />
        <Formula tex={String.raw`\mu_{\rm eff}=g_J\sqrt{J(J+1)}\,\mu_B,\quad \mu_{\rm sat}=g_J J\mu_B`} />
        <p>
          {g === null ? (
            "J = 0 时分母为零，不能代入 g 公式。单一基态内一阶磁矩为零，表中的零只代表这一贡献。"
          ) : (
            <>
              对 {symbol}³⁺，自由离子有效磁矩为 {mu.toFixed(2)} μ<sub>B</sub>，沿场完全极化的饱和磁矩为{" "}
              {(g * J).toFixed(2)} μ<sub>B</sub>。即使前者很大，零场下相反投影的贡献仍可抵消，使平均磁矩为零。
            </>
          )}
        </p>
      </details>
      <details>
        <summary>自旋–轨道、晶场与 Zeeman 分裂怎样区分？</summary>
        <h4>同一个 LS 项，不同 J</h4>
        <p>将自旋–轨道相互作用写成有效的 λ L·S。把 J² = (L + S)² 展开，立即得到能量及相邻间隔。</p>
        <Formula tex={String.raw`E_J=\frac{\lambda}{2}[J(J+1)-L(L+1)-S(S+1)]`} />
        <Formula tex={String.raw`E_J-E_{J-1}=\lambda J`} />
        <p>
          少于半满时取有效 λ &gt; 0，多于半满时取 λ &lt; 0。这里的 λ 属于所选多电子项，不能直接当作单电子 4f
          自旋–轨道常数。Eu³⁺ 的 ⁷F₁ 与 ⁷F₀ 能差恰为 λ，可与发射到这两组终态的谱线重心差比较。
        </p>
        <h4>
          同一个 J，不同 m<sub>J</sub>
        </h4>
        <p>
          把局部对称轴选为 z 轴，仅保留二阶 Stevens 项 B₂⁰O₂⁰，并将外磁场沿 z 轴施加。两项都在 J<sub>z</sub>{" "}
          本征基中对角化。电子磁矩带负号，故 −μ·B 给出正号的 Zeeman 项。
        </p>
        <Formula tex={String.raw`E_m=B_2^0[3m^2-J(J+1)]+g_J\mu_B Bm,\quad m=-J,\ldots,J`} />
        <p>
          上式中 μ<sub>B</sub>/k<sub>B</sub> ≈ 0.671714 K/T。B₂⁰ 为负时大 |m| 能量低，为正时小 |m|
          能量低。零场时 ±m 等能。对半整数 J，时间反演对称保护 Kramers 双重简并。整数 J 的 ±m
          配对可被非轴对称晶场解除。
        </p>
        <p className="limit">
          一般低对称体系还需其他秩 2、4、6 的允许分量。非对角项会混合不同
          m，通过数值对角化求能级和态矢，不能继续把单个 m 当成精确标签。
        </p>
      </details>
      <details>
        <summary>从配分函数到磁化率 · 查看当前能级数据</summary>
        <p>
          图中能量先减去最低值，再除以 k<sub>B</sub> 换成 K。减去共同常数不改变概率比。各 J 组的简并权重 d =
          2J + 1，逐个列出的 m 子态各取 d = 1，避免重复计数。
        </p>
        <Formula
          tex={String.raw`\epsilon_i=(E_i-E_{\min})/k_B,\quad p_i=\frac{d_i e^{-\epsilon_i/T}}{\sum_j d_j e^{-\epsilon_j/T}}`}
        />
        <table style={{ width: "100%", fontVariantNumeric: "tabular-nums", textAlign: "right" }}>
          <caption>
            {symbol}³⁺ · {temperature} K · 模拟数据
          </caption>
          <thead>
            <tr>
              <th>{axis}</th>
              <th>d</th>
              <th>
                ΔE / k<sub>B</sub> (K)
              </th>
              <th>布居</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.q}>
                <td>{quantum(r.q)}</td>
                <td>{soc ? 2 * r.q + 1 : 1}</td>
                <td>{r.delta.toFixed(3)}</td>
                <td>{percent(r.population)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h4>轴向单 J 极限</h4>
        <p>
          平均磁矩由概率加权。对 B 求导时，用 dE<sub>m</sub>/dB = g<sub>J</sub>μ<sub>B</sub>
          m，分子与配分函数的导数合并成 m 的方差。忽略内部场修正并取 B ≈ μ₀H，得到每摩尔离子的 SI 微分磁化率。
        </p>
        <Formula tex={String.raw`\langle\mu_z\rangle=-g_J\mu_B\sum_m m p_m`} />
        <Formula
          tex={String.raw`\chi_{\parallel,\mathrm{mol}} T = \frac{\mu_0N_A(g_J\mu_B)^2}{k_B}(\langle m^2\rangle-\langle m\rangle^2)`}
        />
        <p>
          {soc || J === 0 ? (
            "选择 Gd 加场可查看单 J 数值。"
          ) : (
            <>
              当前 χ<sub>∥,mol</sub>T = {Number(axial.chiT.toPrecision(5))} × 10⁻⁶ m³ K mol⁻¹。
            </>
          )}{" "}
          无晶场且零场时，各 m 等概率，方差为 J(J + 1)/3，恢复 Curie 定律。强场趋向饱和，局部斜率与 M/H
          可明显不同。
        </p>
      </details>
      <details>
        <summary>怎样用 SQUID、光谱和多参考计算交叉验证？</summary>
        <h4>先复算一组 Eu³⁺ 文献数据</h4>
        <p>
          一项
          <a
            href="https://doi.org/10.1039/D5TC02436F"
            target="_blank"
            rel="noreferrer"
            style={{ color: "var(--cyan)" }}
          >
            配位聚合物研究
          </a>
          对化合物 1 分别用发射光谱和磁化率求自旋–轨道参数。谱线重心给出 379 ± 2 cm⁻¹，磁学拟合给出 382 ± 2
          cm⁻¹，后者折算为 λ/k<sub>B</sub> ≈ 550 K。两者的差值可与各自的不确定度比较。
        </p>
        <p>
          选择“Eu 室温”，先算 ⁷F₁ 与 ⁷F₀ 的布居比 3 exp(−550/298) ≈ 0.474，再把 7 个 J
          多重态全部归一化。页上得到的 ⁷F₁ 布居约 31.72%，这是简化模型的预测。原研究采用包含态混合贡献的 Van
          Vleck 模型拟合磁化率。
        </p>
        <h4>从样品到可比较的曲线</h4>
        <ol>
          <li>
            用粉末衍射检查物相，以元素分析或热重约束溶剂含量。记录样品质量和每个化学式中的磁性离子数，按磁性离子的摩尔数归一化。
          </li>
          <li>
            用超导量子干涉仪（SQUID）测若干低场的升降温曲线及多温度
            M(H)。同条件测空样品架，扣除支架和基体抗磁背景，检查重复装样、中心定位、铁磁杂质和低场线性。
          </li>
          <li>
            单晶沿主轴测量可直接检验各向异性。随机粉末在线性极限取磁化率张量迹的三分之一，有限场需对各取向磁化做平均。不要将本页的轴向值与粉末数据直接拟合。
          </li>
          <li>
            联合拟合 χT 与 M(H)，用实验标准不确定度 σ
            加权，报告残差、参数相关性和置信区间。留下一个温度的曲线检验预测。低温偏差还可能来自交换作用或慢弛豫。
          </li>
        </ol>
        <Formula tex={String.raw`\chi^2_{\rm fit}=\sum_i[(y_i^{\rm obs}-y_i^{\rm calc})/\sigma_i]^2`} />
        <h4>以 Dy³⁺ 晶体为例</h4>
        <p>
          从衍射坐标检查无序、质子化和局部轴向。用标量相对论哈密顿量与配套基组，对七个 4f
          轨道的九个电子做态平均 CASSCF(9,7)。在 RASSI 中混合多个自旋多重度的态并加入自旋–轨道耦合，再用
          SINGLE_ANISO 提取双重态能量、有效 g 张量、磁化率和磁化曲线。
        </p>
        <p>
          逐步增加参与混合的根数，检验基组、环境电荷和结构不确定度。Dy³⁺ 基态 J = 15/2 对应 8 对 Kramers
          态，可用低温光谱或非弹性中子散射约束间隔。若磁化曲线吻合而能隙偏差很大，应重新检查晶场参数、活性空间和模型唯一性。
        </p>
      </details>
      <div className="refs">
        <a href="https://physics.nist.gov/Pubs/AtSpec/node12.html" target="_blank" rel="noreferrer">
          NIST · Landé 与 Zeeman
        </a>
        <a href="https://physics.nist.gov/cgi-bin/cuu/Value?mubskk" target="_blank" rel="noreferrer">
          CODATA · 玻尔磁子换算
        </a>
        <a
          href="https://docs.mantidproject.org/v7.0.0/concepts/CrystalField.html"
          target="_blank"
          rel="noreferrer"
        >
          Mantid · 晶场与磁化率
        </a>
        <a href="https://doi.org/10.1021/acs.inorgchem.3c01227" target="_blank" rel="noreferrer">
          Gd³⁺ 的零场分裂
        </a>
        <a href="https://doi.org/10.1039/D5TC02436F" target="_blank" rel="noreferrer">
          Eu³⁺、Sm³⁺ 磁性实测
        </a>
        <a href="https://doi.org/10.1088/0957-0233/21/3/035701" target="_blank" rel="noreferrer">
          SQUID · 背景校正
        </a>
        <a href="https://doi.org/10.1039/D5CS00493D" target="_blank" rel="noreferrer">
          镧系分子磁体计算指南
        </a>
        <a
          href="https://molcas.gitlab.io/OpenMolcas/sphinx/tutorials/tut_single_aniso.html"
          target="_blank"
          rel="noreferrer"
        >
          OpenMolcas · SINGLE_ANISO
        </a>
      </div>
    </div>
  );
}
