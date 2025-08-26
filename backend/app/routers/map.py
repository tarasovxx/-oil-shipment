from fastapi import APIRouter


router = APIRouter()


@router.get("/layout")
def get_layout() -> dict:
    # Simplified terminal layout schema for map overlays
    return {
        "center": {"lat": 59.933, "lng": 30.31, "zoom": 15},
        "areas": [
            {"id": "gate", "name": "Gate", "polygon": [[59.934, 30.307], [59.934, 30.308], [59.933, 30.308], [59.933, 30.307]]},
            {"id": "scale", "name": "Scale", "polygon": [[59.935, 30.309], [59.935, 30.311], [59.934, 30.311], [59.934, 30.309]]},
            {"id": "loading", "name": "Loading", "polygon": [[59.932, 30.312], [59.932, 30.314], [59.931, 30.314], [59.931, 30.312]]},
        ],
        "cameras": [
            {"id": "cam-a", "name": "Gate Cam", "lat": 59.933, "lng": 30.306},
            {"id": "cam-b", "name": "Scale Cam", "lat": 59.935, "lng": 30.31},
            {"id": "cam-c", "name": "Loading Cam", "lat": 59.931, "lng": 30.312},
        ],
    }


