# 知识库的结构与维护

知识地图的内容放在 [app/research/knowledge](../app/research/knowledge)，每个领域一个 JSON 文件。元素数据在 [app/research/elements.json](../app/research/elements.json)。改动内容不需要碰界面代码。

## 一个概念包含什么

| 字段 | 内容 |
| --- | --- |
| `question`、`core` | 一个具体问题和直接回答 |
| `body` | 2–4 段机理、量级与适用条件 |
| `formula`、`symbols` | KaTeX 公式和逐个符号的说明，可省略 |
| `example` | 代入真实数字的算例 |
| `pitfall`、`evidence` | 一个常见误解，以及能检验这个说法的实验或计算 |
| `prereq` | 前置概念的 id。全部概念连成有向无环图 |
| `lab` | 对应的站内实验锚点，可省略 |
| `terms`、`quiz`、`refs` | 术语、题目与来源 |

正文只用纯文本。Unicode 没有的上下标写成 `μ_{eff}`、`Cp^{ttt}`。

## 修改以后怎样检查

```sh
node scripts/knowledge-lint.mjs            # 全部领域
node scripts/knowledge-lint.mjs magnetism  # 单个领域
npm run test:models
```

检查器会渲染每条公式，并从输入量重新计算算例中的数字。每个概念在 [tests/knowledge-checks](../tests/knowledge-checks) 里至少有一条核对，格式如下。

```json
{ "concept": "effective-moment", "expr": "(4/3)*Math.sqrt(7.5*8.5)", "value": 10.65, "tol": 0.01, "note": "Dy³⁺ 有效磁矩" }
```

测试还会确认前置关系没有环、学习路线的先后符合前置关系、页面别处引用的概念名称与 JSON 一致。

检查器不联网，无法判断来源是否支持正文。新增或修改来源时，请打开原文核对数字，DOI 可用 `https://api.crossref.org/works/<doi>` 查题名、作者和年份。来源标签写成“第一作者姓 年份 · 中文说明”。

## 元素档案的数据来源

| 数据 | 来源 |
| --- | --- |
| 有效离子半径 | [Shannon 1976](https://doi.org/10.1107/S0567739476001551) |
| 电离能 | [NIST ASD](https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html)，部分数值为内插或半经验估算 |
| 标准电极电势 | [Bratsch 1989](https://doi.org/10.1063/1.555839)，Pm³⁺/Pm、Pr⁴⁺/Pr³⁺ 与 Tb⁴⁺/Tb³⁺ 为估算值 |
| 熔点、密度 | [PubChem](https://pubchem.ncbi.nlm.nih.gov/periodic-table/) |
| 大陆地壳平均含量 | [Rudnick 与 Gao 2003](https://doi.org/10.1016/B0-08-043751-6/03016-4) |
| 球粒陨石参考值 | [McDonough 与 Sun 1995](https://doi.org/10.1016/0009-2541(94)00140-4) |
| 发现史与命名 | [英国皇家化学会元素周期表](https://periodic-table.rsc.org/) |
