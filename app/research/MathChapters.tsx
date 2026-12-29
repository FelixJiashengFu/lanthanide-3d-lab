import { useState } from "react";
import { Formula } from "./Formula";
import { related } from "./knowledge/names";
import { Related } from "./Related";
import { stretch } from "./vibration";

export default function MathChapters() {
  const [force, setForce] = useState(160);
  const [mass, setMass] = useState(16);
  const { reduced, frequency, energy } = stretch(force, mass);
  const x = (q: number) => 250 + q * 200;
  const y = (q: number) => 109 - energy(q * 0.1) * 10;
  return (
    <section className="math-principles section" id="math">
      <div className="section-head">
        <div>
          <span>10 · MATHEMATICS OF COORDINATION</span>
          <h2>怎样用数学检验一个结构？</h2>
        </div>
        <p>先确定谁与金属相邻，再检查这些距离是否能在三维空间里实现，最后验证结构在微小位移下是否稳定。</p>
      </div>
      <div className="study">
        <details>
          <summary>01　邻接矩阵如何区分配体数和供体数？</summary>
          <p>
            把每个原子当作顶点，以无向边记录成键。对中心原子 M，把邻接矩阵第 M 行相加，每一个相邻供体恰好贡献
            1。如果换成以完整配体为顶点的图，就要用边权记录每个配体实际结合的齿数 κ。
          </p>
          <Formula
            tex={String.raw`\mathrm{CN}(M)=\sum_j A_{Mj}=\sum_{a=1}^{n_L}\kappa_a,\qquad A_{Mj}\in\{0,1\}`}
          />
          <p>
            例如三个双齿配体和两个单齿水共有五个配体，全部配位时 CN = 3 × 2 + 2 =
            8。若一条配位臂离开且没有水补位，CN 变为
            7。桥联供体要对每个金属分别计数。判断是否存在螯合环，还需保留配体内部的原子连接。
          </p>
        </details>
        <details>
          <summary>02　从成对距离反推三维坐标</summary>
          <p>
            距离矩阵 D 包含所有点对，包含并未成键的点。将每个坐标减去质心，记坐标行矩阵为 X，内积矩阵为 G =
            XXᵀ。展开平方距离得 Dᵢⱼ² = Gᵢᵢ + Gⱼⱼ − 2Gᵢⱼ。左右各乘一次中心化矩阵 H，前两项就消失了。
          </p>
          <Formula
            tex={String.raw`H=I-\frac{\mathbf1\mathbf1^{\mathsf T}}{N},\qquad G=-\tfrac12 H(D\circ D)H`}
          />
          <p>
            圆圈表示逐项乘积。精确三维欧氏距离给出的 G 必须半正定，秩不超过
            3。这个条件比只检查每个三角形更强，也可用 Cayley–Menger 行列式检验单纯形体积约束。
          </p>
          <Formula tex={String.raw`G=V\Lambda V^{\mathsf T},\qquad X=V_{+}\Lambda_{+}^{1/2}`} />
          <p>
            取正特征值及对应特征向量即可重建坐标，整体平移、旋转和镜像无法用距离区分。若有显著负特征值或超过三个显著正特征值，应核查单位、错配点和误差。只有中心到供体的键长时，角度仍然不确定。
          </p>
        </details>
        <details>
          <summary>03　如何区分形状畸变与键长变化？</summary>
          <p>
            把 Ln 放在原点。对每个供体分别记录半径 Rᵢ 和方向
            uᵢ。等比例压缩会改变平均半径，却不会改变任何中心角。只归一化方向会掩盖少数键被拉长的现象。
          </p>
          <Formula
            tex={String.raw`\bar R=\frac1N\sum_i R_i,\quad D_R=\frac1N\sum_i\frac{|R_i-\bar R|}{\bar R},\quad G_{ij}^{\rm ang}=\mathbf u_i\cdot\mathbf u_j`}
          />
          <p>
            例如两根键分别是 2.40 和 2.60 Å，则平均值为 2.50 Å，平均相对偏差为
            4%。在球面模型中所有半径都相同，这个指标恒为
            0，但夹角仍能变化。需要对整套顶点给出形状分数时，可用最佳匹配的连续形状度量。
          </p>
          <a className="go-lab" href="#lab">
            到配位几何查看匹配公式与坐标分析 ↗
          </a>
        </details>
        <details open>
          <summary>04　优化收敛后，如何判断结构是否稳定？</summary>
          <p>
            在驻点 R₀ 附近，能量的一阶项为零。二阶项由 Hessian 矩阵 H 的曲率决定。用原子质量矩阵 M
            加权，振动方程在简正坐标下分解为若干独立振子。
          </p>
          <Formula
            tex={String.raw`E\simeq E_0+\tfrac12\Delta\mathbf R^{\mathsf T}H\Delta\mathbf R,\qquad M^{-1/2}HM^{-1/2}\mathbf v_i=\omega_i^2\mathbf v_i`}
          />
          <div className="study-grid">
            <div className="controls">
              <label htmlFor="curvature">
                曲率 k <output>{force} N/m</output>
                <input
                  type="range"
                  id="curvature"
                  min="-300"
                  max="300"
                  step="10"
                  value={force}
                  onChange={(e) => setForce(+e.target.value)}
                />
              </label>
              <label>
                氧的近似质量
                <select value={mass} onChange={(e) => setMass(+e.target.value)}>
                  <option value={16}>¹⁶O · 16 u</option>
                  <option value={18}>¹⁸O · 18 u</option>
                </select>
              </label>
              <p>把金属质量固定为 157 u，先把曲率降低到零以下，再比较正曲率下两种同位素的波数。</p>
            </div>
            <figure>
              <svg
                viewBox="0 0 500 265"
                role="img"
                aria-label="沿键伸缩的二次势能，曲率为正时开口向上，曲率为负时开口向下"
                fontSize="14"
                fill="#bcd2e5"
              >
                <text x="9" y="16">
                  ΔE / (kJ mol⁻¹)
                </text>
                {[-8, -4, 0, 4, 8].map((t) => (
                  <g key={t}>
                    <text x="42" y={114 - t * 10} textAnchor="end">
                      {t}
                    </text>
                    <path d={`M50 ${109 - 10 * t}h400`} stroke={t ? "#26425b" : "#839eb8"} />
                  </g>
                ))}
                <line x1={250} x2={250} y1="17" y2="202" stroke="#839eb8" strokeDasharray="3 4" />
                <polyline
                  points={Array.from({ length: 101 }, (_, i) => {
                    const q = i / 50 - 1;
                    return x(q) + "," + y(q).toFixed(3);
                  }).join(" ")}
                  fill="none"
                  stroke={force < 0 ? "#ff9580" : "#ffd166"}
                  strokeWidth="3"
                />
                <circle cx="250" cy="109" r="5" fill="#63e6ff" />
                {[-1, -0.5, 0, 0.5, 1].map((t) => (
                  <text key={t} x={x(t)} y="221" textAnchor="middle">
                    {(t * 0.1).toFixed(2)}
                  </text>
                ))}
                <text x="250" y="252" textAnchor="middle">
                  键长变化 ΔR / Å
                </text>
              </svg>
              <dl className="readings" aria-live="polite">
                <div>
                  <dt>约化质量</dt>
                  <dd>{reduced.toFixed(2)} u</dd>
                </div>
                <div>
                  <dt>简谐波数</dt>
                  <dd>
                    {frequency.toFixed(1)}
                    {force < 0 ? "i" : ""} cm⁻¹
                  </dd>
                </div>
                <div>
                  <dt>沿该方向</dt>
                  <dd>{force > 0 ? "局部稳定" : force < 0 ? "存在虚频" : "二阶无法判定"}</dd>
                </div>
              </dl>
            </figure>
          </div>
          <Formula
            tex={String.raw`\mu=\frac{m_1m_2}{m_1+m_2},\qquad \tilde\nu=\frac1{2\pi c}\sqrt{\frac{k}{\mu}}`}
          />
          <p>
            双原子近似下，同位素替换增加约化质量，保持曲率时波数降低。用 kg、N/m 和 cm/s 代入上式得到
            cm⁻¹。曲率为负时，位移使能量降低，虚频代表不稳定方向。这里的参数是假设值，真实配合物的振动会涉及多个原子。
          </p>
          <p>
            研究中从多个构象优化，检查梯度、SCF
            收敛与电子态，在相同理论级别计算频率。去掉孤立非线性分子的六个平移转动零模后，所有振动曲率为正可确认局部极小。若只有一个显著负值，先看振动方向，再沿两侧追踪反应路径验证连接的极小点。微小虚频可通过更紧阈值和更密积分网格复查。
          </p>
        </details>
        <div className="refs">
          <a
            href="https://volweb.utk.edu/~scolli46/clas446/multidimensional-scaling.html"
            target="_blank"
            rel="noreferrer"
          >
            经典多维尺度分析
          </a>
          <a href="https://doi.org/10.1021/ic9804925" target="_blank" rel="noreferrer">
            连续多面体度量
          </a>
          <a
            href="https://www.faccts.de/docs/orca/6.1/tutorials/prop/freq.html"
            target="_blank"
            rel="noreferrer"
          >
            ORCA · 振动分析与虚频
          </a>
        </div>
      </div>
      <Related ids={related.math} />
    </section>
  );
}
