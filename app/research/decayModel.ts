// Exact SI values of h, c and the elementary charge.
const hcEvNm = (6.62607015e-34 * 299792458 * 1e9) / 1.602176634e-19;

export function photon(nm: number) {
  return { ev: hcEvNm / nm, wavenumber: 1e7 / nm };
}

export function channels(radiative: number, nonRadiative: number, sensitization: number) {
  const total = radiative + nonRadiative;
  const intrinsic = radiative / total;
  return { tauMs: 1000 / total, intrinsic, overall: sensitization * intrinsic };
}

// A fixed perturbation keeps the teaching dataset reproducible (including during SSR).
export function syntheticDecay(tauMs: number, mixed: boolean) {
  const perturb = [0, 1, -2, 1, 0, -1, 2, -1, -2, 1, 2, -1, 1];
  return perturb
    .map((noise, i) => {
      const u = i / 3;
      const slow = Math.exp(-u);
      const signal = mixed ? 0.45 * slow + 0.55 * Math.exp(-5 * u) : slow;
      return [Number((u * tauMs).toPrecision(6)), (1e4 * signal * (1 + noise * 0.01)).toFixed(2)].join(", ");
    })
    .join("\n");
}

export type DecayFit = {
  tauMs: number;
  standardError: number;
  rSquared: number;
  slope: number;
  points: { t: number; intensity: number; logI: number; predicted: number; residual: number }[];
};

export function decayCSV(fit: DecayFit, mode: string) {
  return [
    "source,time_ms,intensity,ln_intensity,fit_ln_intensity,log_residual,tau_ms,approx_se_ms,r_squared_ln",
    ...fit.points.map((p) =>
      [
        mode,
        p.t,
        p.intensity,
        p.logI,
        p.predicted,
        p.residual,
        fit.tauMs,
        fit.standardError,
        fit.rSquared,
      ].join(","),
    ),
  ].join("\r\n");
}

const numeric = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

export function fitDecay(raw: string): DecayFit | { error: string } {
  const rows: { t: number; intensity: number; logI: number }[] = [];
  for (const [i, line] of raw.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const cells = /[,，]/.test(line) ? line.split(/[,，]/).map((s) => s.trim()) : line.trim().split(/\s+/);
    if (cells.length !== 2 || !cells.every((c) => numeric.test(c) && Number.isFinite(Number(c)))) {
      return { error: `第 ${i + 1} 行需填入两个数，用逗号或空白分隔。` };
    }
    const [t, intensity] = cells.map(Number);
    if (t < 0 || (rows.length && t <= rows[rows.length - 1].t)) {
      return { error: `第 ${i + 1} 行时间应非负，且比上一行大。` };
    }
    if (intensity <= 0) return { error: `第 ${i + 1} 行强度无法取对数。请核查背景或使用原始计数拟合。` };
    rows.push({ t, intensity, logI: Math.log(intensity) });
    if (rows.length > 500) return { error: "本演示最多拟合 500 个时间点。" };
  }
  const n = rows.length;
  if (n < 3) return { error: "请至少输入 3 个数据点，才能估计回归误差。" };
  const meanT = rows.reduce((sum, p) => sum + p.t, 0) / n;
  const meanY = rows.reduce((sum, p) => sum + p.logI, 0) / n;
  const sxx = rows.reduce((sum, p) => sum + (p.t - meanT) ** 2, 0);
  const syy = rows.reduce((sum, p) => sum + (p.logI - meanY) ** 2, 0);
  const sxy = rows.reduce((sum, p) => sum + (p.t - meanT) * (p.logI - meanY), 0);
  const slope = sxy / sxx;
  if (!(slope < 0) || syy < 1e-24) return { error: "没有可辨认的下降趋势，请检查数据与拟合区间。" };

  const points = rows.map(({ t, intensity, logI }) => {
    const predicted = meanY + slope * (t - meanT);
    return { t, intensity, logI, predicted, residual: logI - predicted };
  });
  const sse = points.reduce((sum, p) => sum + p.residual ** 2, 0);
  const standardError = Math.sqrt(sse / (n - 2) / sxx) / slope ** 2;
  const tauMs = -1 / slope;
  const rSquared = 1 - sse / syy;
  if (![slope, tauMs, standardError, rSquared].every(Number.isFinite)) {
    return { error: "数据超出数值范围，请核对时间单位与量级。" };
  }
  return { points, slope, tauMs, rSquared, standardError };
}
