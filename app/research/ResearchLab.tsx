"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { type Geometry, coordinates, models, measure } from "./geometry";
import { Molecule } from "./Molecule";
import Coordinates from "./Coordinates";
import GeometryLab from "./GeometryLab";
import Structure from "./Structure";
import Magnetism from "./Magnetism";
import Luminescence from "./Luminescence";
import Equilibrium from "./Equilibrium";
import { LocalProvider } from "./ai/Local";
import { related } from "./knowledge/names";
import { Related } from "./Related";
import type { Pose } from "./ai/energy";

// https://react.dev/reference/react/lazy — defer the energy weights, then keep inputs mounted.
const EngineLab = lazy(() => import("./ai/EngineLab"));

type Selection = { model: Geometry; onSelect: (value: Geometry) => void };
const topics = [
  { id: "lab", title: "配位几何", method: "球面优化" },
  { id: "structure", title: "结构测定", method: "XRD · EXAFS · AIMD" },
  { id: "magnetism", title: "离子磁性", method: "能级 · SQUID · CASSCF" },
  { id: "lifetimes", title: "发光寿命", method: "TRPL · 寿命拟合" },
  { id: "equilibria", title: "溶液平衡", method: "滴定 · 物种分布" },
  { id: "ai", title: "AI 引擎", method: "分子 · 晶体 · 能量" },
];

export function Introduction({ model, onSelect }: Selection) {
  const points = coordinates(model);
  return (
    <>
      <nav aria-label="页面章节">
        <a className="brand" href="#top">
          <span className="brand-orbit">f</span>
          <b>ORBITAL</b>
          <em>镧系配位化学实验室</em>
        </a>
        <div className="navlinks">
          <a href="#lab">3D 实验</a>
          <a href="#ai">AI 引擎</a>
          <a href="#structure">研究方法</a>
          <a href="#atlas">知识地图</a>
          <a href="#elements">元素档案</a>
          <a href="#trend">镧系收缩</a>
          <a href="#spectra">光谱</a>
          <a href="#inorganic">无机化学</a>
          <a href="#math">数学</a>
        </div>
        <select
          aria-label="跳转到章节"
          className="mobile-index"
          value=""
          onChange={(e) => {
            const id = e.target.value;
            if (!id) return;
            if (window.location.hash === "#" + id) document.getElementById(id)?.scrollIntoView();
            else window.location.hash = id;
          }}
        >
          <option disabled value="">
            目录
          </option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
          <option value="blocks">元素分区</option>
          <option value="trend">镧系收缩</option>
          <option value="elements">元素档案</option>
          <option value="compare">高配位</option>
          <option value="spectra">光谱指纹</option>
          <option value="applications">材料应用</option>
          <option value="deeper">能级层次</option>
          <option value="inorganic">无机化学</option>
          <option value="math">数学原理</option>
          <option value="atlas">知识地图</option>
          <option value="quiz">随堂测验</option>
          <option value="sources">参考资料</option>
        </select>
        <a className="quiz-link" href="#quiz">
          随堂测验 ↗
        </a>
      </nav>
      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow">4f SERIES　/　La — Lu</div>
          <h1>
            镧系配位的
            <br />
            <span>物理与数学</span>
          </h1>
          <p>
            九个水分子如何围绕镧系离子排列？转动三维结构，量出供体夹角，再看衍射和吸收光谱能给出哪些证据。
          </p>
          <div className="hero-actions">
            <a href="#lab" className="start">
              进入 3D 实验 <span>↓</span>
            </a>
            <a href="#structure">
              模拟吸收谱 <span>↗</span>
            </a>
            <a href="#ai" className="hero-ai">
              AI 能量扫描 <span>↗</span>
            </a>
            <a
              href="https://github.com/FelixJiashengFu/lanthanide-3d-lab"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="在 GitHub 上给 ORBITAL 点星"
            >
              <span aria-hidden="true">★</span> GitHub 点星
            </a>
          </div>
        </div>
        <div className="exhibit">
          <div className="geo-label">
            <b>{models[model].name}</b>
            <span>
              CN {points.length}　/　{models[model].sym}
            </span>
          </div>
          <Molecule key={model} model={model} points={points} bare />
          <div className="exhibit-foot">
            <div>
              {(["ln8", "ln9", "ln12"] as const).map((k) => (
                <button key={k} aria-pressed={model === k} onClick={() => onSelect(k)}>
                  CN {coordinates(k).length}
                </button>
              ))}
            </div>
            <span>
              最小夹角 <b>{measure(points).closest.angle.toFixed(2)}°</b>
            </span>
          </div>
        </div>
      </section>
    </>
  );
}

