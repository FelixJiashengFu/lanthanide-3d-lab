import { useState } from "react";
import data from "./elements.json" with { type: "json" };
import { Related } from "./Related";
import { Rich } from "./Rich";

type Element = (typeof data)[number];
type Key = "r6" | "r8" | "r9" | "i3" | "i4" | "e3" | "melting" | "density" | "crust" | "normalized";
type Property = {
  id: string;
  label: string;
  unit: string;
  keys: Key[];
  digits: number;
  log?: boolean;
  reading: string;
  concept: string;
};

const value = (e: Element, key: Key) =>
  key === "normalized" ? (e.crust && e.chondrite ? e.crust / e.chondrite : null) : (e[key] ?? null);

const properties: Property[] = [
  {
    id: "radius",
    label: "离子半径",
    unit: "Å",
    keys: ["r9", "r8", "r6"],
    digits: 3,
    reading: "三条线几乎平行。配位数从 6 增到 9，同一离子的有效半径增加约 0.17–0.19 Å，和整个系列的收缩量相当。",
    concept: "contraction",
  },
  {
    id: "i3",
    label: "第三电离能",
    unit: "eV",
    keys: ["i3"],
    digits: 2,
    reading: "Eu 和 Yb 处于峰顶，失去第三个电子要拆开 4f⁷ 或 4f¹⁴。紧随其后的 Gd 和 Lu 只需移走 5d 或 6s 电子，数值骤降。",
    concept: "ionization",
  },
  {
    id: "i4",
    label: "第四电离能",
    unit: "eV",
    keys: ["i4"],
    digits: 2,
    reading: "La 要拆开 5p⁶ 闭壳层，数值最高。Ce 最低，Pr 与 Tb 次之，正好对应能形成 +4 的三种元素。",
    concept: "tetravalent",
  },
  {
    id: "potential",
    label: "电极电势 Ln³⁺/Ln",
    unit: "V",
    keys: ["e3"],
    digits: 3,
    reading: "多数落在 −2.28 至 −2.38 V 的窄带里，还原性和镁相当。Eu 与 Yb 偏高，因为拆开 4f⁷ 与 4f¹⁴ 的第三电离能特别大，金属更不愿意变成三价离子。",
    concept: "potentials",
  },
  {
    id: "melting",
    label: "金属熔点",
    unit: "K",
    keys: ["melting"],
    digits: 0,
    reading: "熔点总体随原子序数升高，Eu 与 Yb 掉到约 1100 K。二价金属的内聚能明显低于三价金属。",
    concept: "metallurgy",
  },
  {
    id: "density",
    label: "金属密度",
    unit: "g cm⁻³",
    keys: ["density"],
    digits: 2,
    reading: "原子量增加而半径缩小，密度从 6.15 升到 9.84。Eu 与 Yb 的凹陷和熔点曲线一致，都来自二价金属态。",
    concept: "divalent",
  },
  {
    id: "crust",
    label: "地壳丰度",
    unit: "ppm",
    keys: ["crust"],
    digits: 2,
    log: true,
    reading: "纵轴为对数。锯齿来自奇偶规律，偶数 Z 的元素比两侧邻居丰富。Pm 没有稳定核素，所以曲线在此断开。",
    concept: "abundance",
  },
  {
    id: "normalized",
    label: "球粒陨石标准化",
    unit: "倍",
    keys: ["normalized"],
    digits: 1,
    log: true,
    reading: "地壳丰度逐一除以球粒陨石含量，锯齿消失。曲线左高右低，说明地壳富集轻稀土。Eu 比 Sm 与 Gd 的几何平均低约 12%，是轻微的负异常。",
    concept: "ree-pattern",
  },
];

const series = data.filter((e) => e.z >= 57);
const names: Partial<Record<Key, string>> = { r6: "CN 6", r8: "CN 8", r9: "CN 9" };
const x = (i: number) => 74 + i * 55;
const top = 24;
const bottom = 226;

function ticks(low: number, high: number, log?: boolean) {
  if (log) {
    const list = [];
    for (let p = Math.floor(Math.log10(low)); p <= Math.ceil(Math.log10(high)); p++)
      for (const m of [1, 3]) list.push(m * 10 ** p);
    return list.filter((t) => t >= low * 0.8 && t <= high * 1.25);
  }
  const raw = (high - low) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw)!;
  const list = [];
  for (let t = Math.ceil(low / step) * step; t <= high + step * 1e-6; t += step) list.push(t);
  return list;
}

