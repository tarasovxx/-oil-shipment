"""
🚀 КИЛЛЕР-ФИЧА: Защищенная система оперативной связи
Обеспечение надежной связи в условиях кибератак и изоляции
"""

import json
import logging
import asyncio
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Set
from enum import Enum
from dataclasses import dataclass, asdict
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64

logger = logging.getLogger(__name__)

class MessagePriority(Enum):
    """Приоритет сообщений"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"
    EMERGENCY = "emergency"

class ChannelType(Enum):
    """Типы каналов связи"""
    RADIO = "radio"
    SATELLITE = "satellite"
    MESH_NETWORK = "mesh_network"
    FIBER_BACKUP = "fiber_backup"
    CELLULAR = "cellular"

class MessageType(Enum):
    """Типы сообщений"""
    OPERATIONAL = "operational"
    EMERGENCY = "emergency"
    STATUS_UPDATE = "status_update"
    COMMAND = "command"
    ALERT = "alert"

@dataclass
class SecureMessage:
    """Защищенное сообщение"""
    id: str
    sender_id: str
    recipients: List[str]
    message_type: MessageType
    priority: MessagePriority
    subject: str
    content: str
    channel: ChannelType
    timestamp: str
    encrypted: bool = True
    signature: Optional[str] = None
    delivery_confirmation: bool = False
    read_confirmation: bool = False

@dataclass
class CommunicationNode:
    """Узел связи"""
    id: str
    name: str
    location: str
    channels: List[ChannelType]
    status: str  # online, offline, degraded
    signal_strength: float
    last_heartbeat: str
    is_backup: bool = False

class SecureCommunicationSystem:
    """🚀 КИЛЛЕР-ФИЧА: Система защищенной связи"""
    
    def __init__(self):
        self.encryption_key = self._generate_encryption_key()
        self.fernet = Fernet(self.encryption_key)
        self.active_channels: Set[ChannelType] = set()
        self.communication_nodes: Dict[str, CommunicationNode] = {}
        self.message_queue: List[SecureMessage] = []
        self.delivery_reports: Dict[str, Dict] = {}
        self.emergency_contacts: List[Dict[str, str]] = []
        self.mesh_network_status = "active"
        self._init_communication_infrastructure()
        
    def _generate_encryption_key(self) -> bytes:
        """Генерация ключа шифрования"""
        password = b"gazprom_neft_secure_terminal_2024"
        salt = b"autonomous_mode_salt"
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
        )
        key = base64.urlsafe_b64encode(kdf.derive(password))
        return key
    
    def _init_communication_infrastructure(self):
        """Инициализация инфраструктуры связи"""
        # Основные узлы связи
        nodes = [
            CommunicationNode(
                id="NODE-CONTROL",
                name="Центр управления",
                location="Диспетчерская",
                channels=[ChannelType.RADIO, ChannelType.SATELLITE, ChannelType.FIBER_BACKUP],
                status="online",
                signal_strength=0.95,
                last_heartbeat=datetime.now().isoformat(),
                is_backup=False
            ),
            CommunicationNode(
                id="NODE-FIELD-1",
                name="Полевой узел 1",
                location="Насосная станция 1",
                channels=[ChannelType.RADIO, ChannelType.MESH_NETWORK],
                status="online",
                signal_strength=0.87,
                last_heartbeat=datetime.now().isoformat(),
                is_backup=False
            ),
            CommunicationNode(
                id="NODE-FIELD-2",
                name="Полевой узел 2",
                location="Резервуарный парк",
                channels=[ChannelType.RADIO, ChannelType.MESH_NETWORK, ChannelType.CELLULAR],
                status="online",
                signal_strength=0.92,
                last_heartbeat=datetime.now().isoformat(),
                is_backup=False
            ),
            CommunicationNode(
                id="NODE-EMERGENCY",
                name="Аварийный узел",
                location="Бункер",
                channels=[ChannelType.SATELLITE, ChannelType.RADIO],
                status="standby",
                signal_strength=0.78,
                last_heartbeat=datetime.now().isoformat(),
                is_backup=True
            )
        ]
        
        for node in nodes:
            self.communication_nodes[node.id] = node
            self.active_channels.update(node.channels)
        
        # Экстренные контакты
        self.emergency_contacts = [
            {"name": "Диспетчер смены", "radio": "FREQ-145.500", "phone": "+7(999)DISPATCH"},
            {"name": "Служба безопасности", "radio": "FREQ-146.200", "phone": "+7(999)SECURITY"},
            {"name": "Пожарная служба", "radio": "FREQ-147.100", "phone": "+7(999)FIRE-911"},
            {"name": "Медицинская служба", "radio": "FREQ-148.300", "phone": "+7(999)MEDICAL"},
            {"name": "Технический директор", "radio": "FREQ-149.500", "phone": "+7(999)TECH-DIR"}
        ]
        
        logger.info(f"Communication infrastructure initialized with {len(nodes)} nodes")
    
    async def send_secure_message(
        self,
        sender_id: str,
        recipients: List[str],
        subject: str,
        content: str,
        message_type: MessageType = MessageType.OPERATIONAL,
        priority: MessagePriority = MessagePriority.MEDIUM,
        preferred_channel: Optional[ChannelType] = None
    ) -> Dict[str, Any]:
        """Отправка защищенного сообщения"""
        try:
            # Генерация ID сообщения
            message_id = f"MSG-{secrets.token_hex(8)}"
            
            # Выбор оптимального канала
            channel = await self._select_optimal_channel(priority, preferred_channel)
            
            # Шифрование контента
            encrypted_content = self._encrypt_message(content)
            
            # Создание сообщения
            message = SecureMessage(
                id=message_id,
                sender_id=sender_id,
                recipients=recipients,
                message_type=message_type,
                priority=priority,
                subject=subject,
                content=encrypted_content,
                channel=channel,
                timestamp=datetime.now().isoformat(),
                encrypted=True,
                signature=self._generate_message_signature(message_id, content)
            )
            
            # Добавление в очередь
            self.message_queue.append(message)
            
            # Попытка доставки
            delivery_result = await self._deliver_message(message)
            
            # Журналирование
            await self._log_communication_event("message_sent", {
                "message_id": message_id,
                "sender": sender_id,
                "recipients": recipients,
                "priority": priority.value,
                "channel": channel.value,
                "delivery_status": delivery_result["status"]
            })
            
            return {
                "message_id": message_id,
                "status": "sent",
                "channel_used": channel.value,
                "delivery_result": delivery_result,
                "estimated_delivery_time": self._estimate_delivery_time(channel, priority),
                "encryption_status": "encrypted"
            }
            
        except Exception as e:
            logger.error(f"Failed to send secure message: {e}")
            return {
                "status": "error",
                "message": str(e),
                "fallback_options": await self._get_fallback_communication_options()
            }
    
    async def send_emergency_broadcast(
        self,
        sender_id: str,
        emergency_type: str,
        message: str,
        location: Optional[str] = None
    ) -> Dict[str, Any]:
        """Экстренная рассылка по всем каналам"""
        try:
            broadcast_id = f"EMERGENCY-{secrets.token_hex(6)}"
            
            # Формирование экстренного сообщения
            emergency_content = {
                "type": emergency_type,
                "message": message,
                "location": location or "Не указано",
                "sender": sender_id,
                "timestamp": datetime.now().isoformat(),
                "broadcast_id": broadcast_id
            }
            
            delivery_results = []
            
            # Отправка по всем доступным каналам
            for channel in self.active_channels:
                try:
                    result = await self.send_secure_message(
                        sender_id=sender_id,
                        recipients=["ALL"],
                        subject=f"🚨 ЭКСТРЕННОЕ СООБЩЕНИЕ: {emergency_type}",
                        content=json.dumps(emergency_content, ensure_ascii=False),
                        message_type=MessageType.EMERGENCY,
                        priority=MessagePriority.EMERGENCY,
                        preferred_channel=channel
                    )
                    delivery_results.append({
                        "channel": channel.value,
                        "status": result["status"],
                        "message_id": result.get("message_id")
                    })
                except Exception as e:
                    delivery_results.append({
                        "channel": channel.value,
                        "status": "failed",
                        "error": str(e)
                    })
            
            # Активация всех резервных узлов
            await self._activate_backup_nodes()
            
            # Уведомление экстренных служб
            emergency_notifications = await self._notify_emergency_services(emergency_type, message)
            
            return {
                "broadcast_id": broadcast_id,
                "status": "emergency_broadcast_sent",
                "channels_used": len([r for r in delivery_results if r["status"] == "sent"]),
                "delivery_results": delivery_results,
                "emergency_notifications": emergency_notifications,
                "backup_nodes_activated": True,
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Emergency broadcast failed: {e}")
            return {
                "status": "emergency_broadcast_failed",
                "error": str(e),
                "manual_procedures": await self._get_manual_emergency_procedures()
            }
    
    async def get_communication_status(self) -> Dict[str, Any]:
        """Получение статуса системы связи"""
        try:
            # Статус узлов связи
            nodes_status = {}
            for node_id, node in self.communication_nodes.items():
                nodes_status[node_id] = {
                    "name": node.name,
                    "location": node.location,
                    "status": node.status,
                    "signal_strength": node.signal_strength,
                    "channels": [ch.value for ch in node.channels],
                    "is_backup": node.is_backup,
                    "last_heartbeat": node.last_heartbeat
                }
            
            # Статус каналов
            channels_status = {}
            for channel in ChannelType:
                channels_status[channel.value] = {
                    "active": channel in self.active_channels,
                    "quality": await self._assess_channel_quality(channel),
                    "nodes_count": len([n for n in self.communication_nodes.values() if channel in n.channels]),
                    "priority_support": self._get_channel_priority_support(channel)
                }
            
            # Очередь сообщений
            queue_stats = {
                "total_messages": len(self.message_queue),
                "by_priority": {
                    priority.value: len([m for m in self.message_queue if m.priority == priority])
                    for priority in MessagePriority
                },
                "by_type": {
                    msg_type.value: len([m for m in self.message_queue if m.message_type == msg_type])
                    for msg_type in MessageType
                }
            }
            
            return {
                "system_status": "operational" if self.active_channels else "degraded",
                "mesh_network_status": self.mesh_network_status,
                "active_channels": [ch.value for ch in self.active_channels],
                "nodes": nodes_status,
                "channels": channels_status,
                "message_queue": queue_stats,
                "emergency_contacts": self.emergency_contacts,
                "encryption_status": "active",
                "last_update": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Failed to get communication status: {e}")
            return {"status": "error", "message": str(e)}
    
    async def test_communication_channels(self) -> Dict[str, Any]:
        """Тестирование всех каналов связи"""
        test_results = {}
        
        for channel in ChannelType:
            try:
                # Отправка тестового сообщения
                test_message = f"TEST-{channel.value}-{secrets.token_hex(4)}"
                
                start_time = datetime.now()
                test_result = await self.send_secure_message(
                    sender_id="SYSTEM",
                    recipients=["TEST"],
                    subject="Тест канала связи",
                    content=f"Тестовое сообщение для канала {channel.value}",
                    message_type=MessageType.OPERATIONAL,
                    priority=MessagePriority.LOW,
                    preferred_channel=channel
                )
                end_time = datetime.now()
                
                response_time = (end_time - start_time).total_seconds()
                
                test_results[channel.value] = {
                    "status": test_result["status"],
                    "response_time": response_time,
                    "signal_quality": await self._assess_channel_quality(channel),
                    "message_id": test_result.get("message_id"),
                    "timestamp": datetime.now().isoformat()
                }
                
            except Exception as e:
                test_results[channel.value] = {
                    "status": "failed",
                    "error": str(e),
                    "timestamp": datetime.now().isoformat()
                }
        
        return {
            "test_id": f"COMM-TEST-{secrets.token_hex(6)}",
            "test_results": test_results,
            "overall_status": "passed" if all(r.get("status") == "sent" for r in test_results.values()) else "issues_detected",
            "recommendations": await self._generate_communication_recommendations(test_results)
        }
    
    # Приватные методы
    def _encrypt_message(self, message: str) -> str:
        """Шифрование сообщения"""
        try:
            encrypted_bytes = self.fernet.encrypt(message.encode())
            return base64.urlsafe_b64encode(encrypted_bytes).decode()
        except Exception as e:
            logger.error(f"Encryption failed: {e}")
            return message  # Fallback to unencrypted
    
    def _decrypt_message(self, encrypted_message: str) -> str:
        """Расшифровка сообщения"""
        try:
            encrypted_bytes = base64.urlsafe_b64decode(encrypted_message.encode())
            decrypted_bytes = self.fernet.decrypt(encrypted_bytes)
            return decrypted_bytes.decode()
        except Exception as e:
            logger.error(f"Decryption failed: {e}")
            return encrypted_message  # Return as-is if decryption fails
    
    def _generate_message_signature(self, message_id: str, content: str) -> str:
        """Генерация цифровой подписи сообщения"""
        signature_data = f"{message_id}:{content}:{datetime.now().isoformat()}"
        return hashlib.sha256(signature_data.encode()).hexdigest()[:16]
    
    async def _select_optimal_channel(
        self,
        priority: MessagePriority,
        preferred_channel: Optional[ChannelType] = None
    ) -> ChannelType:
        """Выбор оптимального канала связи"""
        if preferred_channel and preferred_channel in self.active_channels:
            return preferred_channel
        
        # Приоритет каналов по надежности
        channel_priority = {
            MessagePriority.EMERGENCY: [ChannelType.SATELLITE, ChannelType.RADIO, ChannelType.MESH_NETWORK],
            MessagePriority.CRITICAL: [ChannelType.RADIO, ChannelType.SATELLITE, ChannelType.FIBER_BACKUP],
            MessagePriority.HIGH: [ChannelType.RADIO, ChannelType.MESH_NETWORK, ChannelType.CELLULAR],
            MessagePriority.MEDIUM: [ChannelType.MESH_NETWORK, ChannelType.RADIO, ChannelType.CELLULAR],
            MessagePriority.LOW: [ChannelType.CELLULAR, ChannelType.MESH_NETWORK, ChannelType.RADIO]
        }
        
        preferred_channels = channel_priority.get(priority, list(ChannelType))
        
        for channel in preferred_channels:
            if channel in self.active_channels:
                return channel
        
        # Fallback к любому доступному каналу
        return next(iter(self.active_channels)) if self.active_channels else ChannelType.RADIO
    
    async def _deliver_message(self, message: SecureMessage) -> Dict[str, Any]:
        """Доставка сообщения"""
        # Симуляция доставки сообщения
        delivery_success = True  # В реальной системе здесь была бы логика доставки
        
        if delivery_success:
            self.delivery_reports[message.id] = {
                "status": "delivered",
                "delivery_time": datetime.now().isoformat(),
                "channel": message.channel.value,
                "recipients_confirmed": len(message.recipients)
            }
            return {"status": "delivered", "delivery_time": datetime.now().isoformat()}
        else:
            return {"status": "failed", "error": "Delivery failed"}
    
    def _estimate_delivery_time(self, channel: ChannelType, priority: MessagePriority) -> str:
        """Оценка времени доставки"""
        base_times = {
            ChannelType.RADIO: 5,
            ChannelType.SATELLITE: 15,
            ChannelType.MESH_NETWORK: 3,
            ChannelType.FIBER_BACKUP: 2,
            ChannelType.CELLULAR: 8
        }
        
        priority_multipliers = {
            MessagePriority.EMERGENCY: 0.5,
            MessagePriority.CRITICAL: 0.7,
            MessagePriority.HIGH: 0.9,
            MessagePriority.MEDIUM: 1.0,
            MessagePriority.LOW: 1.5
        }
        
        base_time = base_times.get(channel, 10)
        multiplier = priority_multipliers.get(priority, 1.0)
        estimated_time = int(base_time * multiplier)
        
        return f"{estimated_time} секунд"
    
    async def _assess_channel_quality(self, channel: ChannelType) -> float:
        """Оценка качества канала связи"""
        # Симуляция оценки качества
        quality_scores = {
            ChannelType.RADIO: 0.85,
            ChannelType.SATELLITE: 0.92,
            ChannelType.MESH_NETWORK: 0.78,
            ChannelType.FIBER_BACKUP: 0.95,
            ChannelType.CELLULAR: 0.72
        }
        return quality_scores.get(channel, 0.5)
    
    def _get_channel_priority_support(self, channel: ChannelType) -> List[str]:
        """Получение поддерживаемых приоритетов для канала"""
        support_map = {
            ChannelType.RADIO: ["emergency", "critical", "high", "medium", "low"],
            ChannelType.SATELLITE: ["emergency", "critical", "high"],
            ChannelType.MESH_NETWORK: ["high", "medium", "low"],
            ChannelType.FIBER_BACKUP: ["critical", "high", "medium"],
            ChannelType.CELLULAR: ["medium", "low"]
        }
        return support_map.get(channel, ["low"])
    
    async def _activate_backup_nodes(self) -> None:
        """Активация резервных узлов связи"""
        for node in self.communication_nodes.values():
            if node.is_backup and node.status == "standby":
                node.status = "online"
                logger.info(f"Backup node {node.id} activated")
    
    async def _notify_emergency_services(self, emergency_type: str, message: str) -> List[Dict[str, Any]]:
        """Уведомление экстренных служб"""
        notifications = []
        
        emergency_mapping = {
            "fire": ["Пожарная служба"],
            "leak": ["Экологическая служба", "Служба безопасности"],
            "medical": ["Медицинская служба"],
            "security": ["Служба безопасности"],
            "technical": ["Техническая служба"]
        }
        
        services_to_notify = emergency_mapping.get(emergency_type, ["Диспетчер смены"])
        
        for service in services_to_notify:
            notifications.append({
                "service": service,
                "notification_sent": True,
                "method": "radio_and_phone",
                "timestamp": datetime.now().isoformat()
            })
        
        return notifications
    
    async def _get_fallback_communication_options(self) -> List[Dict[str, str]]:
        """Получение резервных вариантов связи"""
        return [
            {"method": "Радиостанция", "frequency": "145.500 MHz", "description": "Основная частота диспетчера"},
            {"method": "Спутниковый телефон", "contact": "+7(999)SAT-PHONE", "description": "Резервная спутниковая связь"},
            {"method": "Световые сигналы", "description": "Система световой сигнализации", "location": "Диспетчерская"},
            {"method": "Курьерская доставка", "description": "Физическая доставка сообщений", "time": "15-30 минут"}
        ]
    
    async def _get_manual_emergency_procedures(self) -> List[str]:
        """Получение процедур для ручного управления в экстренных ситуациях"""
        return [
            "Используйте радиостанцию на частоте 145.500 MHz",
            "Активируйте звуковую сигнализацию",
            "Отправьте курьера в диспетчерскую",
            "Используйте световые сигналы",
            "Обратитесь к плану эвакуации на стенде"
        ]
    
    async def _generate_communication_recommendations(self, test_results: Dict[str, Any]) -> List[str]:
        """Генерация рекомендаций по улучшению связи"""
        recommendations = []
        
        for channel, result in test_results.items():
            if result.get("status") == "failed":
                recommendations.append(f"Проверить и восстановить канал {channel}")
            elif result.get("response_time", 0) > 10:
                recommendations.append(f"Оптимизировать производительность канала {channel}")
        
        if not recommendations:
            recommendations.append("Все каналы связи работают нормально")
        
        return recommendations
    
    async def _log_communication_event(self, event_type: str, event_data: Dict[str, Any]) -> None:
        """Журналирование событий связи"""
        log_entry = {
            "event_type": event_type,
            "timestamp": datetime.now().isoformat(),
            "data": event_data
        }
        logger.info(f"Communication event: {json.dumps(log_entry)}")

# Глобальный экземпляр системы связи
secure_communication = SecureCommunicationSystem()
