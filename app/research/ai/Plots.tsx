"use client";

import { useId, useRef, useState } from "react";
import { rotate, type Vec3 } from "../geometry";
import { domain, engineNames, type Job, type Site, type potential } from "./energy";

type Curve = ReturnType<typeof potential>;
const pixel = (v: number) => Number(v.toFixed(4));

export function EnergyPlot({
  job,
  curve,
  other,
  onPick,
}: {
  job: Job;
  curve: Curve;
  other?: Curve;
  onPick: (v: number) => void;
}) {
  const { min, max, symbol, step, unit } = domain(job.system);
  const values = [...curve.points, ...(other?.points ?? [])].flatMap((p) => [p.y, p.teacher ?? p.y]);
  const lower = Math.min(...values),
    upper = Math.max(...values);
  const left = 76,
    width = 534;
  const x = (v: number) => pixel(left + (width * (v - min)) / (max - min));
  const y = (v: number) => pixel(274 - (216 * (v - lower)) / (upper - lower || 1));
  const line = (s: Curve) => s.points.map((p) => [x(p.x), y(p.y)].join(",")).join(" ");
  const id = useId().replaceAll(":", "") + "-energy";
  const current = x(job.distance);
  const secondary = job.engine === "mace" ? "CHGNet" : "MACE-MP-0";
  return (
    <>
      <svg
        className="ai-plot"
        viewBox="0 0 644 333"
        role="img"
        aria-label={
          engineNames[job.engine] +
          " 代理的相对能量扫描，选中距离 " +
          job.distance.toFixed(3) +
          " 埃。用滑块也能选择距离。"
        }
        fill="#b3c9da"
        fontSize="15"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - box.left) * 644) / box.width;
          const i = Math.max(0, Math.min(100, Math.round((100 * (px - left)) / width)));
          onPick(Number((min + i * step).toFixed(3)));
        }}
      >
        <defs>
          <linearGradient id={id} x2="0%" y2="100%">
            <stop stopColor="#56daff" stopOpacity=".21" />
            <stop offset="1" stopColor="#56daff" stopOpacity=".025" />
          </linearGradient>
        </defs>
        <text x={left} y="22">
          ΔE / {unit}
        </text>
        <text x="609" y="22" fill="#ffd166" textAnchor="end">
          {symbol} = {job.distance.toFixed(3)} Å
        </text>
        {[0, 1, 2, 3, 4].map((i) => {
          const v = lower + ((upper - lower) * i) / 4;
          return (
            <g key={i}>
              <line x1={left} x2="610" y1={y(v)} y2={y(v)} stroke="#24415b" />
              <text x={left - 10} y={y(v) + 5} textAnchor="end">
                {v.toFixed(2)}
              </text>
            </g>
          );
        })}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const v = min + (i * (max - min)) / 5;
          return (
            <g key={i}>
              <line x1={x(v)} x2={x(v)} y1="48" y2="282" stroke="#21394f" />
              <text x={x(v)} y="301" textAnchor="middle">
                {v.toFixed(2)}
              </text>
            </g>
          );
        })}
        <text x="343" y="329" textAnchor="middle">
          {job.system === "nitride" ? "晶格常数 a" : "Ln–O 距离 R"} / Å
        </text>
        <line x1={left} x2="610" y1={y(0)} y2={y(0)} stroke="#bac9db" strokeDasharray="3 6" />
        <polygon points={left + ",280 " + line(curve) + " 610,280"} fill={"url(#" + id + ")"} />
        {other && (
          <polyline
            points={line(other)}
            fill="none"
            stroke="#d1a6ff"
            strokeWidth="2.4"
            strokeDasharray="7 5"
          />
        )}
        <polyline points={line(curve)} fill="none" stroke="#63e6ff" strokeWidth="2.8" />
        {curve.points.map((p) =>
          p.teacher === undefined ? null : (
            <circle
              key={p.x}
              cx={x(p.x)}
              cy={y(p.teacher)}
              r="3.4"
              fill="#0c2437"
              stroke="#aaf4ff"
              strokeWidth="1.7"
            >
              <title>
                {engineNames[job.engine]} · {p.x.toFixed(3)} Å · {p.teacher.toFixed(5)} {unit}
              </title>
            </circle>
          ),
        )}
        <line x1={current} x2={current} y1="43" y2="282" stroke="#ffd166" strokeDasharray="5 4" />
        <circle cx={current} cy={y(curve.delta)} r="6.8" stroke="#091523" strokeWidth="2" fill="#ffd166" />
        {other && <circle cx={current} cy={y(other.delta)} r="4" fill="#d1a6ff" />}
      </svg>
      <div className="ai-legend">
        <span>● {engineNames[job.engine]} 预计算</span>
        <span>━ 浏览器代理</span>
        {other && <span className="alt">┄ {secondary} 代理</span>}
        <span className="selected">● 当前值</span>
      </div>
    </>
  );
}

