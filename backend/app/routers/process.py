from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.utils.data_loader import load_json
from app.core.db import get_db, engine, Base
from app.models import Terminal, Shipment, Stage


router = APIRouter()


@router.get("/flow")
def get_process_flow() -> dict:
    data = load_json("process_flow.json")
    return data or {"stages": []}


@router.get("/terminals")
def list_terminals(db: Session = Depends(get_db)) -> dict:
    terminals = db.query(Terminal).all()
    return {"items": [{"id": t.id, "name": t.name, "location": t.location} for t in terminals]}


@router.get("/shipments")
def list_shipments(db: Session = Depends(get_db)) -> dict:
    shipments = db.query(Shipment).all()
    return {
        "items": [
            {
                "id": s.id,
                "terminal_id": s.terminal_id,
                "vehicle_plate": s.vehicle_plate,
                "product": s.product,
                "stage": s.stage.value,
            }
            for s in shipments
        ]
    }


@router.post("/migrate")
def migrate() -> dict:
    Base.metadata.create_all(bind=engine)
    return {"status": "ok"}


