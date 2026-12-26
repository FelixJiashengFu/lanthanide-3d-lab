export const example = `Gd 1.00 1.00 1.00
O  3.30 1.00 1.00
O -1.30 1.00 1.00
O  1.00 3.30 1.00
O  1.00 -1.30 1.00
O  1.20 1.00 3.40
O  1.00 1.00 -1.40`;

export const maxDonors = 24;
const elements = new Set(
  (
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr " +
    "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu " +
    "Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr " +
    "Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og"
  ).split(" "),
);
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
type Atom = { symbol: string; x: number; y: number; z: number };
type Donor = Atom & { length: number; name: string };

// atan2 avoids the loss of precision of arccos near parallel and antiparallel vectors.
function angle(a: Donor, b: Donor) {
  const cross = Math.hypot(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  return (Math.atan2(cross, dot) * 180) / Math.PI;
}

export function analyzeCoordinates(text: string) {
  if (text.length > 4096) return { error: "超过 4096 个字符。请只保留中心金属和已选供体。" };
  const atoms: Atom[] = [];
  for (const [i, raw] of text.split(/\r\n?|\n/).entries()) {
    if (!raw.trim()) continue;
    if (atoms.length > maxDonors) return { error: `最多支持 ${maxDonors} 个供体。` };
    const [symbol, ...fields] = raw.trim().split(/\s+/);
    if (!elements.has(symbol) || fields.length !== 3) {
      return { error: `第 ${i + 1} 行需要规范的元素符号和三个坐标，例如 O 2.4 0 0。` };
    }
    if (fields.some((v) => !decimal.test(v) || Math.abs(Number(v)) > 1e5)) {
      return { error: `第 ${i + 1} 行坐标须为有限十进制数，绝对值不超过 100000 Å。` };
    }
    const [x, y, z] = fields.map(Number);
    if (atoms.some((a) => Math.hypot(x - a.x, y - a.y, z - a.z) < 1e-6)) {
      return { error: `第 ${i + 1} 行与前面的原子重合或间距小于 10⁻⁶ Å。` };
    }
    atoms.push({ symbol, x, y, z });
  }
  if (atoms.length < 3) return { error: "需要一个中心金属和至少两个供体，才能计算中心角。" };
  const [center, ...rest] = atoms;
  const donors = rest.map((a, i) => {
    const x = a.x - center.x,
      y = a.y - center.y,
      z = a.z - center.z;
    return { symbol: a.symbol, name: a.symbol + (i + 1), x, y, z, length: Math.hypot(x, y, z) };
  });
  let closest = { first: donors[0], second: donors[1], angle: Infinity };
  for (let i = 0; i < donors.length; i++) {
    for (let j = i + 1; j < donors.length; j++) {
      const theta = angle(donors[i], donors[j]);
      if (theta < closest.angle) closest = { first: donors[i], second: donors[j], angle: theta };
    }
  }
  const lengths = donors.map((d) => d.length);
  const mean = lengths.reduce((s, d) => s + d, 0) / lengths.length;
  const sd = Math.sqrt(lengths.reduce((s, d) => s + (d - mean) ** 2, 0) / lengths.length);
  return { center, donors, mean, sd, min: Math.min(...lengths), max: Math.max(...lengths), closest };
}
