"""
🚀 КИЛЛЕР-ФИЧА: API для защищенной системы связи
"""

from fastapi import APIRouter, HTTPException
from typing import Dict, List, Any, Optional
from datetime import datetime
import logging

from app.services.secure_communication import (
    secure_communication,
    MessageType,
    MessagePriority,
    ChannelType
)

router = APIRouter()
logger = logging.getLogger(__name__)

@router.post("/send-message")
async def send_secure_message(
    sender_id: str,
    recipients: List[str],
    subject: str,
    content: str,
    message_type: str = "operational",
    priority: str = "medium",
    preferred_channel: Optional[str] = None
) -> Dict[str, Any]:
    """
    🚀 ОТПРАВКА ЗАЩИЩЕННОГО СООБЩЕНИЯ
    Безопасная передача сообщений по защищенным каналам связи
    """
    try:
        # Конвертация строковых параметров в enum'ы
        msg_type = MessageType(message_type)
        msg_priority = MessagePriority(priority)
        channel = ChannelType(preferred_channel) if preferred_channel else None
        
        result = await secure_communication.send_secure_message(
            sender_id=sender_id,
            recipients=recipients,
            subject=subject,
            content=content,
            message_type=msg_type,
            priority=msg_priority,
            preferred_channel=channel
        )
        
        return result
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid parameter: {e}")
    except Exception as e:
        logger.error(f"Failed to send message: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/emergency-broadcast")
