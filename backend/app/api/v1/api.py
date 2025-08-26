from fastapi import APIRouter

from app.routers import process, monitoring, anomalies, documents, security, ws, map as map_router, media, uba, analytics


api_router = APIRouter()
api_router.include_router(process.router, prefix="/process", tags=["process"]) 
api_router.include_router(monitoring.router, prefix="/monitoring", tags=["monitoring"]) 
api_router.include_router(anomalies.router, prefix="/anomalies", tags=["anomalies"]) 
api_router.include_router(documents.router, prefix="/documents", tags=["documents"]) 
api_router.include_router(security.router, prefix="/security", tags=["security"]) 
api_router.include_router(ws.router, prefix="/ws", tags=["ws"]) 
api_router.include_router(map_router.router, prefix="/map", tags=["map"]) 
api_router.include_router(media.router, prefix="/media", tags=["media"]) 
api_router.include_router(uba.router, prefix="/uba", tags=["uba"]) 
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"]) 


