// Single scattering, one equivalent shell. f = 1 Å, mean free path 8 Å, phase shift 0.
export type Shell = { count: number; radius: number; sigma2: number; amplitude: number };
export const reference: Shell = { count: 9, radius: 2.48, sigma2: 0.006, amplitude: 0.8 };
export function weightedSignal(k: number, { count, radius, sigma2, amplitude }: Shell) {
  return (
    ((amplitude * count) / radius ** 2) *
    Math.exp((-2 * radius) / 8 - 2 * sigma2 * k * k) *
    Math.sin(2 * k * radius)
  );
}
export function spectrum(shell: Shell, kMax: number) {
  const points = Array.from({ length: Math.round((kMax - 3) * 40) + 1 }, (_, i) => {
    const k = 3 + i / 40;
    return { k, model: weightedSignal(k, shell), base: weightedSignal(k, reference) };
  });
  return {
    points,
    resolution: Math.PI / (2 * (kMax - 3)),
    nInd: (2 * (kMax - 3) * 1.5) / Math.PI,
    rms: Math.sqrt(points.reduce((sum, p) => sum + (p.model - p.base) ** 2, 0) / points.length),
  };
}
