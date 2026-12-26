"use client";
import { useId, useRef, useState, useEffect } from "react";
import { rotate, edgesFor, models, type Geometry, type Vec3 } from "./geometry";

type ViewProps = ({ model: Geometry; atom?: never } | { atom: string; model?: never }) & {
  points: Vec3[];
  focus?: [number, number];
  bare?: boolean;
};
// Keep projections distinct in the opening view. Round SVG attributes so different
// browser and worker math libraries agree on the serialized coordinates.
const angles: Record<Geometry, [number, number]> = {
  tetra: [-0.2, 1.45],
  transition: [-0.62, 0.78],
  ln8: [-0.21, 1.18],
  ln9: [-0.34, 1.05],
  ln12: [-0.62, 0.79],
  actinide: [-0.22, 1.18],
};
const pixel = (v: number) => Number(v.toFixed(4));

export function Molecule({ model, atom: custom, points, focus, bare = false }: ViewProps) {
  const id = useId().replaceAll(":", "");
  const drag = useRef<{ id: number; x: number; y: number; rx: number; ry: number } | null>(null);
  const area = useRef<SVGSVGElement>(null);
  const [x0, y0] = model ? angles[model] : [-0.46, 0.62];
  const start = { x: x0, y: y0, zoom: 1 };
  const [view, setView] = useState(start);
  const [mesh, setMesh] = useState(true);
  const m = model ? models[model] : { name: "输入的配位壳层", color: "#ffd166" },
    scale = 154 * view.zoom;
  const center = custom
    ? custom
    : model === "transition" || model === "tetra"
      ? "M"
      : model === "actinide"
        ? "An³⁺"
        : "Ln³⁺";
  const pos = points.map((point, i) => {
    const [x, y, z] = rotate(point, view.x, view.y);
    return { i, x: pixel(250 + scale * x), y: pixel(210 - scale * y), z: pixel(z), r: pixel(17 + z * 3) };
  });
  const sorted = [...pos].sort((a, b) => a.z - b.z);
  const gradient = (name: string) => `url(#${id}-${name})`;
  function zoomBy(delta: number) {
    setView((v) => ({ ...v, zoom: Math.max(0.68, Math.min(1.19, v.zoom + delta)) }));
  }
  useEffect(() => {
    const svg = area.current;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoomBy(-e.deltaY * 0.001);
    }
    svg?.addEventListener("wheel", wheel, { passive: false });
    return () => svg?.removeEventListener("wheel", wheel);
  }, []);
  const atom = (p: (typeof pos)[number]) => {
    const selected = focus?.includes(p.i);
    return (
      <g key={p.i} opacity={p.z < 0 ? 0.81 : 1}>
        {selected && <circle cx={p.x} cy={p.y} r={p.r + 4} fill="none" stroke="#ffd166" strokeWidth="2.5" />}
        <circle cx={p.x} cy={p.y} r={p.r} fill={gradient(model === "ln9" && p.i >= 6 ? "cap" : "donor")} />
        {!bare && (
          <text x={p.x} y={p.y + 4.7} textAnchor="middle" fontWeight={750} fill="#032034" fontSize="14">
            {p.i + 1}
          </text>
        )}
      </g>
    );
  };
  return (
    <div className="molecule">
      <svg
        ref={area}
        viewBox="0 0 500 420"
        tabIndex={0}
        role="img"
        aria-label={m.name + "，按方向键或拖动旋转，用加减号缩放，Home 键复位"}
        onKeyDown={(e) => {
          const k = e.key;
          if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Home", "+", "=", "-"].includes(k)) return;
          e.preventDefault();
          if (k === "Home") setView(start);
          else if (k.length === 1) zoomBy(k === "-" ? -0.1 : 0.1);
          else
            setView((v) => ({
              ...v,
              x: v.x + (k === "ArrowUp" ? -0.13 : k === "ArrowDown" ? 0.13 : 0),
              y: v.y + (k === "ArrowLeft" ? -0.13 : k === "ArrowRight" ? 0.13 : 0),
            }));
        }}
        onPointerDown={(e) => {
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: view.x, ry: view.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          setView((v) => ({ ...v, x: d.rx + (e.clientY - d.y) * 0.01, y: d.ry + (e.clientX - d.x) * 0.01 }));
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <defs>
          {[
            ["donor", "#77ebff", "#08769c", "#063356"],
            ["cap", "#90ffd4", "#1d997e", "#124150"],
            ["metal", m.color, "#bc7729", "#512f20"],
          ].map(([name, base, dark, edge]) => (
            <radialGradient id={id + "-" + name} key={name} cx=".33" cy=".24" r=".8">
              <stop stopColor="#fff" />
              <stop offset=".26" stopColor={base} />
              <stop offset=".82" stopColor={dark} />
              <stop offset="1" stopColor={edge} />
            </radialGradient>
          ))}
          <radialGradient id={id + "-halo"}>
            <stop stopColor={m.color} stopOpacity=".32" />
            <stop offset="1" stopColor={m.color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="#8acce9" opacity=".28">
          <circle cx="250" cy="210" r={scale} strokeDasharray="3 6" />
          <ellipse
            cx="250"
            cy="210"
            rx={scale}
            ry={scale * 0.28}
            transform="rotate(-20 250 210)"
            opacity=".6"
          />
          <ellipse
            cx="250"
            cy="210"
            rx={scale * 0.43}
            ry={scale}
            transform="rotate(35 250 210)"
            opacity=".55"
          />
          <path d="M20 210H480M250 10V410" strokeDasharray="2 8" />
        </g>
        {model &&
          mesh &&
          edgesFor(points).map(({ i, j }) => (
            <line
              key={i + "-" + j}
              x1={pos[i].x}
              y1={pos[i].y}
              x2={pos[j].x}
              y2={pos[j].y}
              stroke="#85deff"
              strokeWidth="1.6"
              opacity={0.45 + 0.17 * (pos[i].z + pos[j].z)}
            />
          ))}
        {sorted.map((p) => (
          <line
            key={p.i}
            x1="250"
            y1="210"
            x2={p.x}
            y2={p.y}
            stroke={focus?.includes(p.i) ? "#ffd166" : "#b2e8ff"}
            strokeWidth={4 + p.z}
            opacity={0.52 + 0.28 * p.z}
          />
        ))}
        {focus && (
          <line
            x1={pos[focus[0]].x}
            y1={pos[focus[0]].y}
            x2={pos[focus[1]].x}
            y2={pos[focus[1]].y}
            stroke="#ffd166"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />
        )}
        {sorted.filter((p) => p.z < 0).map(atom)}
        <circle cx="250" cy="210" r="84" fill={gradient("halo")} />
        <circle cx="250" cy="210" r="35" fill={gradient("metal")} />
        <text x="250" y="217" textAnchor="middle" fontWeight="800" fontSize="21" fill="#191107">
          {center}
        </text>
        {sorted.filter((p) => p.z >= 0).map(atom)}
      </svg>
      <div className="view-tools">
        <span>拖动旋转 · 滚轮缩放</span>
        {model && (
          <button type="button" aria-pressed={mesh} onClick={() => setMesh(!mesh)}>
            显示棱线
          </button>
        )}
        <button type="button" aria-label="缩小模型" onClick={() => zoomBy(-0.1)}>
          −
        </button>
        <button type="button" aria-label="放大模型" onClick={() => zoomBy(0.1)}>
          ＋
        </button>
        <button type="button" onClick={() => setView(start)}>
          复位
        </button>
      </div>
    </div>
  );
}
