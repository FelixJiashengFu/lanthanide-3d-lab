"use client";

import { lazy, Suspense, useState } from "react";
import Elements from "./research/Elements";
import Quiz from "./research/Quiz";
import { Related } from "./research/Related";
import { Introduction, ResearchLab } from "./research/ResearchLab";
import type { Geometry } from "./research/geometry";
import { groundTerm } from "./research/spinModel";
import Contraction from "./research/Contraction";
import TheoryStudio from "./research/TheoryStudio";
import MathChapters from "./research/MathChapters";
import { related } from "./research/knowledge/names";

// The knowledge base is larger than the rest of the page, so it loads as a separate chunk.
const Atlas = lazy(() => import("./research/knowledge/Atlas"));

const BLOCKS = [
  {
    id: "s",
    title: "s 区",
    range: "第 1–2 族",
    orbital: "ns",
    color: "#5eead4",
    desc: "碱金属、碱土金属；价电子进入 s 轨道。",
  },
  {
    id: "p",
    title: "p 区",
    range: "第 13–18 族",
    orbital: "np",
    color: "#a78bfa",
    desc: "主族元素；包含非金属、卤素与稀有气体。",
  },
  {
    id: "d",
    title: "d 区",
    range: "第 3–12 族",
    orbital: "(n−1)d",
    color: "#78a9ff",
    desc: "过渡金属；d 轨道常直接参与定向成键。",
  },
  {
    id: "f",
    title: "f 区",
    range: "镧系 + 锕系",
    orbital: "(n−2)f",
    color: "#ffd166",
    desc: "内过渡元素；分为 4f 镧系与 5f 锕系。",
  },
];

const LANTHANIDES = [
  ["La", 57, 0, 1.032],
  ["Ce", 58, 1, 1.01],
  ["Pr", 59, 2, 0.99],
  ["Nd", 60, 3, 0.983],
  ["Pm", 61, 4, 0.97],
  ["Sm", 62, 5, 0.958],
  ["Eu", 63, 6, 0.947],
  ["Gd", 64, 7, 0.938],
  ["Tb", 65, 8, 0.923],
  ["Dy", 66, 9, 0.912],
  ["Ho", 67, 10, 0.901],
  ["Er", 68, 11, 0.89],
  ["Tm", 69, 12, 0.88],
  ["Yb", 70, 13, 0.868],
  ["Lu", 71, 14, 0.861],
] as const;
const EMISSIONS = [
  {
    ion: "Ce³⁺",
    nm: "基质依赖，常见约 300–500 nm",
    name: "紫外–可见宽带",
    color: "#6aa9ff",
    why: "允许的 5d→4f 跃迁：5d 能级受晶体场影响明显，因此颜色随基质变化，常用于闪烁体与 LED。",
  },
  {
    ion: "Eu³⁺",
    nm: "≈ 612 nm",
    name: "红光",
    color: "#ff5b68",
    why: "⁵D₀→⁷F₂ 跃迁；谱线尖锐，是经典红色发光中心。",
  },
  {
    ion: "Tb³⁺",
    nm: "≈ 545 nm",
    name: "绿光",
    color: "#72f1b8",
    why: "⁵D₄→⁷F₅ 跃迁；产生明亮、纯净的绿色发光。",
  },
  {
    ion: "Er³⁺",
    nm: "≈ 1530 nm",
    name: "近红外",
    color: "#d28bff",
    why: "⁴I₁₃/₂→⁴I₁₅/₂；位于光纤低损耗窗口，用于通信放大器。",
  },
  {
    ion: "Yb³⁺",
    nm: "≈ 980 nm",
    name: "近红外",
    color: "#ff9f68",
    why: "²F₅/₂→²F₇/₂；能级结构简单，常用于激光与上转换敏化。",
  },
];

