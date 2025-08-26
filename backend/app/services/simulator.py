from __future__ import annotations

import random
import string
import time
from threading import Thread, Event
from typing import Callable, Optional

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import SessionLocal
from app.core.logging import get_logger
from app.core.exceptions import DatabaseError, SimulatorError
from app.models import Terminal, Shipment, Stage

logger = get_logger(__name__)


def random_plate() -> str:
    # Русские номера в формате: Х123ХХ 77 или О777ОО 199
    rus_letters = ['А', 'В', 'Е', 'К', 'М', 'Н', 'О', 'Р', 'С', 'Т', 'У', 'Х']
    letter1 = random.choice(rus_letters)
    numbers = ''.join(random.choices('0123456789', k=3))
    letter2 = random.choice(rus_letters)
    letter3 = random.choice(rus_letters)
    # Регионы России (основные)
    regions = ['77', '97', '177', '197', '199', '777', '799', '90', '150', '190', '750', '790']
    region = random.choice(regions)
    return f"{letter1}{numbers}{letter2}{letter3} {region}"


class ShipmentSimulator:
    def __init__(self, interval_sec: int = 3):
        self.interval_sec = interval_sec
        self.thread: Optional[Thread] = None
        self.stop_event = Event()

    def start(self) -> None:
        if self.thread and self.thread.is_alive():
            logger.warning("Simulator is already running")
            return
        try:
            self.stop_event.clear()
            self.thread = Thread(target=self._run, daemon=True)
            self.thread.start()
            logger.info(f"Simulator started with {self.interval_sec}s interval")
        except Exception as e:
            logger.error(f"Failed to start simulator: {e}")
            raise SimulatorError(f"Failed to start simulator: {e}")

    def stop(self) -> None:
        try:
            self.stop_event.set()
            if self.thread:
                self.thread.join(timeout=2)
                if self.thread.is_alive():
                    logger.warning("Simulator thread did not stop gracefully")
                else:
                    logger.info("Simulator stopped successfully")
        except Exception as e:
            logger.error(f"Error stopping simulator: {e}")
            raise SimulatorError(f"Error stopping simulator: {e}")

    def _run(self) -> None:
        rnd = random.Random(123)
        consecutive_errors = 0
        max_consecutive_errors = 5
        
        while not self.stop_event.is_set():
            try:
                with SessionLocal() as db:
                    self._tick(db, rnd)
                consecutive_errors = 0  # Reset error counter on success
            except Exception as e:
                consecutive_errors += 1
                logger.error(f"Simulator tick error ({consecutive_errors}/{max_consecutive_errors}): {e}")
                
                if consecutive_errors >= max_consecutive_errors:
                    logger.critical("Too many consecutive errors, stopping simulator")
                    break
                    
                # Wait longer after errors
                time.sleep(self.interval_sec * 2)
                continue
                
            time.sleep(self.interval_sec)

    def _tick(self, db: Session, rnd: random.Random) -> None:
        if not db.query(Terminal).count():
            db.add_all([
                Terminal(name="Terminal A", location="RU-SPB"),
                Terminal(name="Terminal B", location="RU-OMS"),
            ])
            db.commit()

        # maybe create a new shipment
        if rnd.random() < 0.5:
            t_id = rnd.choice([t.id for t in db.query(Terminal).all()])
            db.add(Shipment(terminal_id=t_id, vehicle_plate=random_plate(), product=rnd.choice(["diesel", "gasoline"])) )
            db.commit()

        # progress some shipments
        shipments = db.query(Shipment).all()
        for s in shipments:
            if rnd.random() < 0.6:
                s.stage = self._next_stage(s.stage)
        db.commit()

    @staticmethod
    def _next_stage(stage: Stage) -> Stage:
        order = [Stage.request, Stage.gate, Stage.scale, Stage.loading, Stage.paperwork, Stage.exit]
        try:
            idx = order.index(stage)
        except ValueError:
            return Stage.request
        return order[min(idx + 1, len(order) - 1)]


simulator = ShipmentSimulator()