const colors = {
  Ln: ["#ffdb84", "#b96c18", "#492708"],
  N: ["#93aaff", "#3c5dde", "#112864"],
  O: ["#ffaaa1", "#ec6859", "#772838"],
  H: ["#f9fdff", "#bfd1e2", "#59718b"],
};

// Apply one rigid rotation to all atoms, bonds and cell edges before depth sorting.
export function SiteView({
  job,
  sites,
  forces,
}: {
  job: { system: Job["system"] | "water-shell"; ion: string; distance: number };
  sites: Site[];
  forces?: Vec3[];
}) {
  const id = useId().replaceAll(":", "") + "-atoms";
  const solid = job.system === "nitride";
  const origin = solid ? job.distance / 2 : 0;
  const initial = solid
    ? { rx: -0.21, ry: 1.134 }
    : job.system === "water-shell"
      ? { rx: -0.56, ry: 0.76 }
      : job.system === "aqua9"
        ? { rx: 0.31, ry: 0 }
        : { rx: -0.19, ry: 1.728 };
  const [view, setView] = useState(initial);
  const [showForces, setShowForces] = useState(true);
  const largest = !solid && forces ? Math.max(...forces.map((f) => Math.hypot(...f))) : 0;
  const arrows = showForces && largest > 1e-4 && forces?.length === sites.length;
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const zoom = solid ? 31 : arrows ? 34 : job.system === "water-shell" ? 40 : 45;
  // Repeat periodic boundary sites just for display of the entire conventional cell.
  const display: Site[] = solid
    ? Array.from({ length: 27 }, (_, i) => {
        const ijk = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)];
        return {
          element: ijk.reduce((a, b) => a + b) % 2 ? "N" : job.ion,
          xyz: ijk.map((v) => v * origin) as Vec3,
        };
      })
    : sites;
  const atoms = display.map(({ element, xyz }, i) => {
    const [x, y, z] = rotate(xyz.map((v) => v - origin) as Vec3, view.rx, view.ry);
    const symbol = element === job.ion ? "Ln" : (element as "O" | "H" | "N");
    const r = symbol === "H" ? 7 : symbol === "Ln" ? (solid ? 15 : 24) : 12;
    return { i, x: pixel(320 + x * zoom), y: pixel(170 - y * zoom), z: pixel(z), symbol, r, element };
  });
  const edges: [number, number][] = [];
  if (solid) {
    for (let i = 0; i < 27; i++) {
      for (const d of [1, 3, 9]) if (Math.floor(i / d) % 3 !== 2) edges.push([i, i + d]);
    }
  } else {
    for (let i = 1; i < atoms.length; i += 3) edges.push([0, i], [i, i + 1], [i, i + 2]);
  }
  const layers = [
    ...atoms.map(({ x, y, z, symbol, r, i, element }) => ({
      z,
      node: (
        <g key={"a" + i}>
          <circle cx={x} cy={y} r={r} fill={"url(#" + id + symbol + ")"}>
            <title>
              {element +
                (arrows && forces ? " · |F| = " + Math.hypot(...forces[i]).toFixed(4) + " eV/Å" : "")}
            </title>
          </circle>
          {symbol === "Ln" && (
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontWeight="700"
              fill="#2d1904"
              fontSize={solid ? "13" : "18"}
            >
              {element}
            </text>
          )}
        </g>
      ),
    })),
    ...edges.map(([i, j]) => {
      const p = atoms[i],
        q = atoms[j];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      const ux = d ? (q.x - p.x) / d : 0,
        uy = d ? (q.y - p.y) / d : 0;
      const link = !solid && i !== 0;
      return {
        z: (p.z + q.z) / 2,
        node:
          d <= p.r + q.r ? null : (
            <line
              key={i + "-" + j}
              x1={p.x + ux * p.r}
              x2={q.x - ux * q.r}
              y1={p.y + uy * p.r}
              y2={q.y - uy * q.r}
              stroke={link ? "#e4f0fb" : "#82c2e4"}
              strokeWidth={link ? 4 : solid ? 1.7 : 2.8}
              opacity={link ? 0.86 : 0.55}
              strokeDasharray={solid || link ? undefined : "5 3"}
            />
          ),
      };
    }),
  ];
  return (
    <>
      <svg
        className="ai-sites"
        viewBox="105 0 430 340"
        role="img"
        tabIndex={0}
        aria-label={(solid ? "岩盐型晶胞" : "完整水合簇") + "，拖动或用方向键旋转，Home 复位"}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, ...view };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) setView({ rx: d.rx - (e.clientY - d.y) * 0.012, ry: d.ry + (e.clientX - d.x) * 0.012 });
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
          e.preventDefault();
          const { key } = e;
          setView((v) =>
            key === "Home"
              ? initial
              : {
                  rx: v.rx + (key === "ArrowUp" ? 0.12 : key === "ArrowDown" ? -0.12 : 0),
                  ry: v.ry + (key === "ArrowLeft" ? -0.12 : key === "ArrowRight" ? 0.12 : 0),
                },
          );
        }}
      >
        <defs>
          <marker
            id={id + "-tip"}
            orient="auto"
            markerUnits="userSpaceOnUse"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            viewBox="0 0 8 8"
          >
            <path d="M0 0L8 4L0 8L2 4Z" fill="#60f6d0" />
          </marker>
          {Object.entries(colors).map(([key, [a, b, c]]) => (
            <radialGradient key={key} id={id + key} cx=".31" cy=".24" r=".81">
              <stop stopColor="#fff" />
              <stop offset=".26" stopColor={a} />
              <stop offset=".8" stopColor={b} />
              <stop offset="1" stopColor={c} />
            </radialGradient>
          ))}
        </defs>
        {layers.sort((a, b) => a.z - b.z).map((v) => v.node)}
        {arrows && forces && (
          <g aria-label="当前结构的 OrbMol 原子力投影" className="ai-vectors">
            {forces.map((force, i) => {
              const [fx, fy] = rotate(force, view.rx, view.ry);
              const { x, y, r } = atoms[i];
              const length = Math.hypot(fx, fy);
              const scale = 29 / largest;
              if (length * scale < 5) return null;
              const x0 = x + (fx / length) * (r + 1),
                y0 = y - (fy / length) * (r + 1);
              return (
                <line
                  key={i}
                  x1={pixel(x0)}
                  y1={pixel(y0)}
                  x2={pixel(x0 + fx * scale)}
                  y2={pixel(y0 - fy * scale)}
                  stroke="#60f6d0"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  markerEnd={"url(#" + id + "-tip)"}
                />
              );
            })}
          </g>
        )}
      </svg>
      <div className="ai-legend">
        <span className="selected">● {job.ion}</span>
        {solid ? (
          <span className="alt">● N</span>
        ) : (
          <>
            <span className="oxygen">● O</span>
            <span className="hydrogen">● H</span>
          </>
        )}
        {largest > 1e-4 && (
          <button type="button" aria-pressed={showForces} onClick={() => setShowForces(!showForces)}>
            {showForces ? "隐藏原子力" : "显示原子力"}
          </button>
        )}
        <button type="button" onClick={() => setView(initial)}>
          复位视角
        </button>
      </div>
      {arrows && (
        <span className="ai-force-key">
          绿色箭头为力的屏幕投影，按本帧最大力 {largest.toFixed(3)} eV/Å 缩放。过短的投影省略。
        </span>
      )}
    </>
  );
}