type Props = { ion: number; onIon: (i: number) => void };
export default function Elements({ ion, onIon }: Props) {
  // Sc and Y have no 4f configuration, so the shared lanthanide index cannot hold them.
  const [outside, setOutside] = useState<string | null>(null);
  const [propertyId, setPropertyId] = useState("i3");
  const [hover, setHover] = useState<number | null>(null);
  const property = properties.find((p) => p.id === propertyId)!;
  const element = data.find((e) => e.symbol === outside) ?? series[ion];

  function pick(e: Element) {
    const i = series.indexOf(e);
    if (i < 0) return setOutside(e.symbol);
    setOutside(null);
    onIon(i);
  }

  const all = series.flatMap((e) => property.keys.map((k) => value(e, k))).filter((v) => v !== null);
  const f = property.log ? Math.log10 : (v: number) => v;
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const pad = (f(high) - f(low)) * 0.08;
  const y = (v: number) =>
    bottom - ((f(v) - f(low) + pad) / (f(high) - f(low) + 2 * pad)) * (bottom - top);
  const show = (v: number | null) => (v === null ? "无数据" : v.toFixed(property.digits).replace("-", "−"));
  const focus = hover ?? (outside ? null : ion);

  // Promethium has no abundance, which leaves a gap rather than an interpolated segment.
  const lines = property.keys.map((key) => ({
    key,
    path: series
      .map((e, i) => {
        const v = value(e, key);
        const gap = i === 0 || value(series[i - 1], key) === null;
        return v === null ? "" : `${gap ? "M" : "L"}${x(i)} ${y(v).toFixed(1)}`;
      })
      .join(""),
  }));

  return (
    <div className="elements">
      <div className="element-strip" role="group" aria-label="选择元素">
        {data.map((e) => (
          <button
            type="button"
            key={e.symbol}
            aria-pressed={e === element}
            aria-label={`${e.zh} ${e.symbol}，原子序数 ${e.z}`}
            onClick={() => pick(e)}
          >
            <small>{e.z}</small>
            <b>{e.symbol}</b>
            <span>{e.zh}</span>
          </button>
        ))}
      </div>

      <div className="element-sheet" aria-live="polite">
        <div>
          <h3>
            {element.zh} <span>{element.symbol}</span>
          </h3>
          <p className="element-trait">
            <Rich text={element.trait} />
          </p>
          <p>
            <b>用在哪里</b>　{element.use}
          </p>
          <p>
            <b>名字与发现</b>　名称来自{element.name}。{element.year} 年，{element.who}。
          </p>
          <Related ids={element.links} />
        </div>
        <dl>
          <Fact name="基态电子排布">{element.config}</Fact>
          <Fact name="三价水合离子颜色">{element.color}</Fact>
          <Fact name="天然核素">{element.isotopes}</Fact>
          <Fact name="有效半径 CN 6 / 8 / 9">
            {[element.r6, element.r8, element.r9].map((r) => r?.toFixed(3) ?? "无").join(" / ")} Å
          </Fact>
          <Fact name="电离能 I₁ / I₂ / I₃">
            {[element.i1, element.i2, element.i3].map((v) => v.toFixed(2)).join(" / ")} eV
          </Fact>
          <Fact name={`E°(${element.symbol}³⁺/${element.symbol})`}>
            {element.e3.toFixed(2).replace("-", "−")} V{element.symbol === "Pm" && "（估算）"}
          </Fact>
          {element.other && <Fact name="其他氧化态">{element.other}</Fact>}
          <Fact name="熔点与密度">
            {element.melting} K，{element.density.toFixed(2)} g cm⁻³
          </Fact>
          <Fact name="大陆地壳平均含量">{element.crust === null ? "几乎为零" : element.crust + " ppm"}</Fact>
        </dl>
      </div>

      <div className="element-trend">
        <label>
          比较整个系列
          <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}（{p.unit}）
              </option>
            ))}
          </select>
        </label>
        <p>{property.reading}</p>
        <Related ids={[property.concept]} />
        <div className="element-plot">
          <svg
            viewBox="0 0 900 262"
            role="img"
            aria-label={`${property.label}随原子序数的变化，数值见下方数据表`}
            fontSize="13"
            fill="#a7bed4"
            onPointerMove={(ev) => {
              const box = ev.currentTarget.getBoundingClientRect();
              const i = Math.round((((ev.clientX - box.left) / box.width) * 900 - 74) / 55);
              setHover(i >= 0 && i < series.length ? i : null);
            }}
            onPointerLeave={() => setHover(null)}
            onClick={() => hover !== null && pick(series[hover])}
          >
            {ticks(low, high, property.log).map((t) => (
              <g key={t}>
                <path d={`M58 ${y(t)}H858`} stroke="#20364d" />
                <text x="50" y={y(t) + 4} textAnchor="end">
                  {String(+t.toPrecision(3)).replace("-", "−")}
                </text>
              </g>
            ))}
            {focus !== null && <path d={`M${x(focus)} ${top - 8}V${bottom + 6}`} stroke="#5f7f9c" />}
            {lines.map(({ key, path }) => (
              <g key={key}>
                <path d={path} fill="none" stroke="#ffd166" strokeWidth="2" strokeLinejoin="round" />
                {series.map((e, i) => {
                  const v = value(e, key);
                  return (
                    v !== null && (
                      <circle
                        key={e.symbol}
                        cx={x(i)}
                        cy={y(v)}
                        r={i === focus ? 6 : 4}
                        fill={i === focus ? "#63e6ff" : "#ffd166"}
                        stroke="#060f1c"
                        strokeWidth="2"
                      />
                    )
                  );
                })}
                {names[key] && (
                  <text x="858" y={y(value(series[14], key)!) + 4}>
                    {names[key]}
                  </text>
                )}
              </g>
            ))}
            {series.map((e, i) => (
              <text key={e.symbol} x={x(i)} y="252" textAnchor="middle" fill={i === focus ? "#fff" : undefined}>
                {e.symbol}
              </text>
            ))}
          </svg>
        </div>
        <p className="element-readout">
          {focus === null ? (
            `${element.zh}不在镧系曲线上，数值见下表。`
          ) : (
            <>
              <b>
                {property.keys
                  .map((k) => (names[k] ? names[k] + "　" : "") + show(value(series[focus], k)))
                  .join("，")}{" "}
                {property.unit}
              </b>{" "}
              {series[focus].zh} {series[focus].symbol}
            </>
          )}
        </p>
      </div>

      <DataTable />
      <div className="refs">
        <span>数据来源</span>
        {sources.map(([label, href]) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
      </div>
    </div>
  );
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);

