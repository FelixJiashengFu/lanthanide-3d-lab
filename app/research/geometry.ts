export type Vec3 = [number, number, number];
export type Geometry = "tetra" | "transition" | "ln8" | "ln9" | "ln12" | "actinide";

function unit([x, y, z]: Vec3): Vec3 {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}
const phi = (1 + Math.sqrt(5)) / 2;
const fixed: Record<"tetra" | "transition" | "ln12", Vec3[]> = {
  tetra: [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ],
  transition: [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
  ln12: [
    [0, 1, phi],
    [0, -1, phi],
    [0, 1, -phi],
    [0, -1, -phi],
    [1, phi, 0],
    [-1, phi, 0],
    [1, -phi, 0],
    [-1, -phi, 0],
    [phi, 0, 1],
    [-phi, 0, 1],
    [phi, 0, -1],
    [-phi, 0, -1],
  ],
};
export const models = {
  transition: {
    title: "过渡金属",
    name: "正八面体",
    en: "Octahedron",
    sym: "Oₕ",
    color: "#8cb4ff",
    note: "六个方向沿三条互相垂直的轴排列。实际 d 区配合物还要考虑配体场稳定化和 Jahn–Teller 畸变。",
  },
  ln8: {
    title: "镧系",
    name: "四方反棱柱",
    en: "Square antiprism",
    sym: "D₄d",
    color: "#ffd166",
    note: "两个正方形相互错开 45°。与上下对齐的四方棱柱相比，错开使相邻两层的最近供体彼此远离。",
  },
  ln9: {
    title: "镧系",
    name: "三帽三棱柱",
    en: "Tricapped trigonal prism",
    sym: "D₃h",
    color: "#ffd166",
    note: "六个供体组成三棱柱，另外三个沿矩形面的外法线加帽。浅绿色标出这三个帽位。",
  },
  ln12: {
    title: "镧系",
    name: "正二十面体",
    en: "Icosahedron",
    sym: "Iₕ",
    color: "#ffac69",
    note: "十二个顶点、三十条棱、二十个三角形面。这里用规则二十面体演示空间分布，实际十二配位结构也可采用其他多面体。",
  },
  actinide: {
    title: "锕系",
    name: "八配位示例",
    en: "Actinide example",
    sym: "D₄d",
    color: "#ff86af",
    note: "用另一种高宽比的四方反棱柱表示一种可能的 An³⁺ 环境。早期锕系 5f 轨道相对伸展，几何还取决于价态和共价作用。",
  },
  tetra: {
    title: "四配位",
    name: "正四面体",
    en: "Tetrahedron",
    sym: "T_d",
    color: "#ade9ce",
    note: "任意两个方向的点积都是 −1/3。四个供体形成六个相同的中心角，它们给出了检验程序的解析例子。",
  },
};
export const modelKeys = Object.keys(models) as Geometry[];

function ring(n: number, height: number, offset: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n + (offset * Math.PI) / 180;
    return unit([Math.cos(a), height, Math.sin(a)]);
  });
}
export function referenceHeight(key: Geometry) {
  return key === "ln9" ? 0.94 : key === "actinide" ? 0.65 : 0.7;
}
// h is half the vertical separation divided by the radius of a polygon, before normalization.
export function coordinates(key: Geometry, h = referenceHeight(key), angle = 45): Vec3[] {
  if (key === "ln9") return [...ring(3, h, 0), ...ring(3, -h, 0), ...ring(3, 0, 60)];
  if (key === "ln8" || key === "actinide") return [...ring(4, h, angle), ...ring(4, -h, 0)];
  return fixed[key].map(unit);
}
export function rotate([x, y, z]: Vec3, rx: number, ry: number): Vec3 {
  const cy = Math.cos(ry),
    sy = Math.sin(ry),
    cx = Math.cos(rx),
    sx = Math.sin(rx);
  const x1 = x * cy + z * sy,
    z1 = -x * sy + z * cy;
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}
export function pairsFor(points: Vec3[], power = 1) {
  return points.flatMap(([x, y, z], i) =>
    points.slice(i + 1).map(([a, b, c], j) => {
      const dot = x * a + y * b + z * c;
      const distance = Math.hypot(x - a, y - b, z - c);
      const angle = (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
      return { i, j: i + 1 + j, angle, distance, energy: distance ** -power };
    }),
  );
}
export function measure(points: Vec3[], power = 1) {
  const pairs = pairsFor(points, power);
  const closest = pairs.reduce((a, b) => (a.distance <= b.distance + 1e-12 ? a : b));
  return { pairs, closest, energy: pairs.reduce((s, d) => s + d.energy, 0) };
}
// Edges are visual guides between donors. In the prism the caps belong to rectangular faces.
export function edgesFor(points: Vec3[]) {
  return pairsFor(points).filter(({ i, j, distance }) => {
    if (points.length === 9) {
      if (j < 6) return i < 3 === j < 3 || j - i === 3;
      const k = j - 6;
      return i < 6 && (i % 3 === k || i % 3 === (k + 1) % 3);
    }
    if (points.length === 8) {
      if (i < 4 === j < 4) return j - i !== 2;
      // At zero twist there is only one prism edge per corner.
      if (Math.abs(points[0][2]) < 1e-9) return j === i + 4;
      return j === i + 4 || j === 4 + ((i + 1) % 4);
    }
    return points.length === 4 || distance < 1.45;
  });
}
export function heightScan(key: Geometry, power: number, twist: number) {
  return Array.from({ length: 121 }, (_, i) => {
    const h = (30 + i) / 100;
    const { energy, closest } = measure(coordinates(key, h, twist), power);
    return { h, energy, angle: closest.angle };
  });
}
