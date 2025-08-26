import asyncio
import random
import time
from fastapi import APIRouter, WebSocket
from sqlalchemy.orm import Session

from app.core.db import SessionLocal
from app.models import Shipment, Stage
try:
    from app.services.yolo import load_net, run_yolo_on_frame, model_available
except Exception:
    load_net = None  # type: ignore
    run_yolo_on_frame = None  # type: ignore
    def model_available() -> bool:  # type: ignore
        return False
from pathlib import Path
import cv2  # type: ignore


router = APIRouter()


def _snapshot() -> dict:
    with SessionLocal() as db:  # type: Session
        rows = db.query(Shipment).all()
        grouped = {s.value: [] for s in Stage}
        for s in rows:
            grouped[s.stage.value].append({
                "id": s.id,
                "terminal_id": s.terminal_id,
                "vehicle_plate": s.vehicle_plate,
                "product": s.product,
                "stage": s.stage.value,
            })
        return {"stages": grouped}


@router.websocket("/process")
async def process_ws(ws: WebSocket) -> None:
    await ws.accept()
    try:
        while True:
            await ws.send_json(_snapshot())
            await asyncio.sleep(2)
    except Exception:
        # Client disconnected or transport error; just exit loop
        return


@router.websocket("/metrics")
async def metrics_ws(ws: WebSocket) -> None:
    await ws.accept()
    rnd = random.Random(77)
    cpu = 0.35
    ram = 0.6
    net_in = 12.0
    net_out = 9.5
    try:
        while True:
            # random walk
            cpu = max(0.0, min(1.0, cpu + rnd.uniform(-0.01, 0.01)))
            ram = max(0.0, min(1.0, ram + rnd.uniform(-0.008, 0.008)))
            net_in = max(0.1, net_in + rnd.uniform(-0.3, 0.3))
            net_out = max(0.1, net_out + rnd.uniform(-0.25, 0.25))
            now = int(time.time() * 1000)
            await ws.send_json({
                "ts": now,
                "cpu": round(cpu, 3),
                "ram": round(ram, 3),
                "in": round(net_in, 3),
                "out": round(net_out, 3),
            })
            await asyncio.sleep(1)
    except Exception:
        return


@router.websocket("/cv")
async def cv_ws(ws: WebSocket) -> None:
    await ws.accept()
    rnd = random.Random(1312)
    cameras = [
        {"id": "cam-a", "name": "Gate Cam", "lat": 59.933, "lng": 30.306},
        {"id": "cam-b", "name": "Scale Cam", "lat": 59.935, "lng": 30.31},
        {"id": "cam-c", "name": "Loading Cam", "lat": 59.931, "lng": 30.312},
    ]
    events = ["intrusion", "no_operator", "vehicle_misalign", "helmet_missing"]
    try:
        oil_path = Path(__file__).resolve().parent.parent / "static" / "media" / "oil_loading.mp4"
        if model_available() and oil_path.exists() and load_net and run_yolo_on_frame:
            net, output_layers, classes = load_net()
            cap = cv2.VideoCapture(str(oil_path))
            if not cap.isOpened():
                # Retry once
                cap.open(str(oil_path))
            cam = cameras[1]
            miss = 0
            while True:
                ok, frame = cap.read()
                if not ok:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    continue
                detections = run_yolo_on_frame(net, output_layers, classes, frame, conf_threshold=0.15)
                sent = False
                for det in detections:
                    if det.get("class") in {"car", "truck", "bus"}:
                        await ws.send_json({
                            "ts": int(time.time() * 1000),
                            "camera": cam,
                            "event": det.get("class"),
                            "probability": det.get("confidence", 0.0),
                            "bbox": det.get("bbox", {}),
                        })
                        sent = True
                if not sent:
                    miss += 1
                    if miss % 10 == 0:
                        await ws.send_json({
                            "ts": int(time.time() * 1000),
                            "camera": cam,
                            "event": "heartbeat",
                            "probability": 0.0,
                            "bbox": {},
                        })
                await asyncio.sleep(0.2)
        else:
            while True:
                cam = rnd.choice(cameras)
                ev = rnd.choice(events)
                bbox = {
                    "x": round(rnd.uniform(0.1, 0.7), 3),
                    "y": round(rnd.uniform(0.1, 0.7), 3),
                    "w": round(rnd.uniform(0.1, 0.3), 3),
                    "h": round(rnd.uniform(0.1, 0.3), 3),
                }
                await ws.send_json({
                    "ts": int(time.time() * 1000),
                    "camera": cam,
                    "event": ev,
                    "probability": round(rnd.uniform(0.6, 0.98), 2),
                    "bbox": bbox,
                })
                await asyncio.sleep(2)
    except Exception:
        return


