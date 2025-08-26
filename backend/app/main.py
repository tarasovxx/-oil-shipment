from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.settings import get_settings
from app.api.v1.api import api_router
from app.services.simulator import simulator
from app.core.db import engine
from app.core.db import Base as DBBase


settings = get_settings()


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
    def _start_simulator() -> None:
        # Ensure DB schema exists
        DBBase.metadata.create_all(bind=engine)
        # Start background simulator for shipments
        simulator.start()

    @application.on_event("shutdown")
    def _stop_simulator() -> None:
        simulator.stop()

    return application


app = create_application()


