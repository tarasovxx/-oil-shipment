import asyncio
import random
import time
from fastapi import APIRouter, WebSocket
from sqlalchemy.orm import Session

from app.core.db import SessionLocal
from app.core.logging import get_logger
from app.core.websocket import websocket_manager, safe_websocket_send
from app.models import Shipment, Stage
from app.services.process_sync import process_sync_service

logger = get_logger(__name__)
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


async def _snapshot() -> dict:
    """Получение снимка процесса из синхронизированных данных"""
    try:
        # Используем синхронизированные данные процесса
        if process_sync_service.is_syncing:
            return {"stages": await process_sync_service.get_process_data()}
        else:
            # Fallback на базу данных если синхронизация не активна
            with SessionLocal() as db:  # type: Session
                rows = db.query(Shipment).all()
                grouped = {s.value: [] for s in Stage}
                for shipment in rows:
                    grouped[shipment.stage.value].append({
                        "id": shipment.id,
                        "terminal_id": shipment.terminal_id,
                        "vehicle_plate": shipment.vehicle_plate,
                        "product": shipment.product,
                        "stage": shipment.stage.value,
                        "created_at": shipment.created_at.isoformat() if shipment.created_at else None,
                        "updated_at": shipment.updated_at.isoformat() if shipment.updated_at else None,
                    })
                return {"stages": grouped}
    except Exception as e:
        import logging
        logging.error(f"Snapshot error: {e}")
        # Return empty structure on error
        return {"stages": {s.value: [] for s in Stage}}


@router.websocket("/process")
async def process_ws(ws: WebSocket) -> None:
    client_info = f"{ws.client.host}:{ws.client.port}" if ws.client else "unknown"
    
    await ws.accept()
    logger.info(f"Process WebSocket connection accepted from {client_info}")
    
    async with websocket_manager.connection_context(ws):
        try:
            while not websocket_manager.is_shutting_down:
                data = await _snapshot()
                success = await safe_websocket_send(ws, data)
                if not success:
                    break
                await asyncio.sleep(2)
        except Exception as e:
            error_msg = str(e) if str(e) else f"Unknown error: {type(e).__name__}"
            logger.error(f"Process WebSocket error for {client_info}: {error_msg}")
        finally:
            logger.debug(f"Process WebSocket cleanup for {client_info}")


@router.websocket("/metrics")
async def metrics_ws(ws: WebSocket) -> None:
    client_info = f"{ws.client.host}:{ws.client.port}" if ws.client else "unknown"
    logger.info(f"Metrics WebSocket connection accepted from {client_info}")
    
    await ws.accept()
    rnd = random.Random(77)
    cpu = 0.35
    ram = 0.6
    net_in = 12.0
    net_out = 9.5
    
    try:
        while True:
            try:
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
            except Exception as send_error:
                if "ConnectionClosed" in str(type(send_error)) or "websocket" in str(send_error).lower():
                    logger.info(f"Metrics WebSocket connection closed by client {client_info}")
                else:
                    logger.error(f"Metrics WebSocket send error for {client_info}: {send_error}")
                break
    except Exception as e:
        error_msg = str(e) if str(e) else f"Unknown error: {type(e).__name__}"
        logger.error(f"Metrics WebSocket connection error for {client_info}: {error_msg}")
    finally:
        logger.debug(f"Metrics WebSocket connection cleanup for {client_info}")


@router.websocket("/cv")
async def cv_ws(ws: WebSocket) -> None:
    client_info = f"{ws.client.host}:{ws.client.port}" if ws.client else "unknown"
    logger.info(f"CV WebSocket connection accepted from {client_info}")
    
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
    except Exception as e:
        error_msg = str(e) if str(e) else f"Unknown error: {type(e).__name__}"
        logger.error(f"CV WebSocket error for {client_info}: {error_msg}")
    finally:
        logger.debug(f"CV WebSocket connection cleanup for {client_info}")


