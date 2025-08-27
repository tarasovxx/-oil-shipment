"""
🚚 КИЛЛЕР-ФИЧА: Система отслеживания грузовиков в реальном времени
Визуализация перемещения транспорта по территории НПЗ
"""

import asyncio
import json
import logging
import random
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass, asdict
from enum import Enum
import math

logger = logging.getLogger(__name__)

class TruckStatus(Enum):
    """Статусы грузовика"""
    LOADING = "loading"           # Загрузка на терминале
    IN_TRANSIT = "in_transit"     # В пути
    DELIVERING = "delivering"     # Разгрузка у клиента
    RETURNING = "returning"       # Возвращение на базу
    MAINTENANCE = "maintenance"   # Техническое обслуживание
    IDLE = "idle"                # Ожидание

class CargoType(Enum):
    """Типы груза"""
    GASOLINE_92 = "gasoline_92"
    GASOLINE_95 = "gasoline_95"
    DIESEL = "diesel"
    KEROSENE = "kerosene"
    FUEL_OIL = "fuel_oil"

@dataclass
class TruckLocation:
    """Местоположение грузовика"""
    latitude: float
    longitude: float
    heading: float  # Направление движения в градусах
    speed: float    # Скорость км/ч
    timestamp: str

@dataclass
class Truck:
    """Грузовик"""
    id: str
    license_plate: str
    driver_name: str
    cargo_type: Optional[CargoType]
    cargo_volume: float  # Литры
    max_capacity: float  # Максимальная вместимость
    status: TruckStatus
    location: TruckLocation
    route_points: List[Tuple[float, float]]  # Маршрут
    destination: Optional[str]
    eta: Optional[str]  # Ожидаемое время прибытия
    fuel_level: float   # Уровень топлива %
    temperature: float  # Температура груза °C

