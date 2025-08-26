from __future__ import annotations

import random
import time
from typing import Dict, List

from fastapi import APIRouter, Query


router = APIRouter()


@router.get("/correlations")
def get_correlations() -> Dict[str, List[Dict]]:
    # Mocked graph correlations between events/systems
    nodes = [
        {"id": "siem:login_failed"}, {"id": "ngfw:port_scan"}, {"id": "ops:cpu_spike"},
        {"id": "db:slow_queries"}, {"id": "vpn:drop"}, {"id": "host:isolation"},
    ]
    links = [
        {"source": "siem:login_failed", "target": "vpn:drop", "weight": 0.6},
        {"source": "ngfw:port_scan", "target": "siem:login_failed", "weight": 0.5},
        {"source": "ops:cpu_spike", "target": "db:slow_queries", "weight": 0.7},
        {"source": "vpn:drop", "target": "host:isolation", "weight": 0.4},
    ]
    return {"nodes": nodes, "links": links}


@router.get("/incidents/forecast")
def incident_forecast(horizon_hours: int = Query(default=24)) -> Dict[str, List[Dict]]:
    rnd = random.Random(555)
    now = int(time.time())
    series: List[Dict] = []
    for i in range(horizon_hours):
        ts = (now + i * 3600) * 1000
        prob = round(min(0.95, max(0.05, 0.3 + 0.2 * (i / max(1, horizon_hours)) + rnd.uniform(-0.05, 0.05))), 2)
        series.append({"ts": ts, "probability": prob})
    return {"series": series}


