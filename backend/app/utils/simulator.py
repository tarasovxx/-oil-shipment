from __future__ import annotations

import math
import random
import time
from typing import Dict, List


def generate_timeseries(
    points: int = 120,
    interval_seconds: int = 60,
    base: float = 0.5,
    amplitude: float = 0.3,
    noise: float = 0.05,
    seed: int | None = 42,
) -> List[Dict]:
    """Generate pseudo realistic timeseries with smoothed variability.

    Tweaks:
    - Reduce sinusoidal dominance by mixing with random walk
    - Add occasional small step changes
    """
    rnd = random.Random(seed)
    now = int(time.time())
    data: List[Dict] = []
    value = base
    for i in range(points):
        t = now - (points - 1 - i) * interval_seconds
        phase = (i / points) * 2 * math.pi
        seasonal = 0.4 * amplitude * math.sin(phase * 2)  # soften sinus
        walk = rnd.uniform(-noise * 0.5, noise * 0.5)
        value = max(0.0, min(1.0, value + walk))
        # occasional small step changes (simulate workload bursts)
        if rnd.random() < 0.03:
            value = max(0.0, min(1.0, value + rnd.uniform(-0.08, 0.12)))
        y = max(0.0, min(1.0, base + seasonal + (value - base)))
        data.append({"ts": t * 1000, "value": round(y, 4)})
    return data


def generate_bandwidth_series(points: int = 120, interval_seconds: int = 60, seed: int | None = 7) -> Dict[str, List[Dict]]:
    rnd = random.Random(seed)
    base_in = 12.0
    base_out = 9.0
    now = int(time.time())
    entries_in: List[Dict] = []
    entries_out: List[Dict] = []
    for i in range(points):
        t = now - (points - 1 - i) * interval_seconds
        seasonal = 2.5 * math.sin((i / points) * 2 * math.pi)
        noise_in = rnd.uniform(-1.2, 1.2)
        noise_out = rnd.uniform(-1.0, 1.0)
        # occasional bursts
        burst = 0.0
        if rnd.random() < 0.04:
            burst = rnd.uniform(2.0, 5.0)
        vin = max(0.1, base_in + seasonal + noise_in + burst)
        vout = max(0.1, base_out + seasonal * 0.6 + noise_out + burst * 0.6)
        entries_in.append({"ts": t * 1000, "value": round(vin, 3)})
        entries_out.append({"ts": t * 1000, "value": round(vout, 3)})
    return {"in": entries_in, "out": entries_out}


def generate_anomaly_scores(points: int = 120, interval_seconds: int = 60, seed: int | None = 101) -> List[Dict]:
    rnd = random.Random(seed)
    series = generate_timeseries(points=points, interval_seconds=interval_seconds, base=0.2, amplitude=0.3, noise=0.1, seed=seed)
    # introduce spikes to simulate anomalies
    spike_indices = set(rnd.sample(range(points), k=max(1, points // 15)))
    for idx in spike_indices:
        series[idx]["value"] = round(min(1.0, series[idx]["value"] + rnd.uniform(0.4, 0.8)), 4)
        series[idx]["anomaly"] = True
    return series


