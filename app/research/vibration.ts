// Isolated stretch in the harmonic approximation, wavenumber reported as a magnitude.
export function stretch(force: number, oxygenMass: number) {
  const amu = 1.66053906892e-27; // kg
  const c = 2.99792458e10; // cm/s
  const reduced = (157 * oxygenMass) / (157 + oxygenMass);
  const frequency = Math.sqrt(Math.abs(force) / (reduced * amu)) / (2 * Math.PI * c);
  const energy = (deltaAngstrom: number) => 0.5 * force * (deltaAngstrom * 1e-10) ** 2 * 6.02214076e20;
  return { reduced, frequency, energy };
}
