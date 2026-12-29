import type { Shell } from "../scattering";
import type { DecayFit } from "../decayModel";
import { decayShape, inverseShell, spectralMae } from "./signals";

export function SpectrumAI({ points, shell }: { points: { k: number; model: number }[]; shell: Shell }) {
  const guess = inverseShell(points);
  const rows = [
    ["壳层距离 R / Å", guess.radius, shell.radius, 3],
    ["振幅乘积 N × S₀²", guess.product, shell.count * shell.amplitude, 2],
    ["均方位移 σ² / Å²", guess.sigma2, shell.sigma2, 5],
  ] as const;
  return (
    <details className="signal-ai">
      <summary>AI 反推壳层参数 · 估计 R 为 {guess.radius.toFixed(3)} Å</summary>
      <p>
        这个小型神经网络只读取蓝色曲线的 41
        个采样值。试试让两条谱重合，再比较预测的振幅乘积。单壳层模型没有足够的信息把 N 和 S₀² 分开。
      </p>
      <div className="ai-table">
        <table>
          <caption>当前模拟谱 · 浏览器推理</caption>
          <thead>
            <tr>
              <th>参数</th>
              <th>AI 估计</th>
              <th>滑块设定</th>
              <th>验证 MAE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([key, prediction, actual, precision], i) => (
              <tr key={key}>
                <th scope="row">{key}</th>
                <td>{prediction.toFixed(precision)}</td>
                <td>{actual.toFixed(precision)}</td>
                <td>{spectralMae[i].toPrecision(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        神经网络用 32,000 条合成谱训练，另用 4,000 条计算平均绝对误差（MAE）。为统一输入，只用 k = 3–7 Å⁻¹
        的区间。误差针对本页无噪声单壳层公式，不能用来评价真实 EXAFS 拟合。
      </p>
    </details>
  );
}

export function DecayAI({ fit }: { fit: DecayFit }) {
  const result = decayShape(fit);
  return (
    <details className="signal-ai">
      <summary>AI 检查衰减形状 · {result.label ?? "输入超出范围"}</summary>
      {result.score === undefined ? (
        <p>{result.reason}</p>
      ) : (
        <p>
          双组分得分 <b>{result.score.toFixed(3)}</b>。低于 0.2 和高于 0.8
          时分别提示单指数和双组分形状。得分只反映与模拟曲线的相似性，不能证明有几个发光中心。
        </p>
      )}
      <p>
        神经网络只读取 13 个相对时刻的对数强度和端点连线之差。训练使用 24,000
        条带噪声的模拟曲线，双组分的寿命比为
        2.5–8。真实数据中的背景、仪器展宽和接近的寿命都可能误导模型。请对照上图的残差。
      </p>
    </details>
  );
}
