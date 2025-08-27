import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.settings import get_settings
from app.core.logging import setup_logging, get_logger
from app.core.websocket import websocket_manager
from app.api.v1.api import api_router
from app.services.simulator import simulator
from app.services.truck_tracking import truck_tracking_system
from app.services.process_sync import process_sync_service
from app.core.db import engine
from app.core.db import Base as DBBase
import asyncio


settings = get_settings()
setup_logging()
logger = get_logger(__name__)


def create_application() -> FastAPI:
    application = FastAPI(
        title=settings.project_name,
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    allowed_origins = [origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()]
    if not allowed_origins:
        allowed_origins = ["*"]

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(api_router, prefix=settings.api_v1_prefix)
    application.mount("/static", StaticFiles(directory="app/static"), name="static")

    @application.get("/", tags=["meta"]) 
    def root() -> dict:
        return {"service": settings.project_name, "status": "ok"}

    @application.get("/healthz", tags=["meta"]) 
    def health() -> dict:
        return {"status": "healthy"}

    @application.on_event("startup")
    def _start_services() -> None:
        try:
            logger.info("Starting application...")
            # Ensure DB schema exists
            DBBase.metadata.create_all(bind=engine)
            logger.info("Database schema created/updated")
            
            # Start background simulator for shipments
            simulator.start()
            logger.info("Shipment simulator started")
            
            # Start truck tracking system
            asyncio.create_task(truck_tracking_system.start_tracking())
            logger.info("Truck tracking system started")
            
            # Start process synchronization service
            asyncio.create_task(process_sync_service.start_sync())
            logger.info("Process synchronization service started")
            
        except Exception as e:
            logger.error(f"Failed to start application: {e}")
            raise

    @application.on_event("shutdown")
    async def _shutdown() -> None:
        try:
            logger.info("Shutting down application...")
            
            # Stop process synchronization service
            await process_sync_service.stop_sync()
            logger.info("Process synchronization service stopped")
            
            # Stop truck tracking system
            await truck_tracking_system.stop_tracking()
            logger.info("Truck tracking system stopped")
            
            # Shutdown WebSocket connections
            await websocket_manager.shutdown_all(timeout=3.0)
            
            # Stop simulator
            simulator.stop()
            logger.info("Shipment simulator stopped")
            
            logger.info("Application shutdown complete")
        except Exception as e:
            logger.error(f"Error during shutdown: {e}")

    return application


app = create_application()


