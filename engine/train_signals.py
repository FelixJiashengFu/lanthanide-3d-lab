"""Train the small in-browser networks on independent simulations, never on user data."""
import json
from pathlib import Path

import torch
from torch import nn

OUTPUT = Path(__file__).resolve().parents[1] / "app/research/ai/signals.json"


def spectra(n):
    # The same single-shell forward model as app/research/scattering.ts.
    r = torch.rand(n, 1) * .6 + 2.2
    sigma = torch.rand(n, 1) * .015 + .001
    product = (6 + 4 * torch.rand(n, 1)) * (.6 + .4 * torch.rand(n, 1))
    k = torch.linspace(3, 7, 41)
    signal = product / r.square() * torch.exp(-r / 4 - 2 * sigma * k.square()) * torch.sin(2 * k * r)
    labels = torch.cat([(r - 2.5) / .3, (product - 6.8) / 3.2, (sigma - .0085) / .0075], dim=1)
    return signal, labels


def decays(n):
    # Equal numbers of single and mixed curves. Lifetime and initial amplitude
    # are nuisance variables. Learn from deviations from a log-linear chord.
    mixed = (torch.arange(n) % 2).reshape(-1, 1).float()
    span = 2 + 4 * torch.rand(n, 1)
    fast = .25 + .5 * torch.rand(n, 1)
    ratio = 2.5 + 5.5 * torch.rand(n, 1)
    x = torch.linspace(0, 1, 13)
    t = span * x
    intensity = (1 - mixed * fast) * torch.exp(-t) + mixed * fast * torch.exp(-t * ratio)
    y = torch.log(intensity) + .03 * torch.rand(n, 1) * torch.randn_like(t)
    deviations = (y - y[:, :1] - (y[:, -1:] - y[:, :1]) * x)[:, 1:-1]
    return deviations, mixed


def train(sampler, n, hidden, iterations):
    data, labels = sampler(n)
    count, width = data.shape
    # https://docs.pytorch.org/docs/stable/generated/torch.nn.Linear.html
    net = nn.Sequential(nn.Linear(width, hidden), nn.Tanh(), nn.Linear(hidden, hidden),
                        nn.Tanh(), nn.Linear(hidden, labels.shape[1]))
    optimizer = torch.optim.Adam(net.parameters(), lr=.005)
    criterion = nn.MSELoss() if sampler == spectra else nn.BCEWithLogitsLoss()
    for i in range(iterations):
        if i in (iterations * 3 // 4, iterations * 9 // 10):
            optimizer.param_groups[0]["lr"] *= .2
        indices = torch.randint(count, (256,))
        optimizer.zero_grad()
        loss = criterion(net(data[indices]), labels[indices])
        loss.backward()
        optimizer.step()
    layers = []
    for layer in net:
        if isinstance(layer, nn.Linear):
            layers.append({"weights": layer.weight.detach().numpy().astype(float).round(8).tolist(),
                           "bias": layer.bias.detach().numpy().astype(float).round(8).tolist()})
    with torch.no_grad():
        test, expected = sampler(4000)
        pred = net(test)
        if sampler == spectra:
            errors = (pred - expected).abs() * torch.tensor([.3, 3.2, .0075])
            metrics = {"mae": errors.mean(0).tolist(), "max": errors.max(0).values.tolist()}
        else:
            scores = pred.sigmoid()
            metrics = {"accuracyAtHalf": float(((scores > .5) == expected).float().mean()),
                       "abstain": float(((scores >= .2) & (scores <= .8)).float().mean())}
    print(sampler.__name__, metrics, flush=True)
    return {"layers": layers, "train": n, "test": len(test), **metrics}


if __name__ == "__main__":
    torch.set_num_threads(2)
    torch.manual_seed(2246)
    output = {"exafs": train(spectra, 32000, 32, 11000), "decay": train(decays, 24000, 12, 1800)}
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps(output, separators=(",", ":"), allow_nan=False).replace("],[", "],\n[") + "\n")
