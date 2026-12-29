"""Install only the two pinned external checkpoints. CHGNet ships its own."""
from hashlib import sha256
from importlib.util import find_spec
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "work" / "models"
EXTERNAL = {
    "orbmol": (
        "https://huggingface.co/Orbital-Materials/OrbMol/resolve/"
        "5702df07ef6b22f5849e28cb5d911501d4093b33/orb-v3-conservative-omol-20250820.safetensors",
        "830307dfea1f48823300900348aa32e1cc0062dd9064e1ccd0effe67b0e16772",
    ),
    "mace": (
        "https://github.com/ACEsuit/mace-foundations/releases/download/mace_mp_0/"
        "2023-12-10-mace-128-L0_energy_epoch-249.model",
        "2ddb079cee0e131eaaf6912ba581b394551ead283e95c99cfe78c605d10b5736",
    ),
}
MODULES = {"orbmol": "orb_models", "chgnet": "chgnet", "mace": "mace"}


def checkpoint(name: str) -> tuple[Path, str]:
    if name == "chgnet":
        module = find_spec("chgnet")
        if not module or not module.origin:
            raise FileNotFoundError("请安装 chgnet")
        return (
            Path(module.origin).parent / "pretrained/0.3.0/chgnet_0.3.0_e29f68s314m37.pth.tar",
            "d14ab7c0f093efe64b60a7bcd540bca10e74fb7f46c86108a079af60524659d1",
        )
    url, digest = EXTERNAL[name]
    return MODELS / url.rsplit("/", 1)[-1], digest


def verify(path: Path, expected: str) -> Path:
    digest = sha256()
    with path.open("rb") as infile:
        for block in iter(lambda: infile.read(1024 * 1024), b""):
            digest.update(block)
    if digest.hexdigest() != expected:
        raise ValueError("权重文件校验失败，请核实来源和版本。")
    return path


def install(name: str):
    path, expected = checkpoint(name)
    if name in EXTERNAL and not path.exists():
        MODELS.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=MODELS, delete=False) as output:
            temp = Path(output.name)
        try:
            print(f"Downloading {path.name} …", flush=True)
            with urlopen(EXTERNAL[name][0], timeout=120) as response, temp.open("wb") as output:
                while block := response.read(1024 * 1024):
                    output.write(block)
            verify(temp, expected)
            if not path.exists():
                temp.rename(path)
        finally:
            temp.unlink(missing_ok=True)
    verify(path, expected)
    print(f"{name}: verified {path.name}")


if __name__ == "__main__":
    for engine in MODULES:
        install(engine)
