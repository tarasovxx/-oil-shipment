from __future__ import annotations

import random
import string
import time
from threading import Thread, Event
from typing import Callable, Optional

from sqlalchemy.orm import Session

from app.core.db import SessionLocal
from app.models import Terminal, Shipment, Stage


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
            return
        self.stop_event.clear()
        self.thread = Thread(target=self._run, daemon=True)
        self.thread.start()

    def stop(self) -> None:
        self.stop_event.set()
        if self.thread:
            self.thread.join(timeout=2)

    def _run(self) -> None:
        rnd = random.Random(123)
        while not self.stop_event.is_set():
            with SessionLocal() as db:
                self._tick(db, rnd)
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


