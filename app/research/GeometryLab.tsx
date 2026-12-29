"use client";
import { useMemo, useState } from "react";
import {
  coordinates,
  heightScan,
  measure,
  modelKeys,
  models,
  referenceHeight,
  type Geometry,
} from "./geometry";
import { Molecule } from "./Molecule";
import { Formula } from "./Formula";
import { Tutor } from "./ai/Local";
import type { Pose } from "./ai/energy";

type Props = { model: Geometry; onSelect: (key: Geometry) => void; onTransfer: (pose: Pose) => void };
function Scan({ rows, h }: { rows: ReturnType<typeof heightScan>; h: number }) {
  const x = (height: number) => 65 + (height - 0.3) * 385;
  return (
    <svg
      viewBox="0 0 560 280"
      role="img"
      aria-label="上图是能量随高宽比的变化，下图是最小夹角随高宽比的变化"
      fontSize="14"
      fill="#b3c9da"
    >
      {(["energy", "angle"] as const).map((metric, i) => {
        const values = rows.map((r) => r[metric]);
        const a = Math.min(...values),
          b = Math.max(...values);
        const y = (v: number) => Number((i * 116 + 111 - ((v - a) / (b - a)) * 78).toFixed(4));
        const optimum = rows[values.indexOf(i ? b : a)],
          color = i ? "#63e6ff" : "#ffd166";
        return (
          <g key={metric}>
            <text x="65" y={i * 116 + 20} fill={color}>
              {i ? "最小夹角 / °" : "无量纲排斥能"}
            </text>
            <text x="527" textAnchor="end" y={i * 116 + 20} fill={color}>
              {i ? "最大" : "最低"}处 h = {optimum.h.toFixed(2)}
            </text>
            {[a, (a + b) / 2, b].map((v) => (
              <g key={v}>
                <line x1="65" x2="527" y1={y(v)} y2={y(v)} stroke="#254058" />
                <text x="58" textAnchor="end" y={y(v) + 4}>
                  {v.toFixed(2)}
                </text>
              </g>
            ))}
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2.6"
              points={rows.map((r) => x(r.h) + "," + y(r[metric])).join(" ")}
            />
            <circle cx={x(optimum.h)} cy={y(optimum[metric])} r="5" fill={color} />
            <line x1={x(h)} x2={x(h)} y1={y(a) + 5} y2={y(b) - 5} stroke="#fff" strokeDasharray="4 3" />
          </g>
        );
      })}
      {[0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5].map((t) => (
        <text x={x(t)} y="250" key={t} textAnchor="middle">
          {t.toFixed(1)}
        </text>
      ))}
      <text x="295" y="274" textAnchor="middle">
        半层距 / 层半径 h
      </text>
    </svg>
  );
}

