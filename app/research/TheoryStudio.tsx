"use client";

import { useState } from "react";
import { Formula } from "./Formula";

const topics = [
  {
    id: "hsab",
    tag: "INORGANIC",
    name: "硬软酸碱",
    question: "为什么 Ln³⁺ 常与氧、氟供体配位？",
    formula: String.raw`\eta\approx\frac{I-A}{2},\qquad \chi\approx\frac{I+A}{2}`,
    chemistry:
      "Ln³⁺ 电荷高、较难极化，属于硬 Lewis 酸。其他条件相近时，它常偏好 F⁻、水或羧酸根的氧等硬碱。比较 O 与 S 供体时，还要控制配体电荷、齿数和溶剂化，避免把构型差异误归因于硬度。",
    math: "概念密度泛函理论用电子数改变时的能量代价描述全局硬度 η。固定核坐标与外势，垂直电离能 I = E(N−1) − E(N)，电子亲和能 A = E(N) − E(N+1)。本页采用半差约定，半和 χ 为绝对电负性。",
    example: "怎样从三次总能量计算比较硬度？",
    result: String.raw`\eta=\tfrac12[E(N-1)-2E(N)+E(N+1)]`,
    interpretation:
      "教学例中，取 E(N) 为共同零点，去一个电子后能量为 +8 eV，加一个后为 −2 eV。于是 I = 8 eV、A = 2 eV，得到 η = 3 eV、χ = 5 eV。计算时用一致的基组和方法，并检查增电子态是否束缚。全局硬度不能直接给出某一供体位点的结合自由能。",
    refs: [
      ["IUPAC · 硬酸与 HSAB", "https://goldbook.iupac.org/terms/view/H02740"],
      ["Parr & Pearson · 绝对硬度", "https://doi.org/10.1021/ja00364a005"],
    ],
  },
  {
    id: "equilibrium",
    tag: "THERMODYNAMICS",
    name: "稳定常数",
    question: "稳定常数相差十倍，自由能差多少？",
    formula: String.raw`\beta_n^\circ=\frac{a_{\mathrm{ML}_n}}{a_{\mathrm M}a_{\mathrm L}^{n}}=\prod_{j=1}^n K_j^\circ`,
    chemistry:
      "M 与 n 个 L 结合生成 MLₙ。逐级形成常数 Kⱼ 描述第 j 个配体的结合，总形成常数 βₙ 则从游离金属和配体开始计数。逐步相乘时，中间配合物的活度逐项消去。",
    math: "热力学常数使用无量纲活度 a。平衡时 ΔᵣG = ΔᵣG° + RT ln Q = 0，反应商 Q 等于 βₙ°，故 ΔᵣG° = −RT ln βₙ°。比较两种金属时须选同一化学计量、温度、溶剂与标准态。",
    example: "把选择性换成可比较的能量",
    result: String.raw`\Delta\Delta_{\rm r}G^\circ=-RT\ln\!\left(\beta_{n,A}^\circ/\beta_{n,B}^\circ\right)`,
    interpretation:
      "若 298.15 K 时 A 和 B 的 log₁₀ βₙ° 分别为 7 和 6，取 R = 8.314 J mol⁻¹ K⁻¹，A 的标准反应自由能比 B 低 5.71 kJ mol⁻¹。滴定得到的条件常数还包含质子化、水解和离子强度等影响，比较时要报告这些实验条件。",
    refs: [
      ["IUPAC · 逐级与总形成常数", "https://goldbook.iupac.org/terms/view/F02485"],
      ["IUPAC · 标准平衡常数", "https://goldbook.iupac.org/terms/view/S05915"],
    ],
  },
  {
    id: "field",
    tag: "QUANTUM",
    name: "配体场",
    question: "配体的空间排列如何拆分一个 J 能级？",
    formula: String.raw`\phi(\mathbf r)=\sum_i\frac{q_i}{4\pi\varepsilon_0|\mathbf r-\mathbf R_i|},\quad \hat H_{\rm CF}=\sum_{k,q}B_k^q\hat O_k^q`,
    chemistry:
      "先将供体近似成位于 Rᵢ 的点电荷 qᵢ。它们产生电势 φ，单个电子感受到的势能是 −eφ。将势能展开为球谐函数，再投影到一个孤立的 J 多重态，角度依赖就可用 Stevens 算符表示。",
    math: "同一 4fⁿ 构型内，宇称要求偶数秩，单电子 l = 3 又使 k ≤ 6。去掉整体平移能量的 k = 0 项后，候选秩为 2、4、6，还须满足 k ≤ 2J 和局域点群对称性。比较 B 参数前要统一坐标轴与算符归一化。",
    example: "轴向场中，Ce³⁺ 的六个态如何分组？",
    result: String.raw`E_m=B_2^0\,[3m^2-J(J+1)]\qquad(\hbar=1)`,
    interpretation:
      "只保留二阶轴向项，以波数表示能量，设 B₂⁰ = +1 cm⁻¹。Ce³⁺ 的 J = 5/2，取 |m| = 1/2、3/2、5/2，依次得到 −8、−2、10 cm⁻¹，每组两态。相对基态的激发能为 6 和 18 cm⁻¹。若实验能级间距与此比例不符，可检查四阶项与较低对称性的影响。",
    refs: [
      ["Mantid · 晶体场展开与参数约定", "https://docs.mantidproject.org/v6.4.0/concepts/CrystalField.html"],
      ["Jensen & Mackintosh · Stevens 算符表", "https://www.fys.ku.dk/~jjensen/Book/Ebook.pdf#page=52"],
    ],
  },
  {
    id: "group",
    tag: "GROUP THEORY",
    name: "群论",
    question: "怎样用对称性判断哪种偏振能激发跃迁？",
    formula: String.raw`[\hat H,R(g)]=0\quad\Longrightarrow\quad \hat H=\bigoplus_{\Gamma}\hat H_\Gamma`,
    chemistry:
      "对称操作 g 在态空间中由 R(g) 表示。若每个操作都保持哈密顿量不变，就能按不可约表示分块。不同对称种类间无耦合，同一种类的多个副本仍可混合。对称性也能筛掉必为零的跃迁矩阵元。",
    math: (
      <>
        把末态的共轭表示、所选偏振的电偶极分量和初态表示做直积 Γ<sub>f</sub>* ⊗ Γ<sub>μ</sub> ⊗ Γ<sub>i</sub>
        。若分解中没有全对称表示，矩阵元在群平均下消失。包含全对称表示只意味着对称性允许，实际强度还取决于波函数。
      </>
    ),
    example: (
      <>
        以 C<sub>2v</sub> 点群中的 A₁ → B₁ 跃迁为例
      </>
    ),
    result: String.raw`\begin{aligned}
      x:&\quad B_1\otimes B_1\otimes A_1=A_1\\
      z:&\quad B_1\otimes A_1\otimes A_1=B_1
    \end{aligned}`,
    interpretation:
      "选 z 为二重轴，xz、yz 为镜面，故 x 属 B₁，z 属 A₁。在 E、C₂、σ(xz)、σ(yz) 下，B₁ 的特征标为 (1, −1, 1, −1)，逐项平方即全为 1。因此 x 偏振允许，z 偏振禁阻。可用取向单晶的偏振吸收谱检验。此处采用单值表示，含半整数角动量的电子态需考虑双群。",
    refs: [
      [
        "Fleming · C₂ᵥ 特征标与直积",
        "https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Quantum_Chemistry_with_Applications_in_Spectroscopy_%28Fleming%29/04%3A_The_Harmonic_Oscillator_and_Vibrational_Spectroscopy/4.05%3A_Group_Theory_Considerations",
      ],
    ],
  },
  {
    id: "angular",
    tag: "ANGULAR MOMENTUM",
    name: "角动量",
    question: "为什么有效磁矩与饱和磁矩不同？",
    formula: String.raw`g_J=1+\frac{J(J+1)+S(S+1)-L(L+1)}{2J(J+1)}\quad(J>0)`,
    chemistry:
      "在 LS 耦合近似中，各电子轨道角动量与自旋分别作矢量合成，得到 L 和 S，再耦合成 J。Hund 规则先取最大 S，再取最大允许 L。少于半满时基态取 |L−S|，多于半满时取 L+S，半满 4f⁷ 时 L = 0。",
    math: "取电子自旋 g 因子为 2，把轨道与自旋磁矩投影到总角动量上，得到 Landé 因子。弱场下自由离子的磁化率取决于热平均平方投影 ⟨m²⟩ = J(J+1)/3，而完全极化时只取最大投影 |m| = J。",
    example: "同一 Ce³⁺ 自由离子的两个读数",
    result: String.raw`\mu_{\rm eff}=g_J\sqrt{J(J+1)}\,\mu_B,\quad \mu_{\rm sat}=g_JJ\mu_B`,
    interpretation: (
      <>
        4f¹ 的基态项为 ²F₅/₂。代入 L = 3、S = 1/2、J = 5/2，得到 g<sub>J</sub> = 6/7。有效磁矩约 2.54 μ
        <sub>B</sub>，饱和磁矩约 2.14 μ<sub>B</sub>
        。前者可由居里区磁化率估算，后者需观察磁化强度随场趋于饱和。若晶体场限制了可占据的态，实测结果可能不同。
      </>
    ),
    refs: [
      ["NIST · LS 耦合", "https://physics.nist.gov/Pubs/AtSpec/node06.html"],
      ["NIST · Zeeman 效应与 Landé 因子", "https://physics.nist.gov/Pubs/AtSpec/AtSpec.PDF#page=14"],
    ],
  },
  {
    id: "selection",
    tag: "SPECTROSCOPY",
    name: "选择定则",
    question: "受禁阻的 4f–4f 跃迁为何仍能发光？",
    formula: String.raw`M_{fi}=\langle\psi_f|\hat{\boldsymbol\mu}\cdot\mathbf e|\psi_i\rangle,\quad S_{fi}\propto |M_{fi}|^2`,
    chemistry:
      "电偶极算符为奇宇称，偏振方向记为 e。同一 4fⁿ 构型的两个态宇称相同，因此在反演对称近似下电偶极矩阵元为零。奇宇称振动或非中心对称场可混入相反宇称态，另有磁偶极通道也能贡献强度。",
    math: "Judd–Ofelt 理论以秩 λ = 2、4、6 的有效张量描述诱导电偶极线强。每条跃迁对 Ω₂、Ω₄、Ω₆ 的权重由相应约化矩阵元的模平方决定。要同时拟合三个参数，系数矩阵至少须有三个线性独立的行。",
    example: "为什么只测 Eu³⁺ 的 612 nm 带不够？",
    result: String.raw`|J_f-J_i|\leq\lambda\leq J_f+J_i`,
    interpretation: (
      <>
        对 ⁵D₀ → ⁷F₂，J<sub>i</sub> = 0、J<sub>f</sub> = 2，三角条件将有效张量的秩限制为
        2。这条带在标准模型中只能约束 Ω₂。若想估计另外两项，可补测通往 ⁷F₄ 和 ⁷F₆
        的谱带，并在积分前校正背景与探测器响应，再处理频率、折射率和强度标定。
      </>
    ),
    refs: [
      ["NIST · 原子跃迁定则与线强", "https://physics.nist.gov/Pubs/AtSpec/node17.html"],
      ["Judd · 稀土离子强度理论", "https://doi.org/10.1103/PhysRev.127.750"],
      ["Eu³⁺ · 约化矩阵元与拟合实例", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11951096/"],
    ],
  },
];

export default function TheoryStudio() {
  const [active, setActive] = useState(0);
  const topic = topics[active];
  return (
    <div className="theory-studio">
      <div className="theory-nav" role="group" aria-label="无机化学主题" style={{ minWidth: 0 }}>
        {topics.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className={active === i ? "active" : ""}
            onClick={() => setActive(i)}
            aria-pressed={active === i}
            aria-controls="theory-panel"
          >
            <small>0{i + 1}</small>
            <b>{item.tag}</b>
            <span>{item.name}</span>
          </button>
        ))}
      </div>
      <article id="theory-panel" className="theory-content" aria-labelledby="theory-title">
        <span>{topic.tag}</span>
        <h3 id="theory-title" aria-live="polite">
          {topic.question}
        </h3>
        <Formula tex={topic.formula} />
        <div className="theory-columns">
          <div>
            <b>化学解释</b>
            <p>{topic.chemistry}</p>
          </div>
          <div>
            <b>数学骨架</b>
            <p>{topic.math}</p>
          </div>
        </div>
        <div style={{ position: "relative", zIndex: 1, marginTop: 24 }}>
          <h4 style={{ color: "var(--cyan)" }}>{topic.example}</h4>
          <Formula tex={topic.result} />
          <p style={{ color: "#b8c8d7", fontSize: 14, lineHeight: 1.85 }}>{topic.interpretation}</p>
          <div className="refs">
            {topic.refs.map(([title, href]) => (
              <a key={href} href={href} target="_blank" rel="noreferrer">
                {title}
              </a>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
