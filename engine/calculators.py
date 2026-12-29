"""CPU model adapters. Use one calculation at a time: ASE calculators have mutable caches."""
import math
import os
import time
from functools import lru_cache

from systems import Job, sites
from weights import checkpoint, verify

for variable in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS"):
    os.environ.setdefault(variable, "3")


@lru_cache(maxsize=3)
def load(name):
    import torch

    path = verify(*checkpoint(name))
    if name == "orbmol":
        # Same architecture as orb_v3_conservative_omol in orb-models 0.5.5.
        # Its convenience loader expects .ckpt. Use upstream safetensors directly.
        # https://huggingface.co/Orbital-Materials/OrbMol/tree/main
        from orb_models.forcefield.atomic_system import SystemConfig
        from orb_models.forcefield.calculator import ORBCalculator
        from orb_models.forcefield.pretrained import orb_v3_conservative_architecture
        from safetensors.torch import load_file

        model = orb_v3_conservative_architecture(
            device="cpu", system_config=SystemConfig(radius=6.0, max_num_neighbors=120),
            has_charge_spin_cond=True, has_stress=False,
        ).double()
        model.load_state_dict(load_file(str(path), device="cpu"), strict=True)
        return ORBCalculator(model.eval().requires_grad_(False), device="cpu")
    if name == "chgnet":
        # https://chgnet.lbl.gov/#direct-inference-static-calculation
        from chgnet.model.model import CHGNet

        return CHGNet.load(model_name="0.3.0", use_device="cpu")
    if name == "mace":
        # https://github.com/ACEsuit/mace-foundations/releases/tag/mace_mp_0
        # Only the verified upstream checkpoint above can reach this loader.
        from mace.calculators import MACECalculator

        return MACECalculator(model_paths=str(path), device="cpu", default_dtype="float64")
    raise ValueError("未知引擎。")


@lru_cache(maxsize=128)
def evaluate(job: Job):
    import numpy as np
    import torch
    from ase import Atoms

    atoms = sites(job)
    periodic = job.system == "nitride"
    structure = Atoms(
        [atom[0] for atom in atoms], positions=[atom[1:] for atom in atoms],
        pbc=periodic, cell=[job.distance] * 3 if periodic else None,
    )
    # CHGNet expects float32, OrbMol/ASE and MACE run in double precision.
    previous = torch.get_default_dtype()
    try:
        torch.set_default_dtype(torch.float32 if job.engine == "chgnet" else torch.float64)
        calculator = load(job.engine)
        if job.engine == "chgnet":
            from pymatgen.io.ase import AseAtomsAdaptor

            result = calculator.predict_structure(AseAtomsAdaptor.get_structure(structure))
            energy, forces = float(result["e"]), result["f"]
            extra = {
                "pressureGPa": -float(np.trace(result["s"])) / 3,
                "meanLnMoment": float(np.mean(result["m"][:4])),
            }
        else:
            if not periodic:
                # https://github.com/orbital-materials/orb-models#how-to-specify-total-charge-and-spin-multiplicity-for-orbmol
                structure.info.update(charge=3, spin=job.spin)
            structure.calc = calculator
            energy = float(structure.get_potential_energy())
            forces = structure.get_forces()
            if periodic:
                from ase.units import GPa

                energy /= len(atoms)
                extra = {"pressureGPa": -float(np.mean(structure.get_stress()[:3])) / GPa}
            else:
                extra = {"charge": 3, "multiplicity": job.spin}
        if not np.isfinite(forces).all() or not all(math.isfinite(v) for v in [energy, *extra.values()]):
            raise ArithmeticError("引擎返回非有限数。")
        return {
            "energy": energy,
            "maxForce": float(np.linalg.norm(forces, axis=1).max()),
            "forces": forces.tolist(),
            **extra,
        }
    finally:
        torch.set_default_dtype(previous)


def calculate(job: Job):
    start = time.perf_counter()
    # Keep composition, geometry family, angles, spin and model fixed within each difference.
    atoms = sites(job)
    ref_atoms = sites(job.reference)
    result = evaluate(job)
    reference = evaluate(job.reference)["energy"]
    return {
        **result, "engine": job.engine, "system": job.system, "ion": job.ion,
        "distance": job.distance, "reference": reference,
        "delta": result["energy"] - reference,
        **({"positions": atoms, "referencePositions": ref_atoms} if job.oxygen else {}),
        "ms": round((time.perf_counter() - start) * 1000),
    }
