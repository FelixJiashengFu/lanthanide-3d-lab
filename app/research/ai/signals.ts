import signals from "./signals.json" with { type: "json" };
import type { DecayFit } from "../decayModel";

type Layer = { weights: number[][]; bias: number[] };
// PyTorch Linear stores output-by-input weights. Match the two hidden tanh layers
// in engine/train_signals.py; no inference package or model download is required.
function forward(inputs: number[], layers: Layer[]) {
  let state = inputs;
  for (const [i, { weights, bias }] of layers.entries()) {
    state = weights.map((weightsForNode, j) => {
      const value = weightsForNode.reduce((s, w, k) => s + state[k] * w, bias[j]);
      return i < layers.length - 1 ? Math.tanh(value) : value;
    });
  }
  if (!state.every(Number.isFinite)) throw new RangeError("无法对这一组输入推理。");
  return state;
}

export const spectralMae = signals.exafs.mae;
export function inverseShell(points: { k: number; model: number }[]) {
  const features = Array.from({ length: 41 }, (_, i) => {
    const p = points[i * 4];
    if (!p || Math.abs(p.k - 3 - i / 10) > 1e-8) throw new RangeError("谱线采样网格不匹配。");
    return p.model;
  });
  const [r, a, s] = forward(features, signals.exafs.layers);
  return { radius: r * 0.3 + 2.5, product: a * 3.2 + 6.8, sigma2: s * 0.0075 + 0.0085 };
}

export function decayShape(fit: DecayFit) {
  const p = fit.points,
    last = p[p.length - 1];
  const span = last.t - p[0].t,
    drop = p[0].logI - last.logI;
  if (p.length < 13 || p.some((v, i) => i > 0 && v.t - p[i - 1].t > span / 10)) {
    return { reason: "需要至少 13 个点，最大采样间隔不超过时间窗的 10%。单指数回归仍可单独使用。" };
  }
  if (drop < 1.8 || drop > 7.6 || p.some((v, i) => i > 0 && v.logI - p[i - 1].logI > 0.15)) {
    return { reason: "衰减范围或局部上升幅度超出训练示例，暂不判断曲线形状。" };
  }
  // Interpolate log intensity onto the same 13 fractional times used in training.
  // Subtract the endpoint chord to remove scale and a linear trend.
  let j = 1;
  const features = Array.from({ length: 11 }, (_, i) => {
    const u = (i + 1) / 12;
    const t = p[0].t + span * u;
    while (j < p.length - 1 && p[j].t < t) j++;
    const a = p[j - 1],
      b = p[j];
    const v = a.logI + (b.logI - a.logI) * ((t - a.t) / (b.t - a.t));
    return v - p[0].logI + drop * u;
  });
  if (features.some((v) => !Number.isFinite(v) || v > 0.16 || v < -1.55)) {
    return { reason: "曲率超出教学模型的适用范围，请检查背景和仪器响应。" };
  }
  const score = 1 / (1 + Math.exp(-forward(features, signals.decay.layers)[0]));
  return {
    score,
    label: score < 0.2 ? "更像单指数" : score > 0.8 ? "更像双组分" : "两种形状难区分",
  };
}
