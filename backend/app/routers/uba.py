from __future__ import annotations

import asyncio
import random
import time
from typing import List, Dict

from fastapi import APIRouter, WebSocket


router = APIRouter()


def _mock_users() -> List[str]:
    return [
        "operator.alex",
        "operator.maria",
        "operator.lee",
        "admin.irina",
        "auditor.ivan",
    ]


@router.get("/risk")
def get_user_risk() -> Dict[str, List[Dict]]:
    rnd = random.Random(2024)
    users = _mock_users()
    items: List[Dict] = []
    for u in users:
        risk = round(rnd.uniform(0.05, 0.95), 2)
        tier = "low" if risk < 0.33 else ("medium" if risk < 0.66 else "high")
        items.append({"user": u, "risk": risk, "tier": tier, "last_event": int(time.time() * 1000)})
    items.sort(key=lambda x: x["risk"], reverse=True)
    return {"items": items}


@router.get("/sessions")
def get_user_sessions() -> Dict[str, List[Dict]]:
    rnd = random.Random(77)
    sessions: List[Dict] = []
    for u in _mock_users():
        sessions.append({
            "user": u,
            "ip": f"10.0.{rnd.randint(0, 9)}.{rnd.randint(1, 254)}",
            "location": rnd.choice(["HQ", "Branch-1", "VPN", "DC"]),
            "active": rnd.choice([True, True, False]),
            "started_at": int(time.time() * 1000) - rnd.randint(5, 3600) * 1000,
        })
    return {"items": sessions}


@router.websocket("/ws")
async def uba_ws(ws: WebSocket) -> None:
    await ws.accept()
    rnd = random.Random(131)
    actions = ["login", "download", "delete", "policy_change", "escalation", "data_export"]
    try:
        while True:
            user = rnd.choice(_mock_users())
            event = rnd.choice(actions)
            score = round(rnd.uniform(0.0, 1.0), 2)
            await ws.send_json({
                "ts": int(time.time() * 1000),
                "user": user,
                "event": event,
                "score": score,
            })
            await asyncio.sleep(2)
    except Exception:
        return


