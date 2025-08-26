from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.utils.data_loader import load_json
from app.core.db import get_db, engine, Base
from app.core.logging import get_logger
from app.models import Terminal, Shipment, Stage

logger = get_logger(__name__)


router = APIRouter()


# Pydantic models for request/response
class ShipmentCreate(BaseModel):
    terminal_id: int
    vehicle_plate: str
    product: str = "diesel"


class ShipmentUpdate(BaseModel):
    stage: Optional[Stage] = None
    product: Optional[str] = None


class ShipmentResponse(BaseModel):
    id: int
    terminal_id: int
    vehicle_plate: str
    product: str
    stage: str
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


@router.get("/flow")
def get_process_flow() -> dict:
    data = load_json("process_flow.json")
    return data or {"stages": []}


@router.get("/terminals")
def list_terminals(db: Session = Depends(get_db)) -> dict:
    terminals = db.query(Terminal).all()
    return {"items": [{"id": t.id, "name": t.name, "location": t.location} for t in terminals]}


@router.get("/shipments", response_model=dict)
def list_shipments(
    stage: Optional[Stage] = Query(None, description="Filter by stage"),
    terminal_id: Optional[int] = Query(None, description="Filter by terminal"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of shipments to return"),
    offset: int = Query(0, ge=0, description="Number of shipments to skip"),
    db: Session = Depends(get_db)
) -> dict:
    """List shipments with optional filtering and pagination."""
    try:
        query = db.query(Shipment)
        
        if stage:
            query = query.filter(Shipment.stage == stage)
        if terminal_id:
            query = query.filter(Shipment.terminal_id == terminal_id)
            
        # Get total count for pagination
        total = query.count()
        
        # Apply pagination
        shipments = query.offset(offset).limit(limit).all()
        
        return {
            "items": [
                {
                    "id": s.id,
                    "terminal_id": s.terminal_id,
                    "vehicle_plate": s.vehicle_plate,
                    "product": s.product,
                    "stage": s.stage.value,
                    "created_at": s.created_at.isoformat() if s.created_at else None,
                    "updated_at": s.updated_at.isoformat() if s.updated_at else None,
                }
                for s in shipments
            ],
            "total": total,
            "limit": limit,
            "offset": offset
        }
    except Exception as e:
        logger.error(f"Error listing shipments: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve shipments")


@router.post("/shipments", response_model=ShipmentResponse)
def create_shipment(shipment: ShipmentCreate, db: Session = Depends(get_db)) -> ShipmentResponse:
    """Create a new shipment."""
    try:
        # Validate terminal exists
        terminal = db.query(Terminal).filter(Terminal.id == shipment.terminal_id).first()
        if not terminal:
            raise HTTPException(status_code=404, detail=f"Terminal {shipment.terminal_id} not found")
        
        # Check if vehicle plate already exists in active shipments
        existing = db.query(Shipment).filter(
            Shipment.vehicle_plate == shipment.vehicle_plate,
            Shipment.stage != Stage.exit
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=400, 
                detail=f"Vehicle {shipment.vehicle_plate} already has an active shipment"
            )
        
        new_shipment = Shipment(
            terminal_id=shipment.terminal_id,
            vehicle_plate=shipment.vehicle_plate,
            product=shipment.product,
            stage=Stage.request
        )
        
        db.add(new_shipment)
        db.commit()
        db.refresh(new_shipment)
        
        logger.info(f"Created shipment {new_shipment.id} for vehicle {shipment.vehicle_plate}")
        
        return ShipmentResponse(
            id=new_shipment.id,
            terminal_id=new_shipment.terminal_id,
            vehicle_plate=new_shipment.vehicle_plate,
            product=new_shipment.product,
            stage=new_shipment.stage.value,
            created_at=new_shipment.created_at.isoformat(),
            updated_at=new_shipment.updated_at.isoformat()
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating shipment: {e}")
        raise HTTPException(status_code=500, detail="Failed to create shipment")


@router.put("/shipments/{shipment_id}", response_model=ShipmentResponse)
def update_shipment(
    shipment_id: int, 
    shipment_update: ShipmentUpdate, 
    db: Session = Depends(get_db)
) -> ShipmentResponse:
    """Update a shipment."""
    try:
        shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
        if not shipment:
            raise HTTPException(status_code=404, detail=f"Shipment {shipment_id} not found")
        
        if shipment_update.stage is not None:
            shipment.stage = shipment_update.stage
        if shipment_update.product is not None:
            shipment.product = shipment_update.product
            
        db.commit()
        db.refresh(shipment)
        
        logger.info(f"Updated shipment {shipment_id}")
        
        return ShipmentResponse(
            id=shipment.id,
            terminal_id=shipment.terminal_id,
            vehicle_plate=shipment.vehicle_plate,
            product=shipment.product,
            stage=shipment.stage.value,
            created_at=shipment.created_at.isoformat(),
            updated_at=shipment.updated_at.isoformat()
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating shipment {shipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update shipment")


@router.delete("/shipments/{shipment_id}")
def delete_shipment(shipment_id: int, db: Session = Depends(get_db)) -> dict:
    """Delete a shipment."""
    try:
        shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
        if not shipment:
            raise HTTPException(status_code=404, detail=f"Shipment {shipment_id} not found")
        
        db.delete(shipment)
        db.commit()
        
        logger.info(f"Deleted shipment {shipment_id}")
        return {"status": "deleted", "shipment_id": shipment_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting shipment {shipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete shipment")


@router.get("/shipments/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(shipment_id: int, db: Session = Depends(get_db)) -> ShipmentResponse:
    """Get a specific shipment by ID."""
    try:
        shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
        if not shipment:
            raise HTTPException(status_code=404, detail=f"Shipment {shipment_id} not found")
        
        return ShipmentResponse(
            id=shipment.id,
            terminal_id=shipment.terminal_id,
            vehicle_plate=shipment.vehicle_plate,
            product=shipment.product,
            stage=shipment.stage.value,
            created_at=shipment.created_at.isoformat(),
            updated_at=shipment.updated_at.isoformat()
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting shipment {shipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve shipment")


@router.get("/stats")
def get_shipment_stats(db: Session = Depends(get_db)) -> dict:
    """Get shipment statistics."""
    try:
        stats = {}
        for stage in Stage:
            count = db.query(Shipment).filter(Shipment.stage == stage).count()
            stats[stage.value] = count
        
        total = db.query(Shipment).count()
        active = db.query(Shipment).filter(Shipment.stage != Stage.exit).count()
        
        return {
            "by_stage": stats,
            "total": total,
            "active": active,
            "completed": total - active
        }
    except Exception as e:
        logger.error(f"Error getting shipment stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve statistics")


@router.post("/migrate")
def migrate() -> dict:
    Base.metadata.create_all(bind=engine)
    return {"status": "ok"}


