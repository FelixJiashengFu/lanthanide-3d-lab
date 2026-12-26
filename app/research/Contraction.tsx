import { Formula } from "./Formula";
import { contractionFit } from "./contractionFit";

const symbols = "La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu".split(" ");

function signedPm(angstrom: number) {
  return (angstrom > 0 ? "+" : "") + (100 * angstrom).toFixed(2) + " pm";
}

export default function Contraction({ index, radii }: { index: number; radii: readonly number[] }) {
  const { slope, intercept, fitted, residuals, r2, rmse } = contractionFit(radii);
  const scale = Math.ceil(Math.max(...residuals.map(Math.abs)) * 200) / 2;
  const y = (pm: number) => 88 - (60 * pm) / scale;
  const selected = symbols[index] + "³⁺";
  return (
    <div className="study">
      <details>
        <summary>收缩速度恒定吗？用 15 个半径检验直线模型</summary>
        <p>
          令 x = Z − 57，即 Ln³⁺ 的 4f 电子数。固定六配位，以 Å 为单位对上图的 Shannon
          有效半径做等权拟合。令残差平方和 Σ(rᵢ − a − bxᵢ)² 对 a 和 b 的偏导数都为零，得到
        </p>
        <Formula
          tex={String.raw`b=\frac{\sum_i(x_i-\bar x)(r_i-\bar r)}{\sum_i(x_i-\bar x)^2},\quad a=\bar r-b\bar x,\quad \hat r=${intercept.toFixed(5)}${slope.toFixed(5)}x`}
        />
        <figure style={{ maxWidth: 780, margin: "1rem auto" }}>
          <svg
            viewBox="0 0 560 186"
            style={{ width: "100%", height: "auto" }}
            role="img"
            aria-label={`六配位半径残差。正值表示表值大于拟合值。选中 ${selected}，残差 ${signedPm(residuals[index])}。`}
            fontSize="15"
            fill="#c3d6e8"
          >
            <text x="48" y="16">
              残差 / pm
            </text>
            <text x="545" y="16" textAnchor="end" fill="#ffd166">
              {selected}　{signedPm(residuals[index])}
            </text>
            {[scale, 0, -scale].map((t) => (
              <g key={t}>
                <text x="40" y={y(t) + 5} textAnchor="end">
                  {t}
                </text>
                <line x1="48" x2="545" y1={y(t)} y2={y(t)} stroke={t ? "#294157" : "#89a4b8"} />
              </g>
            ))}
            {residuals.map((e, i) => {
              const color = index === i ? "#ffd166" : "#63e6ff";
              return (
                <g key={i} transform={`translate(${65 + i * 33},0)`}>
                  <title>{`${symbols[i]}³⁺　${signedPm(e)}`}</title>
                  <line y1={y(0)} y2={y(e * 100)} stroke={color} strokeWidth={index === i ? 7 : 3} />
                  <circle cy={y(e * 100)} r={index === i ? 6 : 4} fill={color} />
                  <text y="172" textAnchor="middle" fill={index === i ? color : "#c3d6e8"}>
                    {symbols[i]}
                  </text>
                </g>
              );
            })}
          </svg>
          <figcaption>
            在上图选元素，查看表值与拟合值之差。{selected} 的表值为 {radii[index].toFixed(3)} Å，拟合为{" "}
            {fitted[index].toFixed(5)} Å，残差为 {signedPm(residuals[index])}。1 Å = 100 pm。
          </figcaption>
        </figure>
        <p>
          每增加一个 4f 电子，直线给出的平均变化是 {signedPm(slope)}。即使 R² = {r2.toFixed(4)}，La 和 Lu
          的残差都为正，Pr 到 Eu 连续为负，提示仍有曲率。均方根残差 √(Σeᵢ²/15) = {(100 * rmse).toFixed(2)} pm
          描述拟合偏离，不能充当单个半径的测量误差。
        </p>
        <h4>为什么核电荷增加，最外层也随之内缩？</h4>
        <p>
          新增 4f 电子对 5s、5p
          电子的屏蔽不足以抵消新增质子。用球对称平均场近似，核吸引与电子排斥合并为随距离变化的有效势。角向波函数归一化后，电子落在薄球壳内的概率还要乘体积因子
          r²。
        </p>
        <Formula
          tex={String.raw`V(r)\simeq-\frac{Z_{\rm eff}(r)e^2}{4\pi\varepsilon_0 r},\qquad \mathrm dP_{n\ell}=r^2|R_{n\ell}(r)|^2\,\mathrm dr`}
        />
        <p>
          外层轨道感受到更强的吸引，径向分布整体向内移动。可用相同相对论近似做一系列自洽场计算，比较 5p 的 ⟨r⟩
          = ∫r dP。Shannon 半径来自晶体间距等结构信息，例如 Pm³⁺
          六配位值参考了半径立方与晶胞体积的关系。轨道平均半径与晶体有效半径定义不同，回归斜率也无法直接给出屏蔽常数。
        </p>
        <p className="limit">
          验证收缩趋势时，选同构、同价、同配位的晶体，比较平均 Ln–O
          键长及精修不确定度。单根键可能受螯合环畸变影响。溶液 EXAFS 测得的第一壳层距离需要另行比较。
        </p>
        <div className="refs">
          <a href="https://doi.org/10.1107/S0567739476001551" target="_blank" rel="noreferrer">
            Shannon · 半径表与取值方法
          </a>
          <a href="https://doi.org/10.1021/ja072750f" target="_blank" rel="noreferrer">
            Seitz 等 · 同构晶体与屏蔽模型
          </a>
          <a href="https://doi.org/10.1038/s41586-024-07267-6" target="_blank" rel="noreferrer">
            含 Pm 的溶液 EXAFS 研究
          </a>
        </div>
      </details>
    </div>
  );
}
