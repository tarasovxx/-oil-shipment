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
    """Generate pseudo realistic timeseries with sinusoid + random walk noise."""
    rnd = random.Random(seed)
    now = int(time.time())
    data: List[Dict] = []
    value = base
    for i in range(points):
        t = now - (points - 1 - i) * interval_seconds
        phase = (i / points) * 2 * math.pi
        seasonal = amplitude * math.sin(phase * 2)  # two waves per window
        step = rnd.uniform(-noise, noise)
        value = max(0.0, min(1.0, value + step))
        y = max(0.0, min(1.0, base + seasonal + step))
        data.append({"ts": t * 1000, "value": round(y, 4)})
    return data


def generate_bandwidth_series(points: int = 120, interval_seconds: int = 60, seed: int | None = 7) -> Dict[str, List[Dict]]:
    rnd = random.Random(seed)
    base_in = 10.0
    base_out = 8.0
    now = int(time.time())
    entries_in: List[Dict] = []
    entries_out: List[Dict] = []
    for i in range(points):
        t = now - (points - 1 - i) * interval_seconds
        seasonal = 4.0 * math.sin((i / points) * 2 * math.pi)
        noise_in = rnd.uniform(-1.0, 1.0)
        noise_out = rnd.uniform(-1.0, 1.0)
        vin = max(0.1, base_in + seasonal + noise_in)
        vout = max(0.1, base_out + seasonal * 0.8 + noise_out)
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