type WorkbenchProps = Selection & {
  ion: number;
  selectIon: (i: number) => void;
  emitter: number;
  selectEmitter: (i: number) => void;
};
export function ResearchLab({ model, onSelect, ion, selectIon, emitter, selectEmitter }: WorkbenchProps) {
  const [{ active, aiVisited }, setTopic] = useState({ active: "lab", aiVisited: false });
  function setActive(id: string) {
    setTopic((old) => ({ active: id, aiVisited: old.aiVisited || id === "ai" }));
  }
  const [transfer, setTransfer] = useState<{ pose?: Pose; revision: number }>({ revision: 0 });
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (topics.some((t) => t.id === hash)) setActive(hash);
    };
    sync();
    // The router can reset scroll on reload after the browser has followed the fragment.
    const fragment = window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      if (fragment && window.scrollY === 0 && window.location.hash.slice(1) === fragment) {
        document.getElementById(fragment)?.scrollIntoView({ behavior: "instant" });
      }
    });
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  return (
    <section className="section research" aria-label="研究实验室">
      <div className="section-head">
        <div>
          <span>01 · INTERACTIVE LABS</span>
          <h2>从模型到测量</h2>
        </div>
        <p>选择研究问题，调参数看结果，再展开推导和实验步骤。切换主题会保留输入，长公式可横向滑动。</p>
      </div>
      <LocalProvider>
        <div className="research-deck">
          <div className="topic-links" aria-label="选择实验">
            {topics.map((t, i) => (
              <a
                id={t.id}
                key={t.id}
                href={"#" + t.id}
                aria-current={t.id === active ? "location" : undefined}
                onClick={() => setActive(t.id)}
              >
                <span>0{i + 1}</span>
                <b>{t.title}</b>
                <small>{t.method}</small>
              </a>
            ))}
          </div>
          <div className="study geo" hidden={active !== "lab"}>
            <GeometryLab
              key={model}
              model={model}
              onSelect={onSelect}
              onTransfer={(pose) => {
                setTransfer((old) => ({ pose, revision: old.revision + 1 }));
                setActive("ai");
              }}
            />
            <Coordinates />
          </div>
          <div hidden={active !== "structure"}>
            <Structure />
          </div>
          <div hidden={active !== "magnetism"}>
            <Magnetism index={ion} onSelect={selectIon} />
          </div>
          <div hidden={active !== "lifetimes"}>
            <Luminescence index={emitter} onSelect={selectEmitter} />
          </div>
          <div hidden={active !== "equilibria"}>
            <Equilibrium />
          </div>
          <div hidden={active !== "ai"}>
            {aiVisited && (
              <Suspense
                fallback={
                  <div className="study" role="status">
                    正在载入离线能量模型…
                  </div>
                }
              >
                <EngineLab key={transfer.revision} pose={transfer.pose} ion={ion} selectIon={selectIon} />
              </Suspense>
            )}
          </div>
        </div>
      </LocalProvider>
      <Related ids={related[active]} />
      <div className="jump-list">
        <span>继续探索</span>
        <a href="#blocks">元素分区</a>
        <a href="#trend">半径拟合</a>
        <a href="#elements">元素档案</a>
        <a href="#compare">高配位</a>
        <a href="#spectra">光学指纹</a>
        <a href="#applications">材料应用</a>
        <a href="#deeper">能级层次</a>
        <a href="#inorganic">无机理论</a>
        <a href="#math">数学专题</a>
        <a href="#atlas">知识地图</a>
        <a href="#sources">参考资料</a>
      </div>
    </section>
  );
}
