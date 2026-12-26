// First hydrolysis pK at 25 °C, extrapolated to I = 0.
// Klungness & Byrne (2000), doi:10.1016/S0277-5387(99)00332-0
export const hydrolysis = { La: 8.81, Nd: 8.18, Gd: 7.83, Lu: 7.27 };

export type Conditions = {
  ion: keyof typeof hydrolysis;
  metalUM: number;
  ratio: number;
  pKa: number;
  logBeta: number;
};

export const defaults: Conditions = { ion: "Gd", metalUM: 100, ratio: 1.2, pKa: 6.5, logBeta: 5.5 };

// Concentrations in mol/L, numerically equal to their ratios to c° = 1 M.
export function speciate({ ion, metalUM, ratio, pKa, logBeta }: Conditions, pH: number) {
  const m = metalUM * 1e-6;
  const l = m * ratio;
  const u = 10 ** (pKa - pH);
  const v = 10 ** (pH - hydrolysis[ion]);
  const d = ((1 + u) * (1 + v)) / 10 ** logBeta;
  const root = Math.sqrt((m - l) ** 2 + d * (2 * (m + l) + d));
  const complex = (2 * m * l) / (m + l + d + root);

  // For strong binding, subtracting complex from the limiting total loses precision.
  // Solve for the smaller uncomplexed pool directly, then add the stoichiometric excess.
  const remaining = (2 * d * Math.min(m, l)) / (root + d + Math.abs(m - l));
  const aqua = (remaining + Math.max(m - l, 0)) / (1 + v);
  const ligand = (remaining + Math.max(l - m, 0)) / (1 + u);
  return {
    pH,
    logConditional: -Math.log10(d),
    complex,
    aqua,
    hydroxo: aqua * v,
    ligand,
    protonated: ligand * u,
  };
}

export type Point = ReturnType<typeof speciate>;

export function sweep(conditions: Conditions) {
  return Array.from({ length: 181 }, (_, i) => speciate(conditions, 2 + i / 20));
}

export function curveCSV({ ion, metalUM, ratio, pKa, logBeta }: Conditions, points: Point[]) {
  const total = metalUM * 1e-6;
  const rows = points.map((p) =>
    [
      "simulated",
      ion,
      25,
      hydrolysis[ion],
      pKa,
      logBeta,
      total,
      total * ratio,
      p.pH,
      p.logConditional,
      p.aqua,
      p.hydroxo,
      p.complex,
      p.ligand,
      p.protonated,
    ].join(","),
  );
  return [
    "source,ion,T_C,pKh,pKa,log10_beta,M_total_mol_L,L_total_mol_L,pH,log10_beta_cond,M3_mol_L,MOH_mol_L,ML_mol_L,L_mol_L,HL_mol_L",
    ...rows,
  ].join("\r\n");
}