const columns: [string, (e: Element) => string | number][] = [
  ["元素", (e) => `${e.symbol} ${e.zh}`],
  ["Z", (e) => e.z],
  ["r CN6 / Å", (e) => e.r6?.toFixed(3) ?? ""],
  ["r CN8 / Å", (e) => e.r8?.toFixed(3) ?? ""],
  ["r CN9 / Å", (e) => e.r9?.toFixed(3) ?? ""],
  ["I₁ / eV", (e) => e.i1.toFixed(2)],
  ["I₂ / eV", (e) => e.i2.toFixed(2)],
  ["I₃ / eV", (e) => e.i3.toFixed(2)],
  ["I₄ / eV", (e) => e.i4.toFixed(2)],
  ["E°(3+/0) / V", (e) => e.e3],
  ["熔点 / K", (e) => e.melting],
  ["密度 / g cm⁻³", (e) => e.density.toFixed(2)],
  ["地壳 / ppm", (e) => e.crust ?? ""],
  ["球粒陨石 / ppm", (e) => e.chondrite ?? ""],
];

function DataTable() {
  const csv = [columns.map(([name]) => name), ...data.map((e) => columns.map(([, cell]) => cell(e)))]
    .map((row) => row.join(","))
    .join("\n");
  return (
    <details className="element-table">
      <summary>17 个稀土元素的完整数据表</summary>
      <div>
        <table>
          <thead>
            <tr>
              {columns.map(([name]) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((e) => (
              <tr key={e.symbol}>
                {columns.map(([name, cell], i) =>
                  i ? (
                    <td key={name}>{String(cell(e)).replace("-", "−")}</td>
                  ) : (
                    <th key={name} scope="row">
                      {cell(e)}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <a
        className="go-lab"
        download="ORBITAL-rare-earth-elements.csv"
        href={"data:text/csv;charset=utf-8," + encodeURIComponent("\ufeff" + csv)}
      >
        下载 CSV
      </a>
    </details>
  );
}

const sources = [
  ["Shannon 1976 · 有效离子半径", "https://doi.org/10.1107/S0567739476001551"],
  ["NIST ASD · 电离能", "https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html"],
  ["Bratsch 1989 · 标准电极电势", "https://doi.org/10.1063/1.555839"],
  ["PubChem · 熔点与密度", "https://pubchem.ncbi.nlm.nih.gov/periodic-table/"],
  ["Rudnick 2003 · 大陆地壳组成", "https://doi.org/10.1016/B0-08-043751-6/03016-4"],
  ["McDonough 1995 · 球粒陨石参考值", "https://doi.org/10.1016/0009-2541(94)00140-4"],
  ["RSC · 发现史与命名", "https://periodic-table.rsc.org/"],
];
