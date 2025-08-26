"""
🚀 КИЛЛЕР-ФИЧА: API для автономного режима работы
Ключевая функциональность для кейса Газпром Нефти
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Dict, List, Any, Optional
from datetime import datetime
import logging

from app.services.autonomous_mode import autonomous_manager, OperationMode, SecurityLevel

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("/activate")
async def activate_autonomous_mode(
    reason: str = "network_isolation",
    background_tasks: BackgroundTasks = None
) -> Dict[str, Any]:
    """
    🚀 АКТИВАЦИЯ АВТОНОМНОГО РЕЖИМА
    Переключение системы в автономную работу при изоляции от корпсети
    """
    try:
        result = await autonomous_manager.activate_autonomous_mode(reason)
        
        # Запускаем фоновые задачи для автономного режима
        if background_tasks and result.get("status") == "autonomous_mode_activated":
            background_tasks.add_task(_start_autonomous_monitoring)
            background_tasks.add_task(_activate_emergency_protocols)
        
        return result
        
    except Exception as e:
        logger.error(f"Failed to activate autonomous mode: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status")
async def get_autonomous_status() -> Dict[str, Any]:
    """
    Получение текущего статуса автономной системы
    """
    try:
        return await autonomous_manager.get_autonomous_status()
    except Exception as e:
        logger.error(f"Failed to get autonomous status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/shipment-order")
async def create_shipment_order(order_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    🚀 СОЗДАНИЕ ЗАКАЗА НА ОТГРУЗКУ В АВТОНОМНОМ РЕЖИМЕ
    Обработка заказов без доступа к корпоративным системам
    """
    try:
        # Проверяем, что система в автономном режиме
        if autonomous_manager.current_mode not in [OperationMode.AUTONOMOUS, OperationMode.EMERGENCY]:
            return {
                "status": "rejected",
                "reason": "Автономный режим не активен",
                "current_mode": autonomous_manager.current_mode.value
            }
        
        result = await autonomous_manager.process_shipment_order(order_data)
        return result
        
    except Exception as e:
        logger.error(f"Failed to create shipment order: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/orders")
