from fastapi import APIRouter
from fastapi.responses import FileResponse
from pathlib import Path
from app.utils.data_loader import load_json


router = APIRouter()


@router.get("/samples")
def list_document_samples() -> dict:
    data = load_json("documents.json")
    return data or {}


@router.get("/download/{doc_id}")
def download_document(doc_id: str):
    # For demo: serve a static placeholder PDF if exists; otherwise return 404
    docs_dir = Path(__file__).resolve().parent.parent / "static" / "docs"
    candidate = docs_dir / f"{doc_id}.pdf"
    if candidate.exists():
        return FileResponse(str(candidate), media_type='application/pdf', filename=f"{doc_id}.pdf")
    # fallback: if no file matching, return an empty 204
    return FileResponse(str(docs_dir / "placeholder.pdf")) if (docs_dir / "placeholder.pdf").exists() else {"detail": "not_found"}


