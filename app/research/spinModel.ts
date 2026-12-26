export const ions = [
  "La",
  "Ce",
  "Pr",
  "Nd",
  "Pm",
  "Sm",
  "Eu",
  "Gd",
  "Tb",
  "Dy",
  "Ho",
  "Er",
  "Tm",
  "Yb",
  "Lu",
] as const;

// CODATA 2022, rounded. Energies in both models are divided by k_B and given in K.
const muBOverKB = 0.671713815; // K/T
const molarFactor = 4.71425; // μ₀ N_A μ_B² / k_B in 10⁻⁶ m³ K mol⁻¹
const square = (j: number) => j * (j + 1);

/** Highest M_S, then highest M_L among those determinants, for one 4fⁿ subshell. */
export function groundTerm(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 14) throw new RangeError("4fⁿ 要求整数 0 ≤ n ≤ 14");
  const sublevels = Array.from({ length: 7 }, (_, i) => ({
    m: 3 - i,
    count: Number(i < n) + Number(i + 7 < n),
  }));
  const unpaired = Math.min(n, 14 - n);
  const S = unpaired / 2;
  const L = sublevels.reduce((sum, { m, count }) => sum + m * count, 0);
  const J = n > 7 ? L + S : Math.abs(L - S);
  const g = J === 0 ? null : 1 + (square(J) + square(S) - square(L)) / (2 * square(J));
  const mu = (g ?? 0) * Math.sqrt(square(J));
  return { symbol: ions[n], sublevels, unpaired, L, S, J, g, mu, letter: "SPDFGHI"[L] };
}

type Term = ReturnType<typeof groundTerm>;
type Level = { q: number; energy: number; degeneracy: number };

/** Sum over states, including the 2J+1 degeneracy only for unresolved multiplets. */
function populate(levels: Level[], temperature: number) {
  if (!(temperature > 0)) throw new RangeError("温度必须大于零");
  const minimum = Math.min(...levels.map((item) => item.energy));
  const shifted = levels.map(({ q, energy, degeneracy }) => ({
    q,
    delta: energy - minimum,
    weight: degeneracy * Math.exp((minimum - energy) / temperature),
  }));
  const partition = shifted.reduce((sum, item) => sum + item.weight, 0);
  return shifted.map(({ q, delta, weight }) => ({ q, delta, population: weight / partition }));
}

/** Spin–orbit energies of all J levels in one LS term. */
export function spinOrbit(term: Term, lambdaAbs: number, temperature: number) {
  const { L, S, J } = term;
  const lambda = J === L + S ? -lambdaAbs : lambdaAbs;
  const levels = Array.from({ length: 2 * Math.min(L, S) + 1 }, (_, i) => {
    const q = Math.abs(L - S) + i;
    return { q, energy: (lambda * (square(q) - square(L) - square(S))) / 2, degeneracy: 2 * q + 1 };
  });
  return populate(levels, temperature);
}

/** Ground J only. Electron convention μ_z = −g μ_B m. No higher-order Gd splitting. */
export function axialField(term: Term, b20: number, field: number, temperature: number) {
  const { L, J } = term;
  const g = term.g ?? 0;
  const b = L === 0 ? 0 : b20;
  const levels = Array.from({ length: 2 * J + 1 }, (_, i) => {
    const q = i - J;
    const energy = b * (3 * q * q - square(J)) + muBOverKB * g * field * q;
    return { q, energy, degeneracy: 1 };
  });
  const rows = populate(levels, temperature);
  const mean = field === 0 ? 0 : rows.reduce((sum, r) => sum + r.q * r.population, 0);
  const variance = rows.reduce((sum, r) => sum + (r.q - mean) ** 2 * r.population, 0);
  return {
    rows,
    moment: mean === 0 ? 0 : -g * mean,
    chiT: molarFactor * g * g * variance,
  };
}
