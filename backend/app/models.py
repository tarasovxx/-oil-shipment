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

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    terminal_id: Mapped[int] = mapped_column(ForeignKey("terminal.id"), index=True)
    vehicle_plate: Mapped[str] = mapped_column(String(32), index=True)
    product: Mapped[str] = mapped_column(String(64), default="diesel")
    stage: Mapped[Stage] = mapped_column(Enum(Stage), index=True, default=Stage.request)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    terminal: Mapped[Terminal] = relationship("Terminal", back_populates="shipments")


