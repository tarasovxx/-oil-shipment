from pathlib import Path
from fastapi import APIRouter
from app.utils.data_loader import load_json


router = APIRouter()

MEDIA_DIR = Path(__file__).resolve().parent.parent / "static" / "media"


@router.get("/list")
def list_media() -> dict:
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    items = []
    for p in MEDIA_DIR.glob("*.mp4"):
        items.append({"name": p.name, "url": f"/static/media/{p.name}", "kind": "mp4"})
    for p in MEDIA_DIR.glob("*.m3u8"):
        items.append({"name": p.name, "url": f"/static/media/{p.name}", "kind": "hls"})
    external = load_json("media_external.json") or {}
    for e in external.get("items", []):
        # expects { name, url, kind }
        items.append(e)
    return {"items": items}


