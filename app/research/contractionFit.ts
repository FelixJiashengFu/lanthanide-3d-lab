// x = Z - 57 is the 4f occupation of each trivalent ion, starting at La.
export function contractionFit(radii: readonly number[]) {
  const n = radii.length;
  const meanX = (n - 1) / 2;
  const meanY = radii.reduce((sum, r) => sum + r, 0) / n;
  const sxx = radii.reduce((sum, _, i) => sum + (i - meanX) ** 2, 0);
  const sxy = radii.reduce((sum, r, i) => sum + (i - meanX) * (r - meanY), 0);
  const syy = radii.reduce((sum, r) => sum + (r - meanY) ** 2, 0);
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const fitted = radii.map((_, i) => intercept + slope * i);
  const residuals = radii.map((r, i) => r - fitted[i]);
  const sse = residuals.reduce((sum, e) => sum + e ** 2, 0);
  return { slope, intercept, fitted, residuals, r2: 1 - sse / syy, rmse: Math.sqrt(sse / n) };
}
