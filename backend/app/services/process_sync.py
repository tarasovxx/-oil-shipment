"""
Сервис синхронизации процесса отгрузки с трекингом грузовиков
Обеспечивает соответствие между этапами отгрузки и статусами грузовиков
"""

import asyncio
import logging
import random
from datetime import datetime, timedelta
from typing import Dict, List, Any
from dataclasses import dataclass

from .truck_tracking import truck_tracking_system, TruckStatus, CargoType

logger = logging.getLogger(__name__)

@dataclass
class ProcessStage:
    """Этап процесса отгрузки"""
    stage_id: str
    stage_name: str
    truck_ids: List[str]
    max_capacity: int
    processing_time_min: int  # Время обработки в минутах

class ProcessSyncService:
    """Сервис синхронизации процесса отгрузки и трекинга"""
    
    def __init__(self):
        self.process_stages = {
            'request': ProcessStage('request', 'Заявка', [], 10, 2),
            'gate': ProcessStage('gate', 'Въезд', [], 5, 3),
            'scale': ProcessStage('scale', 'Весы', [], 3, 5),
            'loading': ProcessStage('loading', 'Погрузка', [], 8, 15),
            'paperwork': ProcessStage('paperwork', 'Документы', [], 5, 10),
            'exit': ProcessStage('exit', 'Выезд', [], 3, 2)
        }
        
        # Маппинг этапов процесса к статусам грузовиков
        self.stage_to_truck_status = {
            'request': TruckStatus.IDLE,
            'gate': TruckStatus.IDLE,
            'scale': TruckStatus.IDLE,
            'loading': TruckStatus.LOADING,
            'paperwork': TruckStatus.LOADING,
            'exit': TruckStatus.IN_TRANSIT
        }
        
        self.truck_stage_times = {}  # Время входа грузовика на этап
        self.is_syncing = False
        
    async def start_sync(self):
        """Запуск синхронизации"""
        self.is_syncing = True
        logger.info("Process sync started")
        
        # Инициализация текущего состояния
        await self._initialize_process_state()
        
        # Основной цикл синхронизации
        while self.is_syncing:
            await self._sync_process_and_trucks()
            await asyncio.sleep(2)  # Ускорим обновление, чтобы счётчики менялись заметнее
    
    async def stop_sync(self):
        """Остановка синхронизации"""
        self.is_syncing = False
        logger.info("Process sync stopped")
    
    async def _initialize_process_state(self):
        """Инициализация состояния процесса на основе текущих грузовиков"""
        trucks = await truck_tracking_system.get_all_trucks()
        
        # Очищаем этапы
        for stage in self.process_stages.values():
            stage.truck_ids.clear()
        
        # Распределяем грузовики по этапам
        for truck_dict in trucks:
            truck_id = truck_dict['id']
            truck_status = truck_dict.get('status')
            # Нормализуем статус к строке
            if isinstance(truck_status, TruckStatus):
                truck_status = truck_status.value
            
            # Определяем этап процесса по статусу грузовика
            stage_id = self._get_stage_by_truck_status(truck_status)
            
            if stage_id:
                self.process_stages[stage_id].truck_ids.append(truck_id)
                self.truck_stage_times[truck_id] = datetime.now()
        
        logger.info(f"Initialized process state with {len(trucks)} trucks")
    
    def _get_stage_by_truck_status(self, truck_status: str) -> str:
        """Определение этапа процесса по статусу грузовика"""
        status_to_stage = {
            'idle': 'gate',  # Ожидающие грузовики на въезде
            'loading': 'loading',
            'in_transit': 'exit',
            'delivering': None,  # Грузовики вне территории
            'returning': 'request',  # Возвращающиеся на заявку
            'maintenance': None  # ТО - вне процесса
        }
        return status_to_stage.get(truck_status)
    
    async def _sync_process_and_trucks(self):
        """Основная логика синхронизации"""
        current_time = datetime.now()
        
        # Проверяем каждый этап процесса
        for stage_id, stage in self.process_stages.items():
            await self._process_stage(stage_id, stage, current_time)
        
        # Добавляем новые грузовики в процесс
        await self._add_new_trucks_to_process()
        
        # Обновляем статистику
        await self._update_process_statistics()
    
    async def _process_stage(self, stage_id: str, stage: ProcessStage, current_time: datetime):
        """Обработка конкретного этапа"""
        trucks_to_move = []
        
        for truck_id in stage.truck_ids[:]:  # Копия списка для безопасной итерации
            # Проверяем время нахождения на этапе
            enter_time = self.truck_stage_times.get(truck_id, current_time)
            time_on_stage = (current_time - enter_time).total_seconds() / 60  # в минутах
            
            # Если грузовик провел достаточно времени на этапе
            if time_on_stage >= stage.processing_time_min:
                # С вероятностью перемещаем на следующий этап
                if random.random() < 0.7:  # Ускорим переходы между этапами
                    trucks_to_move.append(truck_id)
        
        # Перемещаем грузовики на следующий этап
        for truck_id in trucks_to_move:
            await self._move_truck_to_next_stage(truck_id, stage_id)
    
    async def _move_truck_to_next_stage(self, truck_id: str, current_stage_id: str):
        """Перемещение грузовика на следующий этап"""
        # Определяем следующий этап
        stage_order = ['request', 'gate', 'scale', 'loading', 'paperwork', 'exit']
        
        try:
            current_index = stage_order.index(current_stage_id)
            
            # Убираем грузовик с текущего этапа
            if truck_id in self.process_stages[current_stage_id].truck_ids:
                self.process_stages[current_stage_id].truck_ids.remove(truck_id)
            
            if current_index < len(stage_order) - 1:
                # Переходим на следующий этап
                next_stage_id = stage_order[current_index + 1]
                next_stage = self.process_stages[next_stage_id]
                
                # Проверяем вместимость следующего этапа
                if len(next_stage.truck_ids) < next_stage.max_capacity:
                    next_stage.truck_ids.append(truck_id)
                    self.truck_stage_times[truck_id] = datetime.now()
                    
                    # Обновляем статус грузовика в системе трекинга
                    await self._update_truck_status(truck_id, next_stage_id)
                    
                    logger.info(f"Truck {truck_id} moved from {current_stage_id} to {next_stage_id}")
                else:
                    # Возвращаем обратно, если нет места
                    self.process_stages[current_stage_id].truck_ids.append(truck_id)
            else:
                # Грузовик завершил процесс - отправляем в доставку
                await self._send_truck_to_delivery(truck_id)
                
        except ValueError:
            logger.error(f"Unknown stage: {current_stage_id}")
    
    async def _update_truck_status(self, truck_id: str, stage_id: str):
        """Обновление статуса грузовика в системе трекинга"""
        truck_status = self.stage_to_truck_status.get(stage_id, TruckStatus.IDLE)
        
        # Получаем грузовик из системы трекинга
        truck_dict = await truck_tracking_system.get_truck_by_id(truck_id)
        if truck_dict:
            # Обновляем статус в системе трекинга
            truck = truck_tracking_system.trucks.get(truck_id)
            if truck:
                old_status = truck.status
                truck.status = truck_status
                truck._status_start_time = datetime.now()
                
                # Если переходим на загрузку, назначаем груз
                if truck_status == TruckStatus.LOADING and not truck.cargo_type:
                    await self._assign_cargo_to_truck(truck)
                
                logger.info(f"Updated truck {truck_id} status: {old_status.value} -> {truck_status.value}")
    
    async def _assign_cargo_to_truck(self, truck):
        """Назначение груза грузовику"""
        cargo_types = [CargoType.GASOLINE_92, CargoType.GASOLINE_95, CargoType.DIESEL, CargoType.KEROSENE]
        truck.cargo_type = random.choice(cargo_types)
        truck.cargo_volume = random.randint(int(truck.max_capacity * 0.6), int(truck.max_capacity * 0.95))
        
        # Назначаем пункт назначения
        destinations = list(truck_tracking_system.destinations.keys())
        truck.destination = random.choice(destinations)
        
        logger.info(f"Assigned cargo {truck.cargo_type.value} to truck {truck.id}")
    
    async def _send_truck_to_delivery(self, truck_id: str):
        """Отправка грузовика на доставку"""
        truck = truck_tracking_system.trucks.get(truck_id)
        if truck:
            truck.status = TruckStatus.IN_TRANSIT
            truck._status_start_time = datetime.now()
            
            # Удаляем из времени этапов
            if truck_id in self.truck_stage_times:
                del self.truck_stage_times[truck_id]
            
            logger.info(f"Truck {truck_id} sent to delivery")
    
    async def _add_new_trucks_to_process(self):
        """Добавление новых грузовиков в процесс"""
        # Грузовики, возвращающиеся с доставки
        trucks = await truck_tracking_system.get_all_trucks()
        
        for truck_dict in trucks:
            truck_id = truck_dict['id']
            truck_status = truck_dict.get('status')
            if isinstance(truck_status, TruckStatus):
                truck_status = truck_status.value
            
            # Если грузовик возвращается и не находится в процессе
            if (truck_status == 'returning' and 
                truck_id not in self.truck_stage_times and
                not any(truck_id in stage.truck_ids for stage in self.process_stages.values())):
                
                # Добавляем на этап заявки
                request_stage = self.process_stages['request']
                if len(request_stage.truck_ids) < request_stage.max_capacity:
                    request_stage.truck_ids.append(truck_id)
                    self.truck_stage_times[truck_id] = datetime.now()
                    
                    # Обновляем статус
                    await self._update_truck_status(truck_id, 'request')
                    
                    logger.info(f"Added returning truck {truck_id} to process")
    
    async def _update_process_statistics(self):
        """Обновление статистики процесса"""
        # Здесь можно добавить логику для сбора и обновления статистики
        pass
    
    async def get_process_data(self) -> Dict[str, List[Dict]]:
        """Получение данных о процессе для WebSocket"""
        process_data = {}
        
        for stage_id, stage in self.process_stages.items():
            stage_vehicles = []
            
            for truck_id in stage.truck_ids:
                truck_dict = await truck_tracking_system.get_truck_by_id(truck_id)
                if truck_dict:
                    # Адаптируем данные под формат процесса отгрузки
                    cargo = truck_dict.get('cargo_type')
                    if isinstance(cargo, CargoType):
                        cargo = cargo.value
                    vehicle_data = {
                        'id': truck_dict['id'],
                        'vehicle_plate': truck_dict['license_plate'],
                        'product': cargo or 'empty',
                        'terminal_id': random.randint(1, 8),
                        'driver': truck_dict['driver_name'],
                        'volume': truck_dict['cargo_volume'],
                        'status': stage_id,
                        'timestamp': truck_dict['location']['timestamp']
                    }
                    stage_vehicles.append(vehicle_data)
            
            process_data[stage_id] = stage_vehicles
        
        return process_data

# Глобальный экземпляр сервиса синхронизации
process_sync_service = ProcessSyncService()
