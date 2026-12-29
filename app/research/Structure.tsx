"use client";
import { useState } from "react";
import { Formula } from "./Formula";
import { reference, spectrum } from "./scattering";
import { SpectrumAI } from "./ai/SignalPanels";
import { Tutor } from "./ai/Local";

const parameters = [
  { key: "count", title: "平均配位数 N", min: 6, max: 10, step: 0.1, digits: 1 },
  { key: "amplitude", title: "振幅因子 S₀²", min: 0.6, max: 1, step: 0.01, digits: 2 },
  { key: "radius", title: "壳层距离 R / Å", min: 2.2, max: 2.8, step: 0.01, digits: 2 },
  { key: "sigma2", title: "均方相对位移 σ² / Å²", min: 0.001, max: 0.016, step: 0.001, digits: 3 },
] as const;
export default function Structure() {
  const [shell, setShell] = useState({ ...reference, count: 8 });
  const [kMax, setKMax] = useState(12);
  const { points, resolution, nInd, rms } = spectrum(shell, kMax);
  const csv = [
    "source,k_inv_A,kchi_ref_inv_A,kchi_model_inv_A,N,S0_squared,R_A,sigma2_A2",
    ...points.map((p) =>
      [
        "simulation",
        p.k,
        p.base.toFixed(9),
        p.model.toFixed(9),
        shell.count,
        shell.amplitude,
        shell.radius,
        shell.sigma2,
      ].join(","),
    ),
  ].join("\r\n");
  const x = (k: number) => 52 + ((k - 3) * 485) / (kMax - 3);
  const amplitude = Math.max(...points.map((p) => Math.max(Math.abs(p.base), Math.abs(p.model))));
  const scale = Math.ceil(amplitude * 5) / 5;
  const y = (a: number) => Number((143 - (98 * a) / scale).toFixed(4));
  return (
    <div className="study">
      <h3>只看第一壳层，能确定有几个水分子吗？</h3>
      <p>
        以九配位为参考。先只改配位数，再用“让两条曲线重合”改变振幅因子。两条谱重合时，两个候选结构仍相差一个供体。试试改变距离
        R，观察波峰位置如何移动。
      </p>
      <div className="study-grid">
        <div className="controls">
          {parameters.map(({ key, title, min, max, step, digits }) => (
            <label key={key} htmlFor={"xas-" + key}>
              {title} <output>{shell[key].toFixed(digits)}</output>
              <input
                id={"xas-" + key}
                type="range"
                min={min}
                max={max}
                step={step}
                value={shell[key]}
                onChange={(e) => setShell({ ...shell, [key]: +e.target.value })}
              />
            </label>
          ))}
          <label htmlFor="kmax">
            最高波数 kₘₐₓ / Å⁻¹ <output>{kMax}</output>
            <input
              id="kmax"
              type="range"
              min="7"
              max="16"
              value={kMax}
              onChange={(e) => setKMax(+e.target.value)}
            />
          </label>
          <button onClick={() => setShell({ ...reference, count: 8, amplitude: 0.9 })}>让两条曲线重合</button>
          <button
            onClick={() => {
              setShell({ ...reference, count: 8 });
              setKMax(12);
            }}
          >
            恢复八配位初值
          </button>
          <a
            download="ORBITAL-EXAFS-simulation.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            导出模拟吸收谱 CSV
          </a>
        </div>
        <figure>
          <svg
            role="img"
            aria-label="EXAFS 教学模拟，橙色实线表示参考，蓝色虚线表示当前参数"
            viewBox="0 0 560 308"
            fontSize="15"
            fill="#bcd2e5"
          >
            <text x="8" y="20">
              kχ(k) / Å⁻¹
            </text>
            <text x="530" y="20" textAnchor="end">
              模拟 · 第一配位壳
            </text>
            {[-scale, 0, scale].map((v) => (
              <g key={v}>
                <line x1="52" x2="537" y1={y(v)} y2={y(v)} stroke="#3a5772" />
                <text x="46" y={y(v) + 5} textAnchor="end">
                  {v.toFixed(1)}
                </text>
              </g>
            ))}
            {[0, 0.25, 0.5, 0.75, 1]
              .map((t) => 3 + (kMax - 3) * t)
              .map((k) => (
                <g key={k}>
                  <line x1={x(k)} x2={x(k)} y1="45" y2="241" stroke="#294257" strokeDasharray="3 5" />
                  <text x={x(k)} y="264" textAnchor="middle">
                    {k}
                  </text>
                </g>
              ))}
            {(["base", "model"] as const).map((key) => (
              <polyline
                key={key}
                points={points.map((p) => x(p.k) + "," + y(p[key])).join(" ")}
                stroke={key === "base" ? "#ffd166" : "#63e6ff"}
                strokeDasharray={key === "base" ? "none" : "7 5"}
                fill="none"
                strokeWidth="3"
              />
            ))}
            <text x="294" y="296" textAnchor="middle">
              光电子波数 k / Å⁻¹
            </text>
          </svg>
          <figcaption>
            <b style={{ color: "#ffd166" }}>实线</b>　参考 N = 9，S₀² = 0.80，R = 2.48 Å，σ² = 0.006 Å²。
            <br />
            <b style={{ color: "#63e6ff" }}>虚线</b>　当前 N × S₀² ={" "}
            {(shell.count * shell.amplitude).toFixed(2)}。两条曲线的均方根差为 {rms.toFixed(4)} Å⁻¹。
          </figcaption>
          <dl className="readings">
            <div>
              <dt>波数跨度 Δk</dt>
              <dd>{kMax - 3} Å⁻¹</dd>
            </div>
            <div>
              <dt>估计距离分辨率</dt>
              <dd>{resolution.toFixed(3)} Å</dd>
            </div>
            <div>
              <dt>独立信息量估计</dt>
              <dd>≈ {nInd.toFixed(1)}</dd>
            </div>
          </dl>
        </figure>
      </div>
      <p className="limit">
        本图使用假设参数和相同散射原子。取散射振幅 f = 1 Å、平均自由程 Λ = 8 Å、相移 δ =
        0，突出各参数的作用。真实拟合需使用随 k 变化的散射路径、相移和振幅。
      </p>
      <SpectrumAI shell={shell} points={points} />
      <Tutor
        lesson="结构测定"
        prompt="为什么两条曲线重合也无法确定配位数？"
        facts={
          "单壳层 EXAFS 教学模拟。N=" +
          shell.count +
          "，S₀²=" +
          shell.amplitude +
          "，R=" +
          shell.radius +
          " Å，σ²=" +
          shell.sigma2 +
          " Å²。参考 N×S₀²=7.2，本次为 " +
          (shell.count * shell.amplitude).toFixed(3) +
          "。N 和 S₀² 只以乘积进入模型，点“让两条曲线重合”可检验。"
        }
      />
      <details open>
        <summary>从光电子干涉到 EXAFS 方程</summary>
        <p>
          X 射线激发镧系离子的内层电子，出射电子波被邻近原子散射。返回波和出射波在吸收原子处干涉，使吸收系数 μ
          在吸收边以上振荡。以平滑原子背景 μ₀ 与边跃高度 Δμ₀ 做归一化。
        </p>
        <Formula
          tex={String.raw`k=\frac{\sqrt{2m_e(E-E_0)}}{\hbar},\qquad \chi(k)=\frac{\mu(E)-\mu_0(E)}{\Delta\mu_0}`}
        />
        <p>
          单次散射的往返距离为 2R，故相位含 2kR。若距离涨落为均值零、方差 σ² 的高斯变量，对相位因子取平均得到
          exp(−2k²σ²)。这解释了升温或结构无序为什么更容易抹平高 k 振荡。
        </p>
        <Formula
          tex={String.raw`k\chi(k)\simeq \frac{N S_0^2 f(k)}{R^2}\,e^{-2R/\Lambda(k)}e^{-2k^2\sigma^2}\sin[2kR+\delta(k)]`}
        />
        <p>
          只凭一条等价壳层路径，N 和 S₀² 以乘积出现。9 × 0.80 与 8 × 0.90 都给出
          7.2。用同吸收边、配位数已知的标准样约束 S₀²，再报告它的不确定度如何传到
          N。若有其他含氧配体，第一壳层氧数也不直接等于水合数。
        </p>
      </details>
      <details>
        <summary>设计一组能分辨两个壳层的吸收谱</summary>
        <ol>
          <li>
            对同价态、相同阴离子和相近浓度的系列样品记录温度、pH
            与制样时间。以金属箔或标准物校准能量。比较连续扫描的吸收边位置与形状，检查辐照损伤和价态变化。
          </li>
          <li>
            扣除预边、归一化边跃、拟合背景，统一 E₀ 约定。将 χ(k)
            加窗并傅里叶变换。相移会移动峰位，傅里叶幅度的峰顶不能直接当成键长。
          </li>
          <li>
            为候选结构计算散射路径。共享能量零点偏移，先约束振幅，再拟合 R、σ² 和 N。对不同 k
            权重与窗口重做，检查残差、协方差和跨样品趋势。
          </li>
        </ol>
        <Formula
          tex={String.raw`\delta R\approx\frac{\pi}{2\Delta k},\qquad N_{\rm ind}\approx\frac{2\Delta k\,\Delta R_{\rm fit}}{\pi}`}
        />
        <p>
          上方以 k 从 3 到 {kMax} Å⁻¹、拟合窗口宽度 1.5 Å 估计信息量，忽略端点修正。两个壳层相差 0.15 Å
          时，按此尺度需 Δk 约 10.5
          Å⁻¹。距离分辨率描述能否分开两条路径，单一已知路径的拟合精度另由信噪比与模型决定。补零只使曲线更密。
        </p>
      </details>
      <details>
        <summary>单晶 XRD 如何判定第九个位置是否被占据？</summary>
        <p>
          先用布拉格定律索引晶胞，再从系统消光等证据确定候选空间群。探测器记录的强度经校正后与结构因子模方成正比。原子坐标
          r 用分数坐标，H 表示米勒指数向量，o 为占有率，D 为位移衰减因子。
        </p>
        <Formula
          tex={String.raw`2d\sin\theta=n\lambda,\quad I_{\mathbf H}\propto |F_{\mathbf H}|^2,\quad F_{\mathbf H}=\sum_j o_j f_j D_j e^{2\pi i\mathbf H\cdot\mathbf r_j}`}
        />
        <p>
          用初始相位建立模型，基于 F²
          加权最小二乘精修。先检查吸收校正、孪晶和数据完整度。比较去掉帽位水、全占据、部分占据或分裂位点时的差值电子密度峰、键长、位移椭球和化学计量。占有率与位移参数相关，不能只看
          R 因子降低。
        </p>
        <p>
          Persson 等在室温 Lu 三氟甲磺酸盐晶体中报道平均 8.2 个水。分数来自占位统计。不能据此画一个带 0.2
          个氧的独立分子，也不能把此结果直接推广到任意水溶液。可用变温衍射、同批样品的吸收谱交叉检验。
        </p>
      </details>
      <details>
        <summary>用分子动力学把轨迹变成可测量的谱</summary>
        <p>
          给定温度、盐浓度和电荷平衡，构建显式水周期盒。从八、九配位分别起步，检查相对论赝势、时间步长与盒子大小的收敛性。平衡后从多条独立轨迹统计
          Ln–O 径向分布 g(r)，并把第一极小值 rₘ 作为截断半径。
        </p>
        <Formula
          tex={String.raw`\overline{N}=4\pi\rho_{\rm O}\int_0^{r_m}r^2 g_{\rm Ln-O}(r)\,dr,\qquad \bar\chi(k)=\sum_s w_s\chi_s(k)`}
        />
        <p>
          ρ 是所计氧种类的体相数密度。对每帧分别计数，报告 P(8)、P(9)
          及改变截断的敏感度。以长于自相关时间的块估算均值误差。两条轨迹没发生交换时，不能只按初始构型比例宣布平衡布居。
        </p>
        <p>
          抽取独立快照逐个计算谱，再用权重 w 平均。先平均坐标会丢失相位相消。2021
          年的镧系水合研究把溶液轨迹的计算谱与实测吸收谱对照，这种检验比只比较平均 Ln–O 距离更能约束局域结构。
        </p>
      </details>
      <div className="refs">
        <a
          href="https://docs.xrayabsorption.org/tutorials/XAFS_Fundamentals.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Newville · XAFS 基础
        </a>
        <a href="https://journals.iucr.org/services/cif/checkcif.html" target="_blank" rel="noreferrer">
          IUCr · 晶体结构检查
        </a>
        <a href="https://doi.org/10.1002/chem.200701281" target="_blank" rel="noreferrer">
          Persson 等 · 帽位占有率
        </a>
        <a href="https://doi.org/10.1021/acs.inorgchem.0c03438" target="_blank" rel="noreferrer">
          水合离子 · AIMD 与 XAS
        </a>
        <a
          href="https://manual.gromacs.org/2019-current/reference-manual/analysis/radial-distribution-function.html"
          target="_blank"
          rel="noreferrer"
        >
          GROMACS · 径向分布
        </a>
      </div>
    </div>
  );
}
