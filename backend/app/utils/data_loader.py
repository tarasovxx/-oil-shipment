import json
from pathlib import Path
from typing import Any


BASE_DIR = Path(__file__).resolve().parent.parent / "data"


def ensure_data_dir() -> None:
    BASE_DIR.mkdir(parents=True, exist_ok=True)


def load_json(filename: str) -> Any:
    ensure_data_dir()
    path = BASE_DIR / filename
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def write_json(filename: str, data: Any) -> None:
    ensure_data_dir()
    path = BASE_DIR / filename
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


