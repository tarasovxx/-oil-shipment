from fastapi import APIRouter, Depends, WebSocket
from app.utils.data_loader import load_json
from app.core.security import require_roles
import asyncio
import random
import time
from app.integrations.netflow import top_talkers


router = APIRouter()


@router.get("/events")
def list_security_events() -> dict:
    data = load_json("security_events.json")
    return data or {"siem": [], "ngfw": []}


@router.post("/react/block-ip")
def react_block_ip(ip: str, principal=Depends(require_roles("operator", "admin"))) -> dict:
    # Placeholder: would call NGFW API
    return {"status": "scheduled", "action": "block_ip", "ip": ip, "by": getattr(principal, "subject", "unknown")}


@router.post("/react/isolate-host")
def react_isolate_host(host: str, principal=Depends(require_roles("operator", "admin"))) -> dict:
    # Placeholder: would call EDR/SDN to isolate
    return {"status": "scheduled", "action": "isolate_host", "host": host, "by": getattr(principal, "subject", "unknown")}


@router.post("/react/failover-service")
def react_failover_service(service: str, principal=Depends(require_roles("operator", "admin"))) -> dict:
    # Placeholder: would trigger failover for a service
    return {"status": "scheduled", "action": "failover_service", "service": service, "by": getattr(principal, "subject", "unknown")}


@router.websocket("/siem/ws")
async def siem_ws(ws: WebSocket) -> None:
    await ws.accept()
    rnd = random.Random(2025)
    events = ["login_failed", "policy_violation", "port_scan", "malware_detected", "vpn_drop"]
    try:
        while True:
            await ws.send_json({
                "ts": int(time.time() * 1000),
                "event": rnd.choice(events),
                "source": rnd.choice(["vpn", "ngfw", "siem"]),
                "severity": rnd.choice(["low", "medium", "high"]),
                "count": rnd.randint(1, 7),
            })
            await asyncio.sleep(2)
    except Exception:
        return


@router.get("/netflow/top")
def get_netflow_top() -> dict:
    return {"items": top_talkers()}