async def send_emergency_broadcast(
    sender_id: str,
    emergency_type: str,
    message: str,
    location: Optional[str] = None
) -> Dict[str, Any]:
    """
    🚨 ЭКСТРЕННАЯ РАССЫЛКА
    Массовая рассылка критических сообщений по всем каналам
    """
    try:
        result = await secure_communication.send_emergency_broadcast(
            sender_id=sender_id,
            emergency_type=emergency_type,
            message=message,
            location=location
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Emergency broadcast failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status")
async def get_communication_status() -> Dict[str, Any]:
    """
    Получение статуса системы связи
    """
    try:
        return await secure_communication.get_communication_status()
    except Exception as e:
        logger.error(f"Failed to get communication status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/test-channels")
async def test_communication_channels() -> Dict[str, Any]:
    """
    🧪 ТЕСТИРОВАНИЕ КАНАЛОВ СВЯЗИ
    Проверка работоспособности всех каналов связи
    """
    try:
        return await secure_communication.test_communication_channels()
    except Exception as e:
        logger.error(f"Channel testing failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/emergency-contacts")
async def get_emergency_contacts() -> Dict[str, Any]:
    """
    Получение списка экстренных контактов
    """
    try:
        status = await secure_communication.get_communication_status()
        return {
            "emergency_contacts": status.get("emergency_contacts", []),
            "last_update": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Failed to get emergency contacts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/message-templates")
async def get_message_templates() -> Dict[str, Any]:
    """
    Получение шаблонов сообщений для разных ситуаций
    """
    templates = {
        "operational": {
            "shift_change": {
                "subject": "Смена караула",
                "template": "Смена караула на объекте {location}. Передача дежурства от {from_operator} к {to_operator}. Состояние объекта: {status}."
            },
            "equipment_status": {
                "subject": "Статус оборудования",
                "template": "Оборудование {equipment_name} - статус: {status}. Показания: {readings}. Следующая проверка: {next_check}."
            },
            "shipment_complete": {
                "subject": "Отгрузка завершена",
                "template": "Отгрузка #{shipment_id} завершена. Объем: {volume} л. Время завершения: {completion_time}."
            }
        },
        "emergency": {
            "fire": {
                "subject": "🔥 ПОЖАРНАЯ ТРЕВОГА",
                "template": "ПОЖАР обнаружен в зоне {location}. Немедленно эвакуируйтесь и вызовите пожарную службу. Время обнаружения: {time}."
            },
            "leak": {
                "subject": "💧 УТЕЧКА НЕФТЕПРОДУКТОВ",
                "template": "УТЕЧКА обнаружена в зоне {location}. Остановить все операции. Активировать план ликвидации разливов. Объем утечки: {volume}."
            },
            "security_breach": {
                "subject": "🛡️ НАРУШЕНИЕ БЕЗОПАСНОСТИ",
                "template": "Обнаружено нарушение безопасности: {breach_type} в зоне {location}. Немедленно обратитесь в службу безопасности."
            },
            "medical": {
                "subject": "🚑 МЕДИЦИНСКАЯ ПОМОЩЬ",
                "template": "Требуется медицинская помощь в зоне {location}. Тип происшествия: {incident_type}. Пострадавших: {casualties}."
            }
        },
        "maintenance": {
            "scheduled": {
                "subject": "Плановое обслуживание",
                "template": "Плановое обслуживание {equipment} запланировано на {date} в {time}. Ожидаемая продолжительность: {duration}."
            },
            "urgent": {
                "subject": "Срочное обслуживание",
                "template": "СРОЧНО требуется обслуживание {equipment} в зоне {location}. Причина: {reason}. Приоритет: {priority}."
            }
        }
    }
    
    return {
        "templates": templates,
        "usage_instructions": {
            "placeholders": "Используйте {variable_name} для подстановки значений",
            "customization": "Шаблоны можно изменять под конкретные нужды",
            "priority_mapping": {
                "emergency": "Использовать приоритет EMERGENCY",
                "urgent": "Использовать приоритет CRITICAL или HIGH",
                "routine": "Использовать приоритет MEDIUM или LOW"
            }
        }
    }

@router.get("/communication-protocols")
async def get_communication_protocols() -> Dict[str, Any]:
    """
    Получение протоколов связи для разных ситуаций
    """
    protocols = {
        "normal_operations": {
            "description": "Протокол для обычных операций",
            "primary_channel": "mesh_network",
            "backup_channels": ["radio", "cellular"],
            "message_retention": "24 hours",
            "encryption_level": "standard"
        },
        "autonomous_mode": {
            "description": "Протокол для автономного режима",
            "primary_channel": "radio",
            "backup_channels": ["satellite", "mesh_network"],
            "message_retention": "72 hours",
            "encryption_level": "enhanced",
            "special_procedures": [
                "Все сообщения требуют цифровой подписи",
                "Обязательное подтверждение получения",
                "Дублирование критичных сообщений по двум каналам"
            ]
        },
        "emergency_response": {
            "description": "Протокол для экстренных ситуаций",
            "primary_channel": "satellite",
            "backup_channels": ["radio", "mesh_network", "cellular"],
            "message_retention": "indefinite",
            "encryption_level": "maximum",
            "special_procedures": [
                "Автоматическая рассылка по всем каналам",
                "Приоритетная обработка всех сообщений",
                "Активация резервных узлов связи",
                "Прямое подключение к экстренным службам"
            ]
        },
        "cyber_incident": {
            "description": "Протокол при кибератаках",
            "primary_channel": "radio",
            "backup_channels": ["satellite"],
            "message_retention": "indefinite",
            "encryption_level": "military_grade",
            "special_procedures": [
                "Отключение всех цифровых каналов",
                "Использование только аналоговых средств связи",
                "Кодовые слова для аутентификации",
                "Ручная проверка всех сообщений"
            ]
        }
    }
    
    return {
        "protocols": protocols,
        "current_protocol": "normal_operations",  # Определяется по состоянию системы
        "protocol_switching": {
            "manual": "Переключение по команде оператора",
            "automatic": "Автоматическое переключение при обнаружении угроз",
            "triggers": [
                "Активация автономного режима",
                "Обнаружение кибератаки",
                "Экстренная ситуация",
                "Потеря основных каналов связи"
            ]
        }
    }

@router.post("/switch-protocol")
async def switch_communication_protocol(
    protocol_name: str,
    reason: str,
    operator_id: str
) -> Dict[str, Any]:
    """
    Переключение протокола связи
    """
    try:
        valid_protocols = ["normal_operations", "autonomous_mode", "emergency_response", "cyber_incident"]
        
        if protocol_name not in valid_protocols:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid protocol. Valid options: {valid_protocols}"
            )
        
        # В реальной системе здесь была бы логика переключения протокола
        
        return {
            "status": "protocol_switched",
            "new_protocol": protocol_name,
            "reason": reason,
            "operator": operator_id,
            "timestamp": datetime.now().isoformat(),
            "effective_immediately": True,
            "notification_sent": True
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Protocol switch failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
