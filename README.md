# Oil Shipment AI Ops Web Interface

Multilingual (RU/EN) web interface for visualizing the petroleum shipment process, monitoring, AI-driven anomaly detection and forecasting, and incident response orchestration.

## Overview

This project delivers:
- Unified dashboard with tabs: Process, Monitoring, AI & Anomalies, Documents, Security (SIEM/NGFW/VPN)
- AI integration: Isolation Forest, AutoEncoder, NLP (logs), CV hooks (video analytics)
- Automated and manual incident reactions (e.g., block IP, switch to backup, stop operations)
- AuthN ready for mTLS and RBAC guards, with audit logging hooks
- Backend: FastAPI (Python). DB: PostgreSQL. Frontend: React (planned)

## Quick start (backend + PostgreSQL)

Requirements: Docker and Docker Compose.

1. Copy `.env.example` to `.env` and adjust if needed.
2. Start services:
```bash
docker compose up -d --build
```
3. Open API docs: `http://localhost:8000/docs`

## Services

- API (FastAPI): `http://localhost:8000`
- PostgreSQL: `localhost:5432`
- Frontend (Vite): `http://localhost:5173` (or `5174` if port in use)

Default credentials are set via `.env` file.

## Structure

```
backend/
  app/
    core/           # settings, security, RBAC helpers
    routers/        # feature routers (process, monitoring, anomalies, documents, security)
    api/v1/         # API v1 composition
    main.py         # FastAPI app factory and startup
  requirements.txt
  Dockerfile
docker-compose.yml
```

## Next steps

- Scaffold React frontend with tabs and RU/EN i18n
- Implement real integrations (Prometheus/Zabbix, SIEM, OPC UA, NetFlow)
- Add AI workers and models loading
- Implement RBAC persistence and audit log

## Media & Map

- Put demo MP4 files into `backend/app/static/media` to see them on the Media tab.
- Yandex Maps support: set `VITE_YMAPS_API_KEY` in frontend env to enable Yandex map; otherwise OSM/Leaflet fallback is used.


## RU (Кратко)

Веб-интерфейс для визуализации процесса отгрузки нефтепродуктов, мониторинга, выявления и прогнозирования аномалий (ИИ), а также реакции на инциденты. Бэкенд — FastAPI, БД — PostgreSQL. Запуск через Docker Compose. Документация API доступна по адресу `http://localhost:8000/docs`.