type LinkedSelection = { index: number; onSelect: (value: number) => void };
function LanthanideExplorer({ index: selected, onSelect: setSelected }: LinkedSelection) {
  const e = LANTHANIDES[selected],
    term = groundTerm(e[2]);
  const j = Number.isInteger(term.J) ? term.J : term.J * 2 + "/2";
  const y = (r: number) => 32 + ((1.04 - r) / 0.19) * 185;
  return (
    <div className="trend-shell">
      <div className="trend-chart">
        <div className="chart-title">
          <span>Shannon effective ionic radius · CN = 6</span>
          <b>La³⁺ → Lu³⁺</b>
        </div>
        <svg viewBox="0 0 900 270" aria-label="镧系三价离子有效离子半径下降趋势图">
          <line x1="55" y1="218" x2="865" y2="218" stroke="#33506d" />
          <line x1="55" y1="25" x2="55" y2="218" stroke="#33506d" />
          {[1.04, 0.98, 0.92, 0.86].map((v) => (
            <g key={v}>
              <line x1="50" y1={y(v)} x2="865" y2={y(v)} stroke="#294057" strokeDasharray="3 7" />
              <text x="43" y={y(v) + 4} textAnchor="end" fill="#7290aa" fontSize="11">
                {v.toFixed(2)} Å
              </text>
            </g>
          ))}
          <polyline
            points={LANTHANIDES.map((d, i) => `${70 + i * 55},${y(d[3])}`).join(" ")}
            fill="none"
            stroke="#ffd166"
            strokeWidth="3"
          />
          {LANTHANIDES.map((d, i) => (
            <g
              key={d[0]}
              className="chart-point"
              aria-label={d[0] + " 三价，半径 " + d[3] + " 埃"}
              aria-pressed={selected === i}
              role="button"
              tabIndex={0}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  setSelected(i);
                }
              }}
              onClick={() => setSelected(i)}
            >
              <circle
                cx={70 + i * 55}
                cy={y(d[3])}
                r={selected === i ? 9 : 5}
                fill={selected === i ? "#63e6ff" : "#ffd166"}
              />
              <text
                x={70 + i * 55}
                y="242"
                textAnchor="middle"
                fill={selected === i ? "#fff" : "#829ab0"}
                fontSize="11"
              >
                {d[0]}
              </text>
            </g>
          ))}
        </svg>
        <div className="contraction-callout">
          <b>总收缩 0.171 Å</b>
          <span>
            从 La³⁺ 的 1.032 Å 降至 Lu³⁺ 的 0.861 Å，约减少 16.6%。数值仅比较六配位 Shannon
            有效离子半径；改变配位数会改变半径。
          </span>
        </div>
      </div>
      <aside className="element-card">
        <div className="element-symbol">
          <small>{e[1]}</small>
          <span>
            {e[0]}
            <sup>3+</sup>
          </span>
        </div>
        <span>电子排布</span>
        <h3>
          [Xe] 4f<sup>{e[2]}</sup>
        </h3>
        <div className="f-orbitals">
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i}>
              {i < Math.min(e[2], 7) ? "↑" : ""}
              {e[2] > 7 && i < e[2] - 7 ? "↓" : ""}
            </i>
          ))}
        </div>
        <div className="element-metrics">
          <p>
            <span>六配位有效半径</span>
            <b>{e[3].toFixed(3)} Å</b>
          </p>
          <p>
            <span>未成对 4f 电子</span>
            <b>{term.unpaired}</b>
          </p>
          <p>
            <span>自由离子基态项</span>
            <b>
              <sup>{2 * term.S + 1}</sup>
              {term.letter}
              <sub>{j}</sub>
            </b>
          </p>
          <p>
            <span>
              自由离子 μ<sub>eff</sub>
            </span>
            <b>
              {term.mu.toFixed(2)} μ<sub>B</sub>
            </b>
          </p>
        </div>
        <div className="rule">
          4f 屏蔽不充分 + 核电荷逐步增加 ⇒ 有效核电荷上升 ⇒ Ln³⁺
          半径收缩。Sm³⁺、Eu³⁺等实测磁矩还会受低能激发态与温度影响。
        </div>
      </aside>
    </div>
  );
}

