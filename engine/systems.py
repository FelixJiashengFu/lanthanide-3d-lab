"""Finite, typed input space shared by the live calculators and the offline fit."""
import math
from dataclasses import dataclass, replace
from typing import Any

IONS = "La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu".split()
SYSTEMS = {"aqua8": ("orbmol",), "aqua9": ("orbmol",), "nitride": ("chgnet", "mace")}
# Angstrom, midpoint reference and half-width, respectively.
RANGES = {"aqua8": (2.45, 0.25), "aqua9": (2.45, 0.25), "nitride": (5.05, 0.5)}
HEIGHTS = {"aqua8": 0.70, "aqua9": 0.94}


def bounded(value: Any, low: float, high: float) -> bool:
    return type(value) in (int, float) and low <= value <= high


@dataclass(frozen=True)
class Job:
    engine: str
    system: str
    ion: str
    distance: float
    height: float | None = None
    twist: float | None = None
    oxygen: tuple[tuple[float, float, float], ...] | None = None

    @property
    def reference(self):
        if self.oxygen is not None:
            points = tuple(tuple(2.45 * x / math.hypot(*v) for x in v) for v in self.oxygen)
            return replace(self, distance=2.45, oxygen=points)
        return replace(self, distance=RANGES[self.system][0])

    @property
    def spin(self):
        n = IONS.index(self.ion)
        return 1 + min(n, 14 - n)

    @classmethod
    def parse(cls, data):
        if isinstance(data, dict) and data.get("system") == "water-shell":
            if (set(data) != {"engine", "system", "ion", "oxygen"}
                    or data["engine"] != "orbmol" or data["ion"] not in IONS):
                raise ValueError("自定义水合层需要镧系中心和 OrbMol。")
            vectors = data["oxygen"]
            if not isinstance(vectors, list) or not 6 <= len(vectors) <= 10:
                raise ValueError("请输入 6–10 个水氧相对坐标。")
            if not all(isinstance(v, list) and len(v) == 3
                       and all(bounded(x, -2.9, 2.9) for x in v)
                       and 2.1 <= math.hypot(*v) <= 2.9 for v in vectors):
                raise ValueError("水氧坐标须为三维数值，Ln–O 距离应在 2.10–2.90 Å 之间。")
            mean = sum(math.hypot(*v) for v in vectors) / len(vectors)
            return cls("orbmol", "water-shell", data["ion"], mean, oxygen=tuple(map(tuple, vectors)))
        if not isinstance(data, dict) or set(data) - {"engine", "system", "ion", "distance", "height", "twist"}:
            raise ValueError("仅支持实验室中的结构参数。")
        system, ion, engine = (data.get(k) for k in ("system", "ion", "engine"))
        if not isinstance(system, str) or system not in SYSTEMS or engine not in SYSTEMS[system]:
            raise ValueError("引擎与结构不匹配。")
        if ion not in IONS:
            raise ValueError("请选择 La 至 Lu 之间的元素。")
        ref, span = RANGES[system]
        if not bounded(data.get("distance"), round(ref - span, 4), round(ref + span, 4)):
            raise ValueError("距离超出该体系的扫描范围。")
        if "height" in data and (system == "nitride" or not bounded(data["height"], 0.3, 1.5)):
            raise ValueError("高宽比仅用于水合物，允许范围为 0.30–1.50。")
        if "twist" in data and (system != "aqua8" or not bounded(data["twist"], 0, 45)):
            raise ValueError("错角仅用于八配位，允许范围为 0–45°。")
        return cls(**data)


def add_water(atoms, oxygen, axis, tangent):
    if any(math.dist(p[1:], oxygen) < 2.1 for p in atoms[1::3]):
        raise ValueError("有两个水氧间距小于 2.10 Å，请减小形变或增大键长。")
    atoms.append(("O", *oxygen))
    half = math.radians(104.52 / 2)
    for sign in (-1, 1):
        atoms.append(("H", *(o + .9572 * (math.cos(half) * u + sign * math.sin(half) * t)
                             for o, u, t in zip(oxygen, axis, tangent))))


def sites(job: Job):
    """Cartesian Å. Water H–O–H bisectors point outward along Ln–O."""
    if job.system == "nitride":
        # Conventional rocksalt cell. No charge or isolated-ion spin is imposed.
        fcc = [(0, 0, 0), (0, .5, .5), (.5, 0, .5), (.5, .5, 0)]
        offsets = fcc + [tuple(.5 - x for x in p) for p in fcc]
        return [(job.ion if i < 4 else "N", *(x * job.distance for x in p)) for i, p in enumerate(offsets)]
    atoms = [(job.ion, 0., 0., 0.)]
    if job.oxygen is not None:
        for oxygen in job.oxygen:
            axis = tuple(x / math.hypot(*oxygen) for x in oxygen)
            x, _, z = axis
            rho = math.hypot(x, z)
            tangent = (-z / rho, 0., x / rho) if rho > 1e-8 else (1., 0., 0.)
            add_water(atoms, oxygen, axis, tangent)
        return atoms
    h = job.height if job.height is not None else HEIGHTS[job.system]
    twist = job.twist if job.twist is not None else 45
    rings = [(4, h, twist), (4, -h, 0)] if job.system == "aqua8" else [(3, h, 0), (3, -h, 0), (3, 0, 60)]
    for count, y, degrees in rings:
        scale = math.hypot(1, y)
        for i in range(count):
            az = math.radians(degrees + 360 * i / count)
            axis = (math.cos(az) / scale, y / scale, math.sin(az) / scale)
            tangent = (-math.sin(az), 0, math.cos(az))
            oxygen = tuple(job.distance * u for u in axis)
            add_water(atoms, oxygen, axis, tangent)
    return atoms
