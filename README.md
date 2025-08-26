# Oil Shipment AI Ops Web Interface

Multilingual (RU/EN) web interface for visualizing the petroleum shipment process, monitoring, AI-driven anomaly detection and forecasting, and incident response orchestration.

## Overview

This project delivers:
- Unified dashboard with tabs: Process, Monitoring, AI & Anomalies, Documents, Security (SIEM/NGFW/VPN)
- AI integration: Isolation Forest, AutoEncoder, NLP (logs), CV hooks (video analytics)
- Automated and manual incident reactions (e.g., block IP, switch to backup, stop operations)
- AuthN ready for mTLS and RBAC guards, with audit logging hooks
- Backend: FastAPI (Python). DB: PostgreSQL. Frontend: React (planned)

## 🚀 Quick Start

### Requirements
- Docker and Docker Compose
- At least 4GB RAM
- Ports 5173, 8000, 5432 available

### Option 1: Quick Start Script (Recommended)
```bash
./start.sh
```

### Option 2: Manual Start
1. Copy environment variables (optional):
```bash
cp env-example.txt .env
```

2. Start all services:
```bash
docker compose up -d --build
```

3. Access the system:
- **Frontend**: http://localhost:5173
- **API Docs**: http://localhost:8000/docs
- **API**: http://localhost:8000

## 🔧 Services & Configuration

### Services
- **Frontend (React + Vite)**: http://localhost:5173
- **API (FastAPI)**: http://localhost:8000
- **PostgreSQL Database**: localhost:5432
- **API Documentation**: http://localhost:8000/docs

### Default Configuration
- Database: `appdb`
- Username: `appuser` 
- Password: `apppassword`
- All settings can be overridden via `.env` file

### 🆕 New API Endpoints (Enhanced)
- `GET /api/v1/process/shipments` - List shipments with filtering & pagination
- `POST /api/v1/process/shipments` - Create new shipment
- `PUT /api/v1/process/shipments/{id}` - Update shipment
- `DELETE /api/v1/process/shipments/{id}` - Delete shipment
- `GET /api/v1/process/stats` - Get shipment statistics

### Improvements Made
- ✅ Enhanced error handling and logging
- ✅ Database connection pooling
- ✅ WebSocket resilience with auto-reconnection
- ✅ CRUD API for shipment management
- ✅ Structured logging system
- ✅ Production-ready configuration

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


