from __future__ import annotations

import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Enum, ForeignKey, DateTime, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base


class Stage(str, enum.Enum):
    request = "request"
    gate = "gate"
    scale = "scale"
    loading = "loading"
    paperwork = "paperwork"
    exit = "exit"


class Terminal(Base):
    __tablename__ = "terminal"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    shipments: Mapped[list[Shipment]] = relationship("Shipment", back_populates="terminal")  # type: ignore[name-defined]


class Shipment(Base):
    __tablename__ = "shipment"
    
    # Add composite indexes for better query performance
    __table_args__ = (
        # Index for queries by terminal and stage
        # Index("idx_shipment_terminal_stage", "terminal_id", "stage"),
        # Index for queries by stage and created_at
        # Index("idx_shipment_stage_created", "stage", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    terminal_id: Mapped[int] = mapped_column(ForeignKey("terminal.id"), index=True)
    vehicle_plate: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    product: Mapped[str] = mapped_column(String(64), default="diesel", nullable=False)
    stage: Mapped[Stage] = mapped_column(Enum(Stage), index=True, default=Stage.request, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    terminal: Mapped[Terminal] = relationship("Terminal", back_populates="shipments")


