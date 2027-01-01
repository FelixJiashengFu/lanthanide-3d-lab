# ORBITAL · 镧系配位的物理与数学

九个水分子怎样围绕一个镧系离子排列？一条吸收谱能分辨八配位和九配位吗？从可旋转的三维模型出发，调节参数，检查推导，再用实验可观测量检验解释。

**[下载离线网页版](https://github.com/FelixJiashengFu/lanthanide-3d-lab/releases/download/v0.3.0/lanthanide-3d-lab-v0.3.0-offline.html)**　·　[完整源码包](https://github.com/FelixJiashengFu/lanthanide-3d-lab/releases/download/v0.3.0/lanthanide-3d-lab-v0.3.0-source.zip)　·　[v0.3.0 发布说明与校验值](https://github.com/FelixJiashengFu/lanthanide-3d-lab/releases/tag/v0.3.0)

<a href="https://github.com/FelixJiashengFu/lanthanide-3d-lab#start-of-content" title="打开仓库后，点击右上角的 Star"><img src=".github/star-zh.svg" width="182" height="36" alt="在 GitHub 点星 · lanthanide-3d-lab"></a>

下载 HTML 后，用浏览器打开即可离线学习。需要完整引擎时，下载并解压源码包，按下方步骤安装。源码包也附有同一份离线网页。

![九配位三帽三棱柱与实验入口](docs/lab.jpg)

## 从知识地图学起

进入 `#atlas`，地图上有 11 个领域的 103 个概念。点开一个，金色标出要先学的，青色标出可以接着学的。每个概念从一个问题开始，配有机理、数字算例、常见误解、检验方法、自测题和来源。

![知识地图标出一个概念的前置与后续](docs/atlas.jpg)

- **搜索** 概念、术语或化合物，例如“天线效应”“SmI₂”“Judd”。
- **学习路线** 共 8 条，例如从矿石到永磁体、设计一个发光配合物、读懂一篇单分子磁体论文。
- **元素档案** `#elements` 收录钪、钇和 15 个镧系元素。可按半径、第三电离能、电极电势、熔点等性质比较整个系列，也可下载 CSV。
- **直达链接** 写成 `#k-` 加概念 id，例如 `#k-antenna`，可以发给同学或写进讲义。

算例中的数字由测试从输入量重新计算。正文由 AI 查阅文献后撰写，再由另一组 AI 核查一轮，部分文献只核对到摘要或题录。引用前请看原文，发现错误欢迎提 issue。增补方法见[知识库说明](docs/knowledge.md)。

## 先试 AI 引擎

选择顶部的 **AI 引擎** 或直接进入 `#ai`。先看九水合 Gd³⁺，将 Ln–O 距离从 2.45 Å 缩短到 2.42 Å，观察能量差。再换到氮化物晶体，比较 CHGNet 和 MACE-MP-0 的最低点。点击“全原子结构”可以拖动旋转，XYZ 和 CSV 可下载复核。

![水合离子能量扫描与完整 OrbMol 复算入口](docs/ai.png)

- **浏览器与离线 HTML** 内含 La–Lu 共 60 条能量曲线的轻量模型、完整引擎预计算点及两个曲线分析神经网络。无需 Python 或 API 密钥。
- **本机完整版** 用 [OrbMol](https://huggingface.co/Orbital-Materials/OrbMol) 计算水合簇，用 [CHGNet](https://chgnet.lbl.gov/) 和 [MACE-MP-0](https://github.com/ACEsuit/mace-foundations/releases/tag/mace_mp_0) 计算岩盐型 LnN。可以复算特定构型、下载逐原子力，或用本机 [Qwen3](https://huggingface.co/Qwen/Qwen3-0.6B) 解读实验摘要。已配置好的 Windows 目录可双击 `Start-ORBITAL.cmd`。

首次使用完整引擎需要 Node.js 22.13+、[uv](https://docs.astral.sh/uv/) 和联网安装。执行以下命令后，在终端给出的本机地址打开 `#ai`。已有本地 `qwen3:0.6b` 时可给最后一行加 `-- --start-ollama`。

```sh
npm ci
npm run ai:setup
npm run ai
```

详见[引擎安装、模型来源、适用范围和误差复核](docs/engines.md)。本机完整引擎返回机器学习势预测。固定形状的最低点不能决定溶液中哪种配位数更稳定。

## 六组交互实验

页面顶部有六个实验入口。地址末尾加上对应锚点可以直接进入实验。切换主题保留页面内输入，刷新会恢复默认值。

| 入口 | 可操作的模型 | 可以怎样验证 |
| --- | --- | --- |
| 配位几何 `#lab` | 旋转、选择供体对，调整错角、高宽比和排斥指数，粘贴笛卡尔坐标 | 核对中心角、键长分布和多面体匹配条件 |
| 结构测定 `#structure` | 比较两条单壳层 EXAFS 模拟谱，改变距离、配位数、振幅和无序 | 单晶 XRD 精修、标准样校正、AIMD 轨迹平均 |
| 离子磁性 `#magnetism` | 切换 La³⁺ 至 Lu³⁺，从 Hund 排布计算基态项、能级和热布居 | SQUID 磁化曲线、光谱能隙、态平均 CASSCF 与自旋–轨道耦合 |
| 发光寿命 `#lifetimes` | 波长换算、速率竞争、单指数回归、双组分残差、两列数据输入 | TRPL、仪器响应、积分球与同位素对照 |
| 溶液平衡 `#equilibria` | 调节 pH、配比和稳定常数，求解物料守恒与条件常数 | 电位滴定、物种模型比较、动力学捕获实验 |
| AI 引擎 `#ai` | 扫描八、九水合簇的 Ln–O 距离或 LnN 的晶格常数，切换全原子视图 | 对照预计算点、留出误差和完整引擎单点，导出 XYZ、CSV 或本机结果 JSON |

六组实验分别提供 CSV 导出。结构测定和发光寿命实验还可用浏览器神经网络反推模拟壳层参数、检查衰减形状。原来的周期表分区、收缩曲线、发射指纹、材料应用和配体齿数教学仍在下方。展开收缩曲线下的推导可查看 15 个 Shannon 六配位有效半径的线性拟合与残差。数学专题还可以改变键伸缩曲率，检查氧同位素替换与虚频。最后有九道综合题，还可以按领域选做 114 道概念题，每题附解析。

## 三个对照实验

1. **球面排斥和夹角优化是否等价？** 在八配位四方反棱柱中取错角 45°、指数 1。分别点击“定位最低能”和“定位最大间隔”。在步长 0.01 的扫描下，两种目标选出的高宽比约为 0.68 和 0.60。这里只沿一条形变路径搜索。
2. **谱完全重合是否意味着配位数唯一？** 在结构测定中点击“让两条曲线重合”。两套参数的 N × S₀² 同为 7.2，振幅相等。请展开推导，查看标准样和衍射证据能提供什么额外信息。
3. **单指数衰减如何复算？** 在发光寿命中选择“粘贴两列数据”，输入下方三行。强度每毫秒降为原来的四分之一，寿命为 1 / ln 4 ≈ 0.7213 ms。切换到双组分示例，检查残差是否连续同号。

```text
0 16
1 4
2 1
```

![单壳层 EXAFS 模型的参数和可观测量](docs/structure.jpg)

## 数据与使用边界

- 三维模型可拖动或用方向键旋转，加减键缩放，Home 键复位。在几何实验下方粘贴坐标时，第一行为中心原子，之后是 2–24 个已确定的供体。每行按 `元素 x y z` 填写，单位为 Å，不带 XYZ 文件头。程序保留相对键长，未做晶胞扩展、成键判断或晶体精修。
- 衰减数据每行两个数字，依次为时间（ms）和扣背景后的正强度，共 3–500 行。对数域等权回归便于检查单指数假设。低计数或仪器展宽显著时，需在原始计数域建模。
- 文献数据、可调教学参数与手动输入分开说明。磁学、散射、振动和溶液模型均有适用条件。浏览器先在本地分析输入。只有通过本机服务打开并主动点击计算或问答时，才会向同机进程发送所列参数、相对坐标或讲解摘要。项目没有连接实验仪器，也不执行 DFT、CASSCF 或 AIMD。参考文献链接需联网打开。
- 各节附原始来源，包括 [Shannon 半径](https://doi.org/10.1107/S0567739476001551)、[镧系水合离子 AIMD 与 XAS](https://doi.org/10.1021/acs.inorgchem.0c03438)、[Eu³⁺ 与 Sm³⁺ 光谱和磁学](https://doi.org/10.1039/D5TC02436F)、[时间分辨发光测量](https://doi.org/10.1515/pac-2013-0912)和[一级水解常数](https://doi.org/10.1016/S0277-5387(99)00332-0)。

## 本地运行和离线打包

需要 Node.js 22.13 或更高版本。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

也可以执行 `npm run offline`，直接用浏览器打开 `outputs/lanthanide-3d-lab.html`。此文件内嵌 React、KaTeX、公式字体和样式，无需额外服务器。

| 命令 | 检查内容 |
| --- | --- |
| `npm run test:models` | 原有数值测试、知识库结构与 1,122 条算例核对、AI 曲线分析、结构导出、60 条代理曲线与 1,200 个留出点 |
| `npm run typecheck` 与 `npm run lint` | TypeScript 与 ESLint |
| `npm test` | 生产构建、Worker 产物、服务端 HTML、公式标记和数值测试，需要支持 GNU 参数的 timeout |
| `python engine/test_lab.py --live` | 在已配置的引擎环境中验证本机接口、完整模型的能量、力及压力 |

项目采用 React、TypeScript、Vinext 和 Cloudflare Worker。计算与图表在 [app/research](app/research) 内，测试在 [tests](tests)。原始托管模板与可选数据库配置见 [部署说明](docs/hosting.md)。