export default function GeometryLab({ model, onSelect, onTransfer }: Props) {
  const [h, setH] = useState(referenceHeight(model));
  const [twist, setTwist] = useState(45);
  const [power, setPower] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const adjustable = ["ln8", "ln9", "actinide"].includes(model);
  const square = model === "ln8" || model === "actinide";
  const ps = coordinates(model, h, twist),
    m = models[model];
  const { closest, pairs, energy } = measure(ps, power);
  const pair = selected === null ? closest : pairs[selected];
  const rows = useMemo(
    () => (adjustable ? heightScan(model, power, twist) : []),
    [adjustable, model, power, twist],
  );
  const minE = rows.reduce((a, b) => (b.energy < a.energy ? b : a), rows[0]);
  const maxA = rows.reduce((a, b) => (b.angle > a.angle ? b : a), rows[0]);
  const name = square && twist !== 45 ? (twist === 0 ? "四方棱柱" : "扭转中的方形双层") : m.name;
  const sym = square && twist !== 45 ? (twist === 0 ? "D₄h" : "D₄") : m.sym;
  const csv = [
    "i,j,x_i,y_i,z_i,x_j,y_j,z_j,angle_deg,unit_chord,p,pair_energy",
    ...pairs.map((r) =>
      [r.i + 1, r.j + 1, ...ps[r.i], ...ps[r.j], r.angle, r.distance, power, r.energy]
        .map((v) => Number(v.toFixed(10)))
        .join(","),
    ),
  ].join("\r\n");
  return (
    <>
      <h3>供体彼此离得最远时，总排斥能也最低吗？</h3>
      <p>
        选八配位或九配位，分别定位能量最低点和最小夹角最大点。两次得到的高宽比可以不同。金色虚线标出正在测量的一对供体。
      </p>
      <div className="study-grid">
        <div className="controls">
          <label>
            参考多面体
            <select value={model} onChange={(e) => onSelect(e.target.value as Geometry)}>
              {modelKeys.map((k) => (
                <option key={k} value={k}>
                  {models[k].title} · CN {coordinates(k).length} · {models[k].name}
                </option>
              ))}
            </select>
          </label>
          <p>
            {square && twist !== 45
              ? "参考构型错开 45°。把错角逐渐减到 0°，观察上下对齐后最近的两个供体如何变化。"
              : m.note}
          </p>
          <label htmlFor="riesz">
            排斥指数 p <output>{power}</output>
            <input
              id="riesz"
              type="range"
              min="1"
              max="6"
              value={power}
              onChange={(e) => setPower(+e.target.value)}
            />
          </label>
          {adjustable && (
            <label htmlFor="prism-height">
              高宽比 h <output>{h.toFixed(2)}</output>
              <input
                id="prism-height"
                type="range"
                min=".30"
                max="1.50"
                step=".01"
                value={h}
                onChange={(e) => setH(+e.target.value)}
              />
            </label>
          )}
          {square && (
            <label htmlFor="twist">
              上下层错角 φ <output>{twist}°</output>
              <input
                id="twist"
                type="range"
                min="0"
                max="45"
                value={twist}
                onChange={(e) => setTwist(+e.target.value)}
              />
            </label>
          )}
          <label>
            测量中心角
            <select
              value={selected ?? "auto"}
              onChange={(e) => setSelected(e.target.value === "auto" ? null : +e.target.value)}
            >
              <option value="auto">自动追踪最近一对</option>
              {pairs.map((r, i) => (
                <option key={i} value={i}>
                  L{r.i + 1} − M − L{r.j + 1} · {r.angle.toFixed(2)}°
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              setPower(1);
              setH(referenceHeight(model));
              setTwist(45);
              setSelected(null);
            }}
          >
            恢复参考构型
          </button>
          <a
            download={"ORBITAL-" + model + "-geometry.csv"}
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            导出坐标与全部点对 CSV
          </a>
          {(model === "ln8" || model === "ln9") && (
            <a
              className="ai-transfer"
              href="#ai"
              onClick={() => onTransfer({ system: model === "ln8" ? "aqua8" : "aqua9", height: h, twist })}
            >
              用 OrbMol 分析水合层 ↗
            </a>
          )}
        </div>
        <figure>
          <div className="geo-label">
            <b>
              {name} · {sym}
            </b>
            <span>CN {ps.length}</span>
          </div>
          <Molecule model={model} points={ps} focus={[pair.i, pair.j]} />
          <dl className="readings" aria-live="polite">
            <div>
              <dt>
                L{pair.i + 1} − M − L{pair.j + 1}
              </dt>
              <dd>{pair.angle.toFixed(2)}°</dd>
            </div>
            <div>
              <dt>最小夹角</dt>
              <dd>{closest.angle.toFixed(2)}°</dd>
            </div>
            <div>
              <dt>
                总排斥能 E<sub>p</sub>
              </dt>
              <dd>{energy.toFixed(4)}</dd>
            </div>
          </dl>
          <figcaption>
            每条金属–供体半径取 1。淡蓝棱线辅助读图，供体之间未必存在化学键。用方向键也可以旋转模型。
          </figcaption>
        </figure>
      </div>
      {adjustable && (
        <div className="study-grid scan">
          <div className="controls">
            <h4>固定点数，扫描形状</h4>
            <p>逐次将 h 增大 0.01，共取 121 个构型。白色竖线表示当前 h，实心点标出各自的最优网格点。</p>
            <button onClick={() => setH(minE.h)}>定位最低能 · h = {minE.h.toFixed(2)}</button>
            <button onClick={() => setH(maxA.h)}>定位最大间隔 · h = {maxA.h.toFixed(2)}</button>
            <p>
              与本次扫描最低值相差 {(energy - minE.energy).toFixed(4)}
              。这里只搜索给定对称性和错角下的一条路径。
            </p>
          </div>
          <figure>
            <Scan rows={rows} h={h} />
          </figure>
        </div>
      )}
      <Tutor
        lesson="配位几何"
        prompt="如何检查排斥能最低和最小夹角最大是否对应同一构型？"
        facts={
          name +
          "，CN " +
          ps.length +
          "。最小夹角 " +
          closest.angle.toFixed(2) +
          "°，指数 " +
          power +
          "，无量纲球面排斥能 " +
          energy.toFixed(4) +
          "。" +
          (adjustable
            ? "扫描路径上，最低能 h=" + minE.h + "，最大间隔 h=" + maxA.h + "。"
            : "当前为固定参考构型。") +
          "这是几何模型，不能据此比较不同配位数物种的稳定性。"
        }
      />
      <details open>
        <summary>由坐标算夹角、弦长与排斥能</summary>
        <p>
          用金属作原点，把第 i 个供体的位置向量归一化为 uᵢ。旋转矩阵满足 QᵀQ =
          I，因此整个模型一起转动时，点积和能量都不变。三维夹角不能从屏幕投影直接量出。
        </p>
        <Formula
          tex={String.raw`\cos\theta_{ij}=\mathbf u_i^\mathsf T\mathbf u_j,\qquad d_{ij}^2=2-2\cos\theta_{ij}=4\sin^2(\theta_{ij}/2)`}
        />
        <p>
          代入当前选择的第 {pair.i + 1} 和第 {pair.j + 1} 个点，得到 d = {pair.distance.toFixed(4)}，贡献 d
          <sup>−{power}</sup> = {pair.energy.toFixed(4)}。按 i &lt; j 只计一次，全部 {pairs.length} 对相加得到{" "}
          {energy.toFixed(4)}。
        </p>
        <Formula
          tex={String.raw`E_p=\sum_{i<j}d_{ij}^{-p},\quad U_{\mathrm C}=\frac{q^2}{4\pi\varepsilon_0\varepsilon_r R}\,E_1`}
        />
        <p>
          统一键长 R、相同点电荷 q 和均匀介质下，p = 1 对应库仑排斥。金属吸引项在固定 R
          和点数时是常数。实际供体电荷、键长、溶剂化和配体构象都会改变，跨配位数比较 E
          不能预测哪个物种更稳定。
        </p>
      </details>
      <details>
        <summary>为什么两个最优构型会不同？</summary>
        <p>
          圆环顶点写成 (cos α, ±h, sin α) 再归一化。八配位两层方形的 α 相差
          φ。九配位上下三角形对齐，三顶点的方位角为 0°、120°、240°，三个帽则在赤道的 60°、180°、300°。
        </p>
        <p>
          把最短距离记作 dₘᵢₙ。总和至少包含最近一对，且没有一项大于它。开 p 次方后，让 p
          增大，两个界就逼近同一极限。
        </p>
        <Formula
          tex={String.raw`\frac1{d_{\min}}\le E_p^{1/p}\le\frac{[N(N-1)/2]^{1/p}}{d_{\min}}\xrightarrow{p\to\infty}\frac1{d_{\min}}`}
        />
        <p>
          所以大 p 更重视最拥挤的那一对，有限 p
          还要兼顾所有其他点对。实际优化可从多个初始构型出发，把梯度投影到球面切平面，再沿负梯度走一步并重新归一化。
        </p>
        <Formula
          tex={String.raw`\mathbf g_i=-p\sum_{j\ne i}\frac{\mathbf u_i-\mathbf u_j}{d_{ij}^{p+2}},\quad \mathbf g_i^\parallel=(I-\mathbf u_i\mathbf u_i^\mathsf T)\mathbf g_i`}
        />
        <p>
          每步检查能量下降，收敛后排除整体转动零模，再检查约束
          Hessian。多个起点给出相同解可增进信心，证明全局最小还需独立的下界。
        </p>
      </details>
      <details>
        <summary>怎样把晶体坐标与理想几何比较？</summary>
        <p>
          从 CIF
          读取晶胞、对称操作与占有率。补齐跨越晶胞的配位壳层，把分数坐标换成笛卡尔坐标。先根据距离间隙、配体连接和化学合理性决定供体集合。若第九个水分子的归属有疑问，保留两套候选集合。
        </p>
        <Formula
          tex={String.raw`S=100\min_{s,Q,\mathbf t,\pi}\frac{\sum_i\|\mathbf x_i-\mathbf t-sQ\mathbf p_{\pi(i)}\|^2}{\sum_i\|\mathbf x_i-\bar{\mathbf x}\|^2},\quad Q\in SO(3),\ s>0`}
        />
        <p>
          对同一组实验供体 x，分别取相同顶点数的理想多面体 p。固定对应关系 π
          后去质心，对交叉协方差矩阵作奇异值分解，取行列式为 +1 的最优旋转，再求最小二乘尺度
          s。枚举或搜索顶点对应，报告最小值及次优候选。这个定义仅拟合供体，金属离心量另报。
        </p>
        <p>
          检查实际 Ln–O
          键长分布，再用坐标不确定度扰动后重复拟合。若候选排序频繁翻转，就报告两种接近的形状。上方球面演示舍去了径向差异，不执行晶体精修或上述形状拟合。
        </p>
      </details>
      <div className="refs">
        <a href="https://mathworld.wolfram.com/ThomsonProblem.html" target="_blank" rel="noreferrer">
          Thomson 问题与球面码
        </a>
        <a href="https://doi.org/10.1021/ic9804925" target="_blank" rel="noreferrer">
          Pinsky 与 Avnir · 多面体度量
        </a>
        <a href="https://doi.org/10.1016/j.crci.2004.07.002" target="_blank" rel="noreferrer">
          Cotton · 配位数判定
        </a>
      </div>
    </>
  );
}