function SpectroscopyLab({ index: pick, onSelect: setPick }: LinkedSelection) {
  const x = EMISSIONS[pick];
  return (
    <div className="spectro-grid">
      <div className="spectrum-panel">
        <div className="spectrum-bar">
          <span>300</span>
          <span>400</span>
          <span>500</span>
          <span>600</span>
          <span>700 nm</span>
        </div>
        <div className="emission-lines">
          {EMISSIONS.slice(0, 3).map((d, i) => (
            <button
              key={d.ion}
              onClick={() => setPick(i)}
              className={(i === 0 ? "wide-band " : "") + (pick === i ? "picked" : "")}
              aria-pressed={pick === i}
              style={
                { left: `${i === 0 ? 17.5 : i === 1 ? 78 : 61.25}%`, "--ec": d.color } as React.CSSProperties
              }
            >
              <i />
              <b>{d.ion}</b>
            </button>
          ))}
        </div>
        <div className="nir">
          <span>近红外 NIR</span>
          {EMISSIONS.slice(3).map((d, i) => (
            <button
              key={d.ion}
              onClick={() => setPick(i + 3)}
              className={pick === i + 3 ? "picked" : ""}
              aria-pressed={pick === i + 3}
              style={{ "--ec": d.color } as React.CSSProperties}
            >
              {d.ion}
              <small>{d.nm}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="emission-card" style={{ "--ec": x.color } as React.CSSProperties}>
        <span>发射中心</span>
        <h3>{x.ion}</h3>
        <strong>{x.name}</strong>
        <div className="wavelength">λ {x.nm}</div>
        <p>{x.why}</p>
        <div className="selection-note">
          4f–4f 的电偶极跃迁强度受宇称限制，辐射寿命通常较长。谱线较窄主要与 4f 受外壳层屏蔽有关。Ce³⁺ 用 370
          nm 附近的宽带举例。色带只作波长索引，紫外和近红外使用示意色。
        </div>
      </div>
    </div>
  );
}

const QUESTIONS = [
  {
    q: "为什么 La³⁺ 到 Lu³⁺ 的半径逐渐减小？",
    a: ["核电荷增加而 4f 屏蔽不充分", "4f 电子完全不受原子核吸引", "配位数固定为 6"],
    correct: 0,
    explain: "4f 电子的屏蔽效率较差；Z 增加时，有效核电荷 Z_eff 上升，电子云被拉近。",
  },
  {
    q: "下列哪一个离子有 7 个未成对 4f 电子？",
    a: ["La³⁺", "Gd³⁺", "Lu³⁺"],
    correct: 1,
    explain: "Gd³⁺ = [Xe]4f⁷，七个 4f 轨道先各占一个同向自旋电子，符合 Hund 规则。",
  },
  {
    q: "Eu³⁺ 最具代表性的发光颜色是什么？",
    a: ["绿色", "红色", "近红外"],
    correct: 1,
    explain: "Eu³⁺ 的 ⁵D₀→⁷F₂ 跃迁通常在约 612 nm，产生尖锐红色发射。",
  },
  {
    q: "正四面体中两条单位键向量的点积为 −1/3，中心角是多少？",
    a: ["90°", "109.47°", "120°"],
    correct: 1,
    explain: "点积等于 cos θ。取 arccos(−1/3) 得 109.47°。旋转改变投影，三维内积保持不变。",
  },
  {
    q: "EXAFS 单壳层模型中，哪组参数与 N = 9、S₀² = 0.80 给出同样的振幅？其余参数相同。",
    a: ["8 和 0.80", "9 和 0.90", "8 和 0.90"],
    correct: 2,
    explain: "两组 N × S₀² 都为 7.2。仅提高信噪比无法拆开这两个参数，需要独立约束。",
  },
  {
    q: "Eu³⁺ 具有六个未成对电子，为什么基态的一阶磁矩为零？",
    a: ["因为 4f 壳层全满", "因为 S = 0", "因为 L = S = 3 且基态 J = 0"],
    correct: 2,
    explain: "⁷F₀ 的 J = 0，此时 Landé 公式的分母为零。激发态混合和热布居仍可造成磁响应。",
  },
  {
    q: "单指数衰减中，kᵣ = 400 s⁻¹、kₙᵣ = 600 s⁻¹，寿命和内禀量子产率是多少？",
    a: ["1 ms，40%", "2.5 ms，60%", "1 ms，100%"],
    correct: 0,
    explain: "τ = 1/(400+600) s = 1 ms。Φ = kᵣτ = 0.40。",
  },
  {
    q: "固定配体与金属总浓度，若 pKₐ = 6、pKₕ = 8，简化模型的络合占比在哪里最高？",
    a: ["pH 6", "pH 7", "pH 8"],
    correct: 1,
    explain: "两侧副反应因子相等时条件常数最大，pH = (6+8)/2 = 7。沉淀或其他物种会改变结论。",
  },
  {
    q: "分子动力学得到平均水合数 8.2，哪项证据最能帮助判断是否存在八、九配位交换？",
    a: ["输出最后一帧", "只看平均键长", "检查逐帧配位数、跃迁次数与截断敏感性"],
    correct: 2,
    explain: "相同平均数可以来自不同分布。还要检查是否充分采样了构型转换，并对照独立实验。",
  },
];
function DenticityLab() {
  const [d, setD] = useState(2),
    [n, setN] = useState(3);
  const donors = d * n,
    cn = Math.min(12, donors);
  return (
    <div className="denticity-lab">
      <div className="graph-view" aria-hidden="true">
        <div className="metal-node">
          Ln³⁺<small>显示 {cn} 位</small>
        </div>
        {Array.from({ length: n }, (_, i) => (
          <div
            className="ligand-node"
            key={i}
            style={{
              transform: `rotate(${(i * 360) / n}deg) translateX(145px) rotate(${(-i * 360) / n}deg)`,
            }}
          >
            L<sup>{d}</sup>
          </div>
        ))}
        {Array.from({ length: cn }, (_, i) => (
          <i key={i} style={{ transform: `rotate(${(i * 360) / cn}deg) translateX(92px)` }} />
        ))}
      </div>
      <div className="denticity-controls">
        <span>COORDINATION GRAPH</span>
        <h3>配位数 ≠ 配体数</h3>
        <p>
          把配合物写成图：金属是中心顶点，实际配位的供体原子是相邻顶点。金属顶点的 degree（度）就是配位数。
        </p>
        <label>
          配体齿数 denticity <b>{d}</b>
          <input type="range" min="1" max="4" value={d} onChange={(e) => setD(+e.target.value)} />
        </label>
        <label>
          配体数 number of ligands <b>{n}</b>
          <input type="range" min="1" max="6" value={n} onChange={(e) => setN(+e.target.value)} />
        </label>
        <div className="denticity-equation">
          潜在供体数 = {n} × {d} = <strong>{donors}</strong>
        </div>
        <small>
          示意图最多标出 12 个供体位置。实际 CN 取决于哪些供体确实与金属配位；位阻、桥联和未配位臂都可能使 CN
          低于潜在供体数。
        </small>
      </div>
    </div>
  );
}

export default function Home() {
  const [active, setActive] = useState<Geometry>("ln9");
  const [block, setBlock] = useState("f");
  const [ion, setIon] = useState(7);
  const [emitter, setEmitter] = useState(1);
  return (
    <main>
      <Introduction model={active} onSelect={setActive} />
      <ResearchLab
        model={active}
        onSelect={setActive}
        ion={ion}
        selectIon={setIon}
        emitter={emitter}
        selectEmitter={setEmitter}
      />
      <section className="blocks section" id="blocks">
        <div className="section-head">
          <div>
            <span>02 · PERIODIC BLOCKS</span>
            <h2>周期表的四个轨道分区</h2>
          </div>
          <p>根据特征电子填入的亚层，可以把元素分为四个区。选择一个分区查看轨道类型。</p>
        </div>
        <div className="block-layout">
          <div className="mini-periodic">
            {[1, 2, 3, 4, 5, 6, 7].map((row) => (
              <div className="period-row" key={row}>
                <label>{row}</label>
                <button onClick={() => setBlock("s")} className={block === "s" ? "sel s" : "s"}>
                  s
                </button>
                <div className="gap" />
                {row >= 4 ? (
                  <button onClick={() => setBlock("d")} className={block === "d" ? "sel d" : "d"}>
                    d
                  </button>
                ) : (
                  <i className="empty" />
                )}
                {row === 1 ? (
                  <button onClick={() => setBlock("s")} className={block === "s" ? "sel he" : "he"}>
                    He
                  </button>
                ) : (
                  <button onClick={() => setBlock("p")} className={block === "p" ? "sel p" : "p"}>
                    p
                  </button>
                )}
              </div>
            ))}
            <div className="frow">
              <button onClick={() => setBlock("f")} className={block === "f" ? "sel f" : "f"}>
                第 6 周期 · 4f 镧系
              </button>
              <button onClick={() => setBlock("f")} className={block === "f" ? "sel f" : "f"}>
                第 7 周期 · 5f 锕系
              </button>
            </div>
            <p className="period-note">
              注：He 的电子排布是 1s²，按电子排布属于 s 区；这里放在最右侧是为了保留周期表第 18 族的位置。
            </p>
          </div>
          <div className="block-detail">
            {BLOCKS.map((b) => (
              <button
                key={b.id}
                className={block === b.id ? "open" : ""}
                onClick={() => setBlock(b.id)}
                style={{ "--c": b.color } as React.CSSProperties}
              >
                <div className="orbital">{b.orbital}</div>
                <div>
                  <span>{b.range}</span>
                  <h3>{b.title}</h3>
                  <p>{b.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <Related ids={related.blocks} />
      </section>
      <section className="trend section" id="trend">
        <div className="section-head">
          <div>
            <span>03 · LANTHANIDE CONTRACTION</span>
            <h2>亲手追踪镧系收缩</h2>
          </div>
          <p>点击曲线上的任意元素，查看 Ln³⁺ 的 4f 电子排布、六配位离子半径和未成对电子数。</p>
        </div>
        <LanthanideExplorer index={ion} onSelect={setIon} />
        <a href="#magnetism" className="go-lab">
          用 {LANTHANIDES[ion][0]}³⁺ 推导基态项、磁矩和能级 ↗
        </a>
        <Contraction index={ion} radii={LANTHANIDES.map((row) => row[3])} />
        <Related ids={related.trend} />
      </section>
      <section className="section elements-section" id="elements">
        <div className="section-head">
          <div>
            <span>04 · ELEMENT ARCHIVE</span>
            <h2>十七个稀土元素差在哪里？</h2>
          </div>
          <p>选一个元素看它的数据和特长，再换一种性质，找出曲线上偏离趋势的那几个点。</p>
        </div>
        <Elements ion={ion} onIon={setIon} />
      </section>
      <section className="compare section" id="compare">
        <div className="section-head">
          <div>
            <span>05 · WHY HIGH CN?</span>
            <h2>为什么镧系容易形成高配位？</h2>
          </div>
          <p>配体尺寸、齿数、溶剂、阴离子和具体金属半径都能改变 CN。</p>
        </div>
        <div className="equation">
          <div>
            <b>01</b>
            <strong>离子半径大</strong>
            <p>较大的配位球能容纳更多体积较小的供体原子。</p>
          </div>
          <span>+</span>
          <div>
            <b>02</b>
            <strong>4f 径向内缩</strong>
            <p>4f 位于已充满的 5s、5p 壳层内部，通常较少直接控制配体方向。</p>
          </div>
          <span>+</span>
          <div>
            <b>03</b>
            <strong>方向性较弱</strong>
            <p>许多 Ln–L 相互作用以静电贡献为主，几何常由位阻与配体间排斥主导。</p>
          </div>
          <span>→</span>
          <div className="result">
            <b>TYPICAL</b>
            <strong>较高配位数</strong>
            <p>许多常见配合物为 CN = 8–10；小配体和固态环境可到 11–12，低配位数也能被特殊大位阻配体稳定。</p>
          </div>
        </div>
        <div className="compare-table">
          <div className="th">
            <span>性质</span>
            <b>过渡金属 d 区</b>
            <b>镧系 4f</b>
            <b>锕系 5f</b>
          </div>
          {[
            ["价轨道参与成键", "d 轨道常显著", "4f 通常较弱，但并非为零", "5f 径向更伸展，常更显著"],
            [
              "几何控制因素",
              "配体场 + 位阻 + 电子构型",
              "尺寸 + 位阻 + 静电为主",
              "价态、共价性与位阻共同作用",
            ],
            ["常见配位数", "4、5、6；也可更高", "常见 8–10；范围可更宽", "常见 6–10，变化较大"],
            ["共价性", "常较明显", "多为偏离子性；存在可测共价贡献", "通常比相似镧系体系更强"],
            ["常见氧化态", "多种", "以 +3 为主；+2/+4 有重要例外", "早期可达较高价，后期多偏 +3"],
          ].map((r, i) => (
            <div className="tr" key={i}>
              {r.map((x, j) => (j ? <b key={j}>{x}</b> : <span key={j}>{x}</span>))}
            </div>
          ))}
        </div>
        <Related ids={related.compare} />
      </section>
      <section className="spectra section" id="spectra">
        <div className="section-head">
          <div>
            <span>06 · LUMINESCENCE LAB</span>
            <h2>镧系离子的“光学指纹”</h2>
          </div>
          <p>所列波长是常见代表值，不是固定常数；基质、晶体场、对称性和温度都会使峰位与强度改变。</p>
        </div>
        <SpectroscopyLab index={emitter} onSelect={setEmitter} />
        <a href="#lifetimes" className="go-lab">
          计算 {EMISSIONS[emitter].ion} 的光子能量，拟合发光寿命 ↗
        </a>
        <div className="property-grid">
          <article>
            <span>MAGNETISM</span>
            <h3>磁性为什么不能只数电子？</h3>
            <p>自由 Ln³⁺ 的轨道角动量通常未完全淬灭，可先用 Landé 公式估算（J &gt; 0）。</p>
            <strong>
              μ<sub>eff</sub> = g<sub>J</sub>√[J(J+1)] μ<sub>B</sub>
            </strong>
            <p>但晶体场、低能激发态和温度会改变实测值；Sm³⁺、Eu³⁺尤其不能机械套用。</p>
          </article>
          <article>
            <span>SPECTRA</span>
            <h3>为什么谱线常很尖？</h3>
            <p>
              4f 电子受 5s、5p 屏蔽，配体对 4f 能级的扰动通常较小，所以 4f–4f
              发射常呈窄线。峰强和细分裂仍可报告局部对称性。
            </p>
          </article>
          <article>
            <span>OXIDATION</span>
            <h3>为什么以 +3 为主？</h3>
            <p>
              Ln³⁺ 通常具有有利的电离能与晶格/溶剂化稳定化。Ce⁴⁺、Eu²⁺、Yb²⁺等例外与
              f⁰、f⁷、f¹⁴构型稳定性及具体化学环境共同有关。
            </p>
          </article>
        </div>
        <Related ids={related.spectra} />
      </section>
      <section className="applications section" id="applications">
        <div className="section-head">
          <div>
            <span>07 · REAL MATERIALS</span>
            <h2>这些性质最后去了哪里？</h2>
          </div>
        </div>
        <div className="app-cards">
          {[
            [
              "Nd³⁺",
              "Nd:YAG 激光器",
              "最著名的激光线约 1064 nm；应用于加工、医疗和测距，其他跃迁线也存在。",
              "LASER",
            ],
            [
              "Gd³⁺",
              "MRI 对比剂",
              "Gd³⁺的 4f⁷ 强顺磁性可提高水质子弛豫；临床使用稳定螯合的 GBCA，而非游离 Gd³⁺，并需考虑肾功能、药物类型与钆滞留风险。",
              "IMAGING",
            ],
            [
              "Eu³⁺ / Tb³⁺",
              "显示与防伪",
              "典型红/绿窄带发光用于荧光粉、安全油墨和生物标记；实际效率取决于敏化与非辐射失活。",
              "PHOTONICS",
            ],
            [
              "Ce³⁺ / Ce⁴⁺",
              "催化与闪烁体",
              "CeO₂ 的 Ce³⁺/Ce⁴⁺与氧空位参与储放氧；Ce³⁺掺杂晶体通过快速 5d→4f 发光探测辐射。",
              "ENERGY",
            ],
            [
              "Nd³⁺ / Dy³⁺",
              "稀土永磁体",
              "Nd₂Fe₁₄B 的磁化强度主要来自 Fe，Nd³⁺ 把磁矩锁定在 c 轴。镝或铽沿晶界渗入可提高矫顽力，剩磁只损失很少，适合电机。",
              "MAGNETS",
            ],
            [
              "Er³⁺",
              "光纤放大器",
              "⁴I₁₃/₂ → ⁴I₁₅/₂ 落在约 1.55 µm 的通信波段。掺铒光纤用 980 或 1480 nm 光抽运，可直接放大光信号，无需先转成电信号。",
              "TELECOM",
            ],
            [
              "¹⁷⁷Lu",
              "核素治疗",
              "¹⁷⁷Lu 半衰期 6.65 天，放出的 β⁻ 用于治疗，208 keV γ 可供显像。大环螯合剂把 Lu³⁺ 固定在靶向分子上。",
              "THERAPY",
            ],
            [
              "La³⁺",
              "石油裂化",
              "换入 Y 型沸石的 La³⁺ 稳住骨架铝和酸位，让催化剂经受再生器的高温水蒸气。代价是氢转移加快，汽油中的烯烃减少。",
              "CATALYSIS",
            ],
          ].map((c) => (
            <article key={c[0]}>
              <span>{c[3]}</span>
              <b>{c[0]}</b>
              <h3>{c[1]}</h3>
              <p>{c[2]}</p>
            </article>
          ))}
        </div>
        <Related ids={related.applications} />
      </section>
      <section className="deeper section" id="deeper">
        <div className="section-head">
          <div>
            <span>08 · ENERGY HIERARCHY</span>
            <h2>镧系离子的能级如何逐层分裂？</h2>
          </div>
          <p>
            对许多 4f
            离子，可先用自由离子项描述电子排斥，再考虑自旋–轨道耦合和配体场。能量尺度接近时要考虑不同项的混合。
          </p>
        </div>
        <div className="energy-stack">
          <article>
            <b>最大尺度</b>
            <span>电子–电子排斥</span>
            <strong>4fⁿ → Russell–Saunders terms</strong>
            <p>决定不同 (L,S) 项之间的主要能量间隔。</p>
          </article>
          <i>›</i>
          <article>
            <b>中等尺度</b>
            <span>自旋–轨道耦合</span>
            <strong>
              <sup>2S+1</sup>L → J 能级
            </strong>
            <p>4f 元素的重原子效应显著，J 成为磁性和光谱的核心量子数。</p>
          </article>
          <i>›</i>
          <article>
            <b>较小尺度</b>
            <span>配体场</span>
            <strong>J → Stark sublevels</strong>
            <p>4f 被屏蔽，因此配体场通常只产生相对较小的 Stark 分裂，但并非完全没有影响。</p>
          </article>
        </div>
        <div className="consequence-grid">
          <article>
            <span>01</span>
            <h3>碱性沿系列下降</h3>
            <p>Ln³⁺半径减小、极化能力增加，氢氧化物的碱性总体由 La(OH)₃ 向 Lu(OH)₃ 减弱。</p>
          </article>
          <article>
            <span>02</span>
            <h3>配位数倾向下降</h3>
            <p>同类配体中，早期较大的 Ln³⁺更易容纳高 CN；后期离子变小后可能出现配位数或水合数下降。</p>
          </article>
          <article>
            <span>03</span>
            <h3>分离成为可能</h3>
            <p>化学性质虽然相似，但半径连续变化使配合稳定常数、萃取与离子交换出现细小而可利用的差异。</p>
          </article>
          <article>
            <span>04</span>
            <h3>Zr/Hf 异常相似</h3>
            <p>
              镧系收缩大致抵消了从第 5 周期到第 6 周期应有的尺寸增加，使 Zr⁴⁺ 与 Hf⁴⁺尺寸和化学性质非常接近。
            </p>
          </article>
        </div>
        <Related ids={related.deeper} />
      </section>
      <section className="inorganic section" id="inorganic">
        <div className="section-head">
          <div>
            <span>09 · INORGANIC CHEMISTRY ENGINE</span>
            <h2>从电子结构推到反应与稳定性</h2>
          </div>
          <p>选择一个主题，把定性的无机化学语言与背后的方程连接起来。</p>
        </div>
        <TheoryStudio />
        <a href="#equilibria" className="go-lab">
          调节 pH，计算水解和络合物种分布 ↗
        </a>
        <div className="inorganic-cards">
          <article>
            <span>KINETICS</span>
            <h3>热力学稳定 ≠ 动力学惰性</h3>
            <p>
              一个配合物可以具有很大的形成常数，却仍快速交换配体。许多
              Ln³⁺配合物因键方向性较弱、配位数高而具有较快的配体/水交换；“稳定”必须说明讨论的是 ΔG
              还是反应速率。
            </p>
            <div>thermodynamics: K, ΔG°　|　kinetics: k, ΔG‡</div>
          </article>
          <article>
            <span>HYDROLYSIS</span>
            <h3>为什么 pH 会改变物种？</h3>
            <p>
              Ln³⁺作为 Lewis 酸极化配位水，使其逐步失去 H⁺，形成 LnOH²⁺、多核羟基物种甚至 Ln(OH)₃
              沉淀。半径越小，电荷密度越大，通常越易水解。
            </p>
            <div>Ln³⁺ + H₂O ⇌ LnOH²⁺ + H⁺</div>
          </article>
          <article>
            <span>CHELATION</span>
            <h3>多齿配体为何特别重要？</h3>
            <p>
              多齿配体的一条配位臂脱离后仍可能就近重新结合。完全解离可分步发生。形成络合物还常释放多个溶剂分子。焓、熵与预组织共同决定螯合效应，不能只说“键多”。
            </p>
            <div>ΔG° = ΔH° − TΔS°</div>
          </article>
        </div>
        <DenticityLab />
        <Related ids={related.inorganic} />
      </section>
      <MathChapters />
      <section className="section atlas-section" id="atlas">
        <div className="section-head">
          <div>
            <span>11 · KNOWLEDGE ATLAS</span>
            <h2>镧系化学的知识地图</h2>
          </div>
          <p>每个概念从一个问题开始，配有推导、数字算例、常见误解和检验方法。点开任意一个，地图会标出它的前置知识。</p>
        </div>
        <Suspense fallback={<p className="atlas-loading">正在载入知识地图…</p>}>
          <Atlas />
        </Suspense>
      </section>
      <section className="audit section">
        <div className="audit-head">
          <span>MODEL LIMITS · 模型边界</span>
          <h2>怎样读这套模型才不会被简化图误导？</h2>
        </div>
        <div className="audit-grid">
          <div>
            <b>模型</b>
            <p>3D 多面体是理想几何。真实晶体和溶液结构会因不同配体、键长和动态交换而畸变。</p>
          </div>
          <div>
            <b>数据</b>
            <p>离子半径必须同时写明氧化态、配位数与半径定义；本页曲线固定使用 Shannon 六配位有效离子半径。</p>
          </div>
          <div>
            <b>光谱</b>
            <p>“612 nm”“545 nm”等是典型主峰，不是所有材料中绝对不变的数值。</p>
          </div>
          <div>
            <b>成键</b>
            <p>“偏离子性”不等于“零共价性”。现代光谱和量子化学可测到配体依赖的共价贡献。</p>
          </div>
        </div>
      </section>
      <section className="quiz-section section" id="quiz">
        <div className="section-head">
          <div>
            <span>12 · CHECK YOURSELF</span>
            <h2>用计算和证据检验理解</h2>
          </div>
          <p>先做九道综合题，再按领域选题。每次作答后会显示解析。</p>
        </div>
        <Quiz questions={QUESTIONS} />
      </section>
      <section className="sources section" id="sources">
        <div className="section-head">
          <div>
            <span>PRIMARY & AUTHORITATIVE SOURCES</span>
            <h2>数据与定义来源</h2>
          </div>
          <p>这里列出基础资料，各实验末尾另附对应的论文、方法指南与数据来源。</p>
        </div>
        <div className="source-list">
          <a href="https://doi.org/10.1107/S0567739476001551" target="_blank" rel="noreferrer">
            <b>01</b>
            <span>R. D. Shannon, Acta Crystallographica A 32 (1976)</span>
            <em>有效离子半径</em>
          </a>
          <a href="https://doi.org/10.1016/j.crci.2004.07.002" target="_blank" rel="noreferrer">
            <b>02</b>
            <span>S. A. Cotton, Comptes Rendus Chimie 8 (2005)</span>
            <em>镧系配位数与结构</em>
          </a>
          <a href="https://physics.nist.gov/PhysRefData/ASD/" target="_blank" rel="noreferrer">
            <b>03</b>
            <span>NIST Atomic Spectra Database</span>
            <em>能级、波长与跃迁数据</em>
          </a>
          <a href="https://doi.org/10.1103/PhysRev.127.750" target="_blank" rel="noreferrer">
            <b>04</b>
            <span>B. R. Judd, Physical Review 127 (1962)</span>
            <em>稀土离子光谱强度理论</em>
          </a>
          <a href="https://doi.org/10.1021/ja00905a001" target="_blank" rel="noreferrer">
            <b>05</b>
            <span>R. G. Pearson, JACS 85 (1963)</span>
            <em>HSAB 原始论文</em>
          </a>
          <a href="https://doi.org/10.1023/A:1019144702913" target="_blank" rel="noreferrer">
            <b>06</b>
            <span>Salomon & Avnir, Journal of Mathematical Chemistry 25 (1999)</span>
            <em>连续对称性度量</em>
          </a>
          <a href="https://doi.org/10.1039/C6CP02325H" target="_blank" rel="noreferrer">
            <b>07</b>
            <span>Van den Heuvel 等，PCCP 18 (2016)</span>
            <em>4f 晶场能级计算</em>
          </a>
          <a
            href="https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/201277s028lbl.pdf"
            target="_blank"
            rel="noreferrer"
          >
            <b>08</b>
            <span>U.S. FDA · Gadavist 说明书</span>
            <em>MRI 对比剂边界条件</em>
          </a>
        </div>
      </section>
      <footer>
        <div className="brand">
          <span className="brand-orbit">f</span>
          <b>ORBITAL</b>
        </div>
        <p>比较模型预测与实验观测，记下两者的差异。</p>
        <a href="#top">返回顶部 ↑</a>
      </footer>
    </main>
  );
}
