"use client";

import { lazy, Suspense, useState } from "react";
import { Molecule } from "./Molecule";
import { Formula } from "./Formula";
import { analyzeCoordinates, example, maxDonors } from "./coordinateAnalysis";
import { useLocal } from "./ai/Local";
import { ions } from "./spinModel";

const WaterShell = lazy(() => import("./ai/WaterShell"));

export default function Coordinates() {
  const [text, setText] = useState(example);
  const { engines } = useLocal();
  const data = analyzeCoordinates(text);
  const pair = data.closest;
  return (
    <details>
      <summary>用自己的笛卡尔坐标核查键长与夹角</summary>
      <p>
        首行放中心金属，其后每行一个已选供体，按空格或制表符分隔。只贴坐标行，省略 XYZ
        文件的原子数和注释。示例是人为拉长一根轴并让其中一个供体偏移的八面体，改动 O5 的 x
        坐标，观察最小角如何变化。
      </p>
      <div className="study-grid">
        <div className="controls">
          <label>
            元素 x y z（Å）· 2 至 {maxDonors} 个供体
            <textarea
              value={text}
              rows={8}
              spellCheck={false}
              autoCapitalize="off"
              aria-invalid={!pair}
              aria-describedby={!pair ? "coordinate-error" : undefined}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button type="button" onClick={() => setText(example)}>
            重填教学示例
          </button>
          <p>只在本机计算。请确认使用同一坐标系，晶胞分数坐标须先转换。</p>
        </div>
        <figure>
          {!pair ? (
            <p id="coordinate-error" role="alert">
              {data.error}
            </p>
          ) : (
            <>
              <Molecule
                atom={data.center.symbol}
                points={data.donors.map((d) => [d.x / data.max, d.y / data.max, d.z / data.max])}
                focus={[data.donors.indexOf(pair.first), data.donors.indexOf(pair.second)]}
              />
              <dl className="readings" aria-live="polite">
                <div>
                  <dt>{data.center.symbol} 的指定供体数</dt>
                  <dd>{data.donors.length}</dd>
                </div>
                <div>
                  <dt>平均键长</dt>
                  <dd>{data.mean.toFixed(3)} Å</dd>
                </div>
                <div>
                  <dt>范围 / Å</dt>
                  <dd>
                    {data.min.toFixed(3)}–{data.max.toFixed(3)}
                  </dd>
                </div>
                <div>
                  <dt>键长标准差 σ</dt>
                  <dd>{data.sd.toFixed(4)} Å</dd>
                </div>
                <div>
                  <dt>相对离散度 σ / 均值</dt>
                  <dd>{((100 * data.sd) / data.mean).toFixed(2)}%</dd>
                </div>
                <div>
                  <dt>
                    最小角 {pair.first.name}–{data.center.symbol}–{pair.second.name}
                  </dt>
                  <dd>{pair.angle.toFixed(2)}°</dd>
                </div>
              </dl>
              <figcaption>
                图中等比例保留键长差异，供体按输入顺序从 1 编号，金色标出最小角。最小角对应的两个键长为{" "}
                {pair.first.length.toFixed(3)} 和 {pair.second.length.toFixed(3)}{" "}
                Å。若有并列，仅显示其中一对。
              </figcaption>
            </>
          )}
        </figure>
      </div>
      {pair &&
        engines.includes("orbmol") &&
        (ions.some((s) => s === data.center.symbol) &&
        data.donors.length >= 6 &&
        data.donors.length <= 10 &&
        data.donors.every((d) => d.symbol === "O" && d.length >= 2.1 && d.length <= 2.9) ? (
          <Suspense fallback={<p role="status">正在载入水合层工具…</p>}>
            <WaterShell
              key={text}
              ion={data.center.symbol}
              oxygen={data.donors.map((d) => [d.x, d.y, d.z])}
            />
          </Suspense>
        ) : (
          <p>
            OrbMol 水合层计算只接受一个镧系中心与 6–10 个水氧，Ln–O 距离限 2.10–2.90 Å。几何核查不受此限制。
          </p>
        ))}
      <p>
        把中心平移到原点，向量长度给出键长。用叉积模与点积求角，遍历所有 i &lt; j 的供体对。这里对指定的全部 N
        根键计算总体标准差，它描述键长差异，不能代替晶体精修给出的测量不确定度。
      </p>
      <Formula
        tex={String.raw`\mathbf v_i=\mathbf r_i-\mathbf r_M,\quad d_i=\|\mathbf v_i\|,\quad \sigma=\sqrt{\frac{1}{N}\sum_{i=1}^N(d_i-\bar d)^2}`}
      />
      <Formula
        tex={String.raw`\theta_{ij}=\operatorname{atan2}\big(\|\mathbf v_i\times\mathbf v_j\|,\,\mathbf v_i\cdot\mathbf v_j\big)`}
      />
      <p className="limit">
        供体归属和中心元素由你指定。坐标核查不做自动成键判断、晶胞扩展、XRD 精修或连续形状度量（CShM）拟合。
      </p>
    </details>
  );
}