class TruckTrackingSystem:
    """🚚 КИЛЛЕР-ФИЧА: Система отслеживания грузовиков"""
    
    def __init__(self):
        self.trucks: Dict[str, Truck] = {}
        # Координаты МНПЗ (Капотня)
        self.terminal_location = (55.647, 37.794)
        # Точки назначения вокруг МНПЗ, чтобы треки были видны на реальной карте
        self.destinations = {
            "АЗС-001": (55.650, 37.800),
            "АЗС-002": (55.644, 37.790),
            "АЗС-003": (55.642, 37.800),
            "Склад-А": (55.645, 37.797),
            "Распред-центр": (55.648, 37.785)
        }
        self.is_tracking = False
        self._init_demo_trucks()
        
    def _init_demo_trucks(self):
        """Инициализация демонстрационных грузовиков с привязкой к процессу отгрузки"""
        
        # Создаем грузовики, соответствующие этапам процесса отгрузки
        demo_trucks = []
        
        # Этапы процесса отгрузки и соответствующие статусы грузовиков
        process_mapping = {
            "gate": TruckStatus.IDLE,        # Въезд - ожидание
            "scale": TruckStatus.IDLE,       # Весы - ожидание  
            "loading": TruckStatus.LOADING,   # Погрузка - загрузка
            "paperwork": TruckStatus.LOADING, # Документы - загрузка
            "exit": TruckStatus.IN_TRANSIT   # Выезд - в пути
        }
        
        # Номера грузовиков для разных этапов
        truck_configs = [
            {
                "id": "TRUCK-001",
                "license_plate": "А123БВ777", 
                "driver_name": "Иванов И.И.",
                "cargo_type": CargoType.GASOLINE_95,
                "cargo_volume": 15000,
                "max_capacity": 20000,
                "status": TruckStatus.LOADING,  # На этапе погрузки
                "destination": "АЗС-001",
                "fuel_level": 85.0,
                "temperature": 15.2,
                "process_stage": "loading"
            },
            {
                "id": "TRUCK-002",
                "license_plate": "В456ГД123",
                "driver_name": "Петров П.П.", 
                "cargo_type": CargoType.DIESEL,
                "cargo_volume": 18000,
                "max_capacity": 25000,
                "status": TruckStatus.IN_TRANSIT,  # Выехал
                "destination": "АЗС-002",
                "fuel_level": 70.0,
                "temperature": 12.8,
                "process_stage": "exit"
            },
            {
                "id": "TRUCK-003",
                "license_plate": "С789ЕЖ456",
                "driver_name": "Сидоров С.С.",
                "cargo_type": CargoType.GASOLINE_92,
                "cargo_volume": 12000, 
                "max_capacity": 18000,
                "status": TruckStatus.DELIVERING,  # Доставляет груз
                "destination": "АЗС-003",
                "fuel_level": 65.0,
                "temperature": 16.1,
                "process_stage": "delivering"
            },
            {
                "id": "TRUCK-004", 
                "license_plate": "Д012ЗИ789",
                "driver_name": "Козлов К.К.",
                "cargo_type": None,  # Пустой, возвращается
                "cargo_volume": 0,
                "max_capacity": 30000,
                "status": TruckStatus.RETURNING,  # Возвращается
                "destination": None,
                "fuel_level": 45.0,
                "temperature": 18.5,
                "process_stage": "returning"
            },
            {
                "id": "TRUCK-005",
                "license_plate": "Е345КЛ012",
                "driver_name": "Волков В.В.",
                "cargo_type": None,
                "cargo_volume": 0,
                "max_capacity": 20000, 
                "status": TruckStatus.IDLE,  # Ожидает на весах
                "destination": None,
                "fuel_level": 90.0,
                "temperature": 20.0,
                "process_stage": "scale"
            },
            # Добавляем больше грузовиков для полноты картины
            {
                "id": "TRUCK-006",
                "license_plate": "Ж678МН234",
                "driver_name": "Смирнов А.А.",
                "cargo_type": CargoType.KEROSENE,
                "cargo_volume": 16000,
                "max_capacity": 20000,
                "status": TruckStatus.LOADING,
                "destination": "АЗС-004", 
                "fuel_level": 78.0,
                "temperature": 14.8,
                "process_stage": "paperwork"
            },
            {
                "id": "TRUCK-007",
                "license_plate": "З901ОП567", 
                "driver_name": "Федоров Д.Д.",
                "cargo_type": None,
                "cargo_volume": 0,
                "max_capacity": 25000,
                "status": TruckStatus.IDLE,
                "destination": None,
                "fuel_level": 92.0,
                "temperature": 19.5,
                "process_stage": "gate"
            },
            {
                "id": "TRUCK-008",
                "license_plate": "И234РС890",
                "driver_name": "Морозов В.С.",
                "cargo_type": CargoType.DIESEL,
                "cargo_volume": 20000,
                "max_capacity": 25000,
                "status": TruckStatus.IN_TRANSIT,
                "destination": "АЗС-005",
                "fuel_level": 73.0,
                "temperature": 13.2,
                "process_stage": "exit"
            }
        ]
        
        demo_trucks = truck_configs
        
        for truck_data in demo_trucks:
            # Генерируем начальное местоположение
            location = self._generate_initial_location(truck_data["status"])
            
            # Создаем маршрут
            route_points = self._generate_route(
                location, 
                truck_data.get("destination")
            )
            
            truck = Truck(
                id=truck_data["id"],
                license_plate=truck_data["license_plate"],
                driver_name=truck_data["driver_name"],
                cargo_type=truck_data["cargo_type"],
                cargo_volume=truck_data["cargo_volume"],
                max_capacity=truck_data["max_capacity"],
                status=TruckStatus(truck_data["status"]),
                location=TruckLocation(
                    latitude=location[0],
                    longitude=location[1],
                    heading=random.uniform(0, 360),
                    speed=self._get_speed_by_status(truck_data["status"]),
                    timestamp=datetime.now().isoformat()
                ),
                route_points=route_points,
                destination=truck_data.get("destination"),
                eta=self._calculate_eta(location, truck_data.get("destination")),
                fuel_level=truck_data["fuel_level"],
                temperature=truck_data["temperature"]
            )
            
            self.trucks[truck.id] = truck
            
        logger.info(f"Initialized {len(self.trucks)} demo trucks")
    
    def _generate_initial_location(self, status: str) -> Tuple[float, float]:
        """Генерация начального местоположения в зависимости от статуса"""
        base_lat, base_lon = self.terminal_location
        
        if status == "loading":
            # На терминале загрузки
            return (base_lat + random.uniform(-0.001, 0.001), 
                   base_lon + random.uniform(-0.001, 0.001))
        elif status == "in_transit":
            # В пути к пункту назначения
            return (base_lat + random.uniform(-0.01, 0.01),
                   base_lon + random.uniform(-0.01, 0.01))
        elif status == "delivering":
            # У клиента
            destinations = list(self.destinations.values())
            dest = random.choice(destinations)
            return (dest[0] + random.uniform(-0.0005, 0.0005),
                   dest[1] + random.uniform(-0.0005, 0.0005))
        elif status == "returning":
            # Возвращается на базу
            return (base_lat + random.uniform(-0.008, 0.008),
                   base_lon + random.uniform(-0.008, 0.008))
        else:
            # На базе
            return (base_lat + random.uniform(-0.002, 0.002),
                   base_lon + random.uniform(-0.002, 0.002))
    
    def _generate_route(self, start: Tuple[float, float], destination: Optional[str]) -> List[Tuple[float, float]]:
        """Генерация маршрута движения"""
        route = [start]
        
        if destination and destination in self.destinations:
            end = self.destinations[destination]
            
            # Генерируем промежуточные точки для имитации реального маршрута
            num_points = random.randint(3, 7)
            for i in range(1, num_points):
                progress = i / num_points
                lat = start[0] + (end[0] - start[0]) * progress + random.uniform(-0.002, 0.002)
                lon = start[1] + (end[1] - start[1]) * progress + random.uniform(-0.002, 0.002)
                route.append((lat, lon))
            
            route.append(end)
        
        return route
    
    def _get_speed_by_status(self, status: str) -> float:
        """Скорость движения в зависимости от статуса"""
        speed_map = {
            "loading": 0.0,
            "in_transit": random.uniform(40, 80),
            "delivering": random.uniform(5, 15),
            "returning": random.uniform(50, 90),
            "maintenance": 0.0,
            "idle": 0.0
        }
        return speed_map.get(status, 0.0)
    
    def _calculate_eta(self, current_location: Tuple[float, float], destination: Optional[str]) -> Optional[str]:
        """Расчет ожидаемого времени прибытия"""
        if not destination or destination not in self.destinations:
            return None
        
        dest_coords = self.destinations[destination]
        
        # Упрощенный расчет расстояния (в реальности использовался бы роутинг API)
        distance_km = self._calculate_distance(current_location, dest_coords)
        avg_speed = 60  # км/ч
        
        eta_hours = distance_km / avg_speed
        eta_time = datetime.now() + timedelta(hours=eta_hours)
        
        return eta_time.isoformat()
    
    def _calculate_distance(self, point1: Tuple[float, float], point2: Tuple[float, float]) -> float:
        """Расчет расстояния между двумя точками (в км)"""
        lat1, lon1 = point1
        lat2, lon2 = point2
        
        # Формула гаверсинуса для расстояния по сфере
        R = 6371  # Радиус Земли в км
        
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        
        a = (math.sin(dlat/2) * math.sin(dlat/2) + 
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * 
             math.sin(dlon/2) * math.sin(dlon/2))
        
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        distance = R * c
        
        return distance
    
    async def start_tracking(self):
        """Запуск отслеживания грузовиков"""
        self.is_tracking = True
        logger.info("Truck tracking started")
        
        while self.is_tracking:
            await self._update_truck_positions()
            await asyncio.sleep(2)  # Обновление каждые 2 секунды
    
    async def stop_tracking(self):
        """Остановка отслеживания"""
        self.is_tracking = False
        logger.info("Truck tracking stopped")
    
    async def _update_truck_positions(self):
        """Обновление позиций всех грузовиков"""
        for truck in self.trucks.values():
            await self._update_single_truck(truck)
    
    async def _update_single_truck(self, truck: Truck):
        """Обновление позиции одного грузовика с реалистичными переходами статусов"""
        
        # Обновление дополнительных параметров
        truck.location.timestamp = datetime.now().isoformat()
        truck.fuel_level = max(5, truck.fuel_level - random.uniform(0.02, 0.08))
        truck.temperature += random.uniform(-0.2, 0.2)
        
        # Реалистичные временные интервалы для смены статусов
        # Ускоренные длительности для демо (в секундах)
        status_durations = {
            TruckStatus.LOADING: 40,
            TruckStatus.IN_TRANSIT: 60,
            TruckStatus.DELIVERING: 30,
            TruckStatus.RETURNING: 45,
            TruckStatus.IDLE: 20,
            TruckStatus.MAINTENANCE: 120
        }
        
        # Проверяем время в текущем статусе
        if not hasattr(truck, '_status_start_time'):
            truck._status_start_time = datetime.now()
        
        time_in_status = (datetime.now() - truck._status_start_time).total_seconds()
        
        # Смена статуса при превышении времени (с вероятностью)
        if time_in_status > status_durations.get(truck.status, 60):
            if random.random() < 0.8:  # Сделаем переходы заметнее
                old_status = truck.status
                truck.status = self._get_next_status(truck.status)
                truck._status_start_time = datetime.now()
                
                # Логируем смену статуса
                logger.info(f"Truck {truck.id} status changed: {old_status.value} -> {truck.status.value}")
                
                # Обновляем пункт назначения при смене статуса
                if truck.status == TruckStatus.IN_TRANSIT:
                    destinations = list(self.destinations.keys())
                    truck.destination = random.choice(destinations)
                    truck.eta = self._calculate_eta(
                        (truck.location.latitude, truck.location.longitude),
                        truck.destination
                    )
                elif truck.status == TruckStatus.RETURNING:
                    truck.destination = None
                    truck.eta = None
        
        # Обновление позиции в зависимости от статуса
        if truck.status == TruckStatus.IN_TRANSIT:
            truck.location.speed = random.uniform(40, 80)
            if truck.route_points:
                truck.location = self._move_along_route(truck)
        elif truck.status == TruckStatus.LOADING:
            truck.location.speed = random.uniform(0, 5)
            # Небольшие движения на эстакаде
            truck.location.latitude += random.uniform(-0.0001, 0.0001)
            truck.location.longitude += random.uniform(-0.0001, 0.0001)
        elif truck.status == TruckStatus.DELIVERING:
            truck.location.speed = random.uniform(0, 15)
            # Движения в резервуарном парке
            truck.location.latitude += random.uniform(-0.0002, 0.0002)
            truck.location.longitude += random.uniform(-0.0002, 0.0002)
        elif truck.status == TruckStatus.RETURNING:
            truck.location.speed = random.uniform(30, 70)
            truck.location = self._move_towards_base(truck)
        elif truck.status in [TruckStatus.IDLE, TruckStatus.MAINTENANCE]:
            truck.location.speed = 0
            # Минимальные движения на базе
            truck.location.latitude += random.uniform(-0.00005, 0.00005)
            truck.location.longitude += random.uniform(-0.00005, 0.00005)
        
        # Автоматическая заправка при низком уровне топлива
        if truck.fuel_level < 10 and truck.status == TruckStatus.IDLE:
            truck.fuel_level = min(100, truck.fuel_level + 20)
            logger.info(f"Truck {truck.id} refueled to {truck.fuel_level}%")
    
    def _move_along_route(self, truck: Truck) -> TruckLocation:
        """Движение грузовика по маршруту"""
        if not truck.route_points or len(truck.route_points) < 2:
            return truck.location
        
        # Найдем ближайшую точку маршрута
        current_pos = (truck.location.latitude, truck.location.longitude)
        distances = [self._calculate_distance(current_pos, point) for point in truck.route_points]
        nearest_idx = distances.index(min(distances))
        
        # Движемся к следующей точке
        if nearest_idx < len(truck.route_points) - 1:
            next_point = truck.route_points[nearest_idx + 1]
            
            # Расчет направления движения
            bearing = self._calculate_bearing(current_pos, next_point)
            
            # Движение в направлении следующей точки
            speed_ms = truck.location.speed / 3.6  # км/ч в м/с
            time_delta = 2  # секунды
            distance_m = speed_ms * time_delta
            
            new_location = self._move_by_distance_and_bearing(
                current_pos, distance_m, bearing
            )
            
            return TruckLocation(
                latitude=new_location[0],
                longitude=new_location[1],
                heading=bearing,
                speed=truck.location.speed + random.uniform(-5, 5),
                timestamp=datetime.now().isoformat()
            )
        
        return truck.location
    
    def _move_towards_base(self, truck: Truck) -> TruckLocation:
        """Движение к базе"""
        current_pos = (truck.location.latitude, truck.location.longitude)
        bearing = self._calculate_bearing(current_pos, self.terminal_location)
        
        speed_ms = truck.location.speed / 3.6
        time_delta = 2
        distance_m = speed_ms * time_delta
        
        new_location = self._move_by_distance_and_bearing(
            current_pos, distance_m, bearing
        )
        
        return TruckLocation(
            latitude=new_location[0],
            longitude=new_location[1],
            heading=bearing,
            speed=truck.location.speed + random.uniform(-3, 3),
            timestamp=datetime.now().isoformat()
        )
    
    def _calculate_bearing(self, point1: Tuple[float, float], point2: Tuple[float, float]) -> float:
        """Расчет направления между двумя точками"""
        lat1, lon1 = math.radians(point1[0]), math.radians(point1[1])
        lat2, lon2 = math.radians(point2[0]), math.radians(point2[1])
        
        dlon = lon2 - lon1
        
        y = math.sin(dlon) * math.cos(lat2)
        x = (math.cos(lat1) * math.sin(lat2) - 
             math.sin(lat1) * math.cos(lat2) * math.cos(dlon))
        
        bearing = math.atan2(y, x)
        bearing = math.degrees(bearing)
        bearing = (bearing + 360) % 360
        
        return bearing
    
    def _move_by_distance_and_bearing(self, start: Tuple[float, float], distance_m: float, bearing: float) -> Tuple[float, float]:
        """Движение от точки на расстояние в заданном направлении"""
        R = 6371000  # Радиус Земли в метрах
        lat1 = math.radians(start[0])
        lon1 = math.radians(start[1])
        bearing_rad = math.radians(bearing)
        
        lat2 = math.asin(
            math.sin(lat1) * math.cos(distance_m / R) +
            math.cos(lat1) * math.sin(distance_m / R) * math.cos(bearing_rad)
        )
        
        lon2 = lon1 + math.atan2(
            math.sin(bearing_rad) * math.sin(distance_m / R) * math.cos(lat1),
            math.cos(distance_m / R) - math.sin(lat1) * math.sin(lat2)
        )
        
        return (math.degrees(lat2), math.degrees(lon2))
    
    def _get_next_status(self, current_status: TruckStatus) -> TruckStatus:
        """Определение следующего статуса"""
        transitions = {
            TruckStatus.LOADING: TruckStatus.IN_TRANSIT,
            TruckStatus.IN_TRANSIT: TruckStatus.DELIVERING,
            TruckStatus.DELIVERING: TruckStatus.RETURNING,
            TruckStatus.RETURNING: TruckStatus.IDLE,
            TruckStatus.IDLE: TruckStatus.LOADING,
            TruckStatus.MAINTENANCE: TruckStatus.IDLE
        }
        return transitions.get(current_status, current_status)
    
    async def get_all_trucks(self) -> List[Dict]:
        """Получение информации о всех грузовиках"""
        return [asdict(truck) for truck in self.trucks.values()]
    
    async def get_truck_by_id(self, truck_id: str) -> Optional[Dict]:
        """Получение информации о конкретном грузовике"""
        truck = self.trucks.get(truck_id)
        return asdict(truck) if truck else None
    
    async def get_trucks_by_status(self, status: TruckStatus) -> List[Dict]:
        """Получение грузовиков по статусу"""
        filtered_trucks = [
            truck for truck in self.trucks.values() 
            if truck.status == status
        ]
        return [asdict(truck) for truck in filtered_trucks]
    
    async def get_fleet_statistics(self) -> Dict:
        """Статистика автопарка"""
        total_trucks = len(self.trucks)
        status_counts = {}
        
        for status in TruckStatus:
            count = len([t for t in self.trucks.values() if t.status == status])
            status_counts[status.value] = count
        
        total_cargo = sum(truck.cargo_volume for truck in self.trucks.values())
        avg_fuel = sum(truck.fuel_level for truck in self.trucks.values()) / total_trucks if total_trucks > 0 else 0
        
        return {
            "total_trucks": total_trucks,
            "status_distribution": status_counts,
            "total_cargo_volume": total_cargo,
            "average_fuel_level": round(avg_fuel, 1),
            "active_deliveries": len([t for t in self.trucks.values() if t.status in [TruckStatus.IN_TRANSIT, TruckStatus.DELIVERING]]),
            "last_update": datetime.now().isoformat()
        }

# Глобальный экземпляр системы отслеживания
truck_tracking_system = TruckTrackingSystem()
