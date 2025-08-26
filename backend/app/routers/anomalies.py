from fastapi import APIRouter, Query
from app.utils.data_loader import load_json
from app.utils.simulator import generate_anomaly_scores
from typing import Dict


router = APIRouter()


@router.get("")
def list_anomalies() -> dict:
    data = load_json("anomalies.json")
    return data or {"items": []}


def _resolve_points(range_: str) -> tuple[int, int]:
    mapping = {
        "1h": (60, 60),
        "6h": (360, 60),
        "12h": (720, 60),
        "1d": (1440, 60),
        "7d": (7 * 24, 3600),
        "30d": (30 * 24, 3600),
        "90d": (90 * 24, 3600),
    }
    return mapping.get(range_, (240, 60))


@router.get("/timeseries/scores")
def anomaly_scores(range: str = Query(default="1d")) -> dict:  # noqa: A002
    points, interval = _resolve_points(range)
    return {"series": generate_anomaly_scores(points=points, interval_seconds=interval)}


@router.get("/timeseries/forecast")
def anomaly_forecast(range: str = Query(default="1d")) -> Dict[str, list]:  # noqa: A002
    points, interval = _resolve_points(range)
    # simple baseline forecast: shift last 10% forward with slight decay
    history = generate_anomaly_scores(points=points, interval_seconds=interval)
    tail = history[int(points * 0.9):]
    forecast: list = []
    if not tail:
        return {"series": []}
    last_ts = history[-1]["ts"]
    for i, p in enumerate(tail, start=1):
        forecast.append({
            "ts": last_ts + i * interval * 1000,
            "value": round(max(0.0, min(1.0, p["value"] * 0.95)), 4),
        })
    return {"series": forecast}

