from fastapi import APIRouter, Query
from app.utils.data_loader import load_json
from app.utils.simulator import generate_timeseries, generate_bandwidth_series


router = APIRouter()


@router.get("/metrics")
def get_metrics() -> dict:
    data = load_json("monitoring_metrics.json")
    return data or {}


def _resolve_points(range_: str) -> tuple[int, int]:
    # returns (points, interval_seconds)
    mapping = {
        "1h": (60, 60),
        "6h": (360, 60),
        "12h": (720, 60),
        "1d": (1440, 60),
        "7d": (7 * 24, 3600),
        "30d": (30 * 24, 3600),
        "90d": (90 * 24, 3600),
    }
    return mapping.get(range_, (180, 60))


@router.get("/timeseries/cpu")
def get_cpu_timeseries(range: str = Query(default="1d")) -> dict:  # noqa: A002
    points, interval = _resolve_points(range)
    return {"series": generate_timeseries(points=points, interval_seconds=interval, base=0.35, amplitude=0.25, noise=0.06)}


@router.get("/timeseries/ram")
def get_ram_timeseries(range: str = Query(default="1d")) -> dict:  # noqa: A002
    points, interval = _resolve_points(range)
    return {"series": generate_timeseries(points=points, interval_seconds=interval, base=0.6, amplitude=0.2, noise=0.05, seed=24)}


@router.get("/timeseries/bandwidth")
def get_bandwidth_timeseries(range: str = Query(default="1d")) -> dict:  # noqa: A002
    points, interval = _resolve_points(range)
    return generate_bandwidth_series(points=points, interval_seconds=interval, seed=11)