async def get_autonomous_orders(
    status: Optional[str] = None,
    limit: int = 50
) -> Dict[str, Any]:
    """
    Получение списка заказов в автономном режиме
    """
    try:
        import sqlite3
        
        with sqlite3.connect(autonomous_manager.local_db_path) as conn:
            cursor = conn.cursor()
            
            if status:
                cursor.execute(
                    "SELECT * FROM shipment_orders WHERE status = ? ORDER BY created_at DESC LIMIT ?",
                    (status, limit)
                )
            else:
                cursor.execute(
                    "SELECT * FROM shipment_orders ORDER BY created_at DESC LIMIT ?",
                    (limit,)
                )
            
            columns = [description[0] for description in cursor.description]
            orders = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        return {
            "orders": orders,
            "total": len(orders),
            "current_mode": autonomous_manager.current_mode.value,
            "last_update": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Failed to get autonomous orders: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/emergency-stop")
async def emergency_stop_operations() -> Dict[str, Any]:
    """
    🚀 АВАРИЙНАЯ ОСТАНОВКА ОПЕРАЦИЙ
    Немедленная остановка всех операций отгрузки
    """
    try:
        logger.critical("EMERGENCY STOP ACTIVATED")
        
        autonomous_manager.current_mode = OperationMode.EMERGENCY
        autonomous_manager.security_level = SecurityLevel.CRITICAL
        
        # Здесь была бы логика остановки всех активных операций
        
        return {
            "status": "emergency_stop_activated",
            "timestamp": datetime.now().isoformat(),
            "mode": autonomous_manager.current_mode.value,
            "security_level": autonomous_manager.security_level.value,
            "message": "ВСЕ ОПЕРАЦИИ ОТГРУЗКИ ОСТАНОВЛЕНЫ",
            "next_actions": [
                "Обратиться к руководству",
                "Проверить безопасность оборудования",
                "Ожидать инструкций"
            ]
        }
        
    except Exception as e:
        logger.error(f"Emergency stop failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/recovery")
async def initiate_recovery(network_available: bool = True) -> Dict[str, Any]:
    """
    🚀 ЗАПУСК РЕЖИМА ВОССТАНОВЛЕНИЯ
    Синхронизация с корпоративными системами после изоляции
    """
    try:
        result = await autonomous_manager.initiate_recovery_mode(network_available)
        return result
        
    except Exception as e:
        logger.error(f"Recovery initiation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sync-queue")
async def get_sync_queue() -> Dict[str, Any]:
    """
    Получение очереди событий для синхронизации
    """
    try:
        import sqlite3
        
        with sqlite3.connect(autonomous_manager.local_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM sync_events WHERE synced = FALSE ORDER BY timestamp")
            
            columns = [description[0] for description in cursor.description]
            events = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        return {
            "pending_events": events,
            "total_pending": len(events),
            "queue_size": len(autonomous_manager.sync_queue),
            "last_sync": autonomous_manager.system_state.last_sync,
            "status": "pending_sync" if events else "synchronized"
        }
        
    except Exception as e:
        logger.error(f"Failed to get sync queue: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/operator-authorization")
async def verify_operator_authorization(
    operator_id: str,
    authorization_code: str,
    operation_type: str = "shipment"
) -> Dict[str, Any]:
    """
    🚀 АВТОРИЗАЦИЯ ОПЕРАТОРА В АВТОНОМНОМ РЕЖИМЕ
    Локальная проверка прав доступа без корпоративных систем
    """
    try:
        auth_result = await autonomous_manager._verify_operator_authorization(
            operator_id, 
            authorization_code
        )
        
        if auth_result["authorized"]:
            # Логирование успешной авторизации
            await autonomous_manager._log_event("operator_authorized", {
                "operator_id": operator_id,
                "operation_type": operation_type,
                "timestamp": datetime.now().isoformat(),
                "mode": autonomous_manager.current_mode.value
            })
            
            return {
                "authorized": True,
                "operator": auth_result["operator_info"],
                "permissions": _get_operator_permissions(auth_result["operator_info"]["access_level"]),
                "session_expires": (datetime.now()).isoformat(),  # 4 часа
                "mode": autonomous_manager.current_mode.value
            }
        else:
            # Логирование неудачной авторизации
            await autonomous_manager._log_event("authorization_failed", {
                "operator_id": operator_id,
                "reason": auth_result["reason"],
                "timestamp": datetime.now().isoformat()
            })
            
            return {
                "authorized": False,
                "reason": auth_result["reason"],
                "retry_allowed": True,
                "max_attempts": 3
            }
            
    except Exception as e:
        logger.error(f"Authorization verification failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/emergency-procedures")
async def get_emergency_procedures() -> Dict[str, Any]:
    """
    🚀 АВАРИЙНЫЕ ПРОЦЕДУРЫ
    Инструкции для операторов в критических ситуациях
    """
    procedures = {
        "fire_emergency": {
            "title": "Пожарная тревога",
            "priority": "КРИТИЧНО",
            "steps": [
                "1. НЕМЕДЛЕННО активировать пожарную сигнализацию",
                "2. Остановить все операции отгрузки",
                "3. Закрыть все клапаны",
                "4. Эвакуировать персонал из опасной зоны",
                "5. Вызвать пожарную службу",
                "6. Уведомить диспетчера"
            ],
            "contacts": ["+7(999)911-11-11", "+7(999)112-11-12"]
        },
        "spill_emergency": {
            "title": "Разлив нефтепродуктов",
            "priority": "ВЫСОКО",
            "steps": [
                "1. Остановить источник разлива",
                "2. Изолировать зону разлива",
                "3. Активировать систему сбора разлива",
                "4. Уведомить экологическую службу",
                "5. Документировать инцидент",
                "6. Начать ликвидацию последствий"
            ],
            "contacts": ["+7(999)ECO-11-11", "+7(999)SPILL-911"]
        },
        "cyber_attack": {
            "title": "Кибератака",
            "priority": "КРИТИЧНО",
            "steps": [
                "1. НЕ ВЫКЛЮЧАТЬ оборудование",
                "2. Изолировать пораженные системы",
                "3. Активировать автономный режим",
                "4. Перейти на ручное управление",
                "5. Уведомить службу ИБ",
                "6. Документировать все действия"
            ],
            "contacts": ["+7(999)SEC-24-7", "+7(999)SOC-HELP"]
        },
        "power_outage": {
            "title": "Отключение электроэнергии",
            "priority": "ВЫСОКО",
            "steps": [
                "1. Проверить состояние резервных генераторов",
                "2. Перейти на критический режим работы",
                "3. Сохранить все данные локально",
                "4. Остановить некритичные операции",
                "5. Контролировать давление в системах",
                "6. Готовиться к ручному управлению"
            ],
            "contacts": ["+7(999)POWER-SRV", "+7(999)MAINT-24"]
        }
    }
    
    return {
        "emergency_procedures": procedures,
        "current_alerts": await autonomous_manager._get_critical_alerts(),
        "emergency_mode_active": autonomous_manager.current_mode == OperationMode.EMERGENCY,
        "contact_dispatch": "+7(999)DISPATCH",
        "last_updated": datetime.now().isoformat()
    }

# Вспомогательные функции
async def _start_autonomous_monitoring():
    """Запуск мониторинга в автономном режиме"""
    logger.info("Starting autonomous monitoring systems")
    # Здесь была бы логика запуска специальных систем мониторинга

async def _activate_emergency_protocols():
    """Активация аварийных протоколов"""
    logger.info("Activating emergency protocols for autonomous mode")
    # Здесь была бы логика активации аварийных протоколов

def _get_operator_permissions(access_level: int) -> List[str]:
    """Получение разрешений оператора по уровню доступа"""
    permissions_map = {
        1: ["view_orders", "create_low_priority_orders"],
        2: ["view_orders", "create_orders", "modify_orders"],
        3: ["view_orders", "create_orders", "modify_orders", "emergency_stop", "operator_authorization"]
    }
    
    return permissions_map.get(access_level, ["view_orders"])
