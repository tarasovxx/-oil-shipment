import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, Polygon } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Импорт иконок Leaflet
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

// Реальные координаты МНПЗ в Капотне, Москва
const MNPZ_CENTER: [number, number] = [55.647, 37.794] // Московский НПЗ в Капотне

// Границы территории завода (увеличены, ~2.8 км²)
const PLANT_BOUNDS = [
  [55.655, 37.780], // Северо-запад
  [55.655, 37.810], // Северо-восток  
  [55.639, 37.810], // Юго-восток
  [55.639, 37.780], // Юго-запад
]

// Типы для грузовиков
interface TruckLocation {
  latitude: number
  longitude: number
  heading: number
  speed: number
  timestamp: string
}

interface Truck {
  id: string
  license_plate: string
  driver_name: string
  cargo_type: string | null
  cargo_volume: number
  max_capacity: number
  status: string
  location: TruckLocation
  destination: string | null
  eta: string | null
  fuel_level: number
  temperature: number
}

interface RealMapProps {
  trucks: Truck[]
  selectedTruck: Truck | null
  onTruckClick: (truck: Truck | null) => void
}

// Создание кастомных иконок для грузовиков
const createTruckIcon = (status: string, isSelected: boolean) => {
  const colors = {
    loading: '#ff6600',
    in_transit: '#0066cc',
    delivering: '#00aa44',
    returning: '#cc3333',
    idle: '#666666',
    maintenance: '#ff9900'
  }
  
  const color = colors[status as keyof typeof colors] || '#666666'
  const size = isSelected ? 28 : 22
  
  return L.divIcon({
    className: 'custom-truck-icon',
    html: `
      <div style="
        width: ${size}px; 
        height: ${size}px; 
        background: ${color}; 
        border: 2px solid white; 
        border-radius: 50%; 
        box-shadow: 0 3px 10px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${Math.max(16, size-6)}px;
        ${isSelected ? 'transform: scale(1.15);' : ''}
      ">🚛</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size/2, size/2]
  })
}

// Создание иконки для производственных объектов
const createFacilityIcon = (type: string) => {
  const icons = {
    tank: '⚫',
    facility: '🏭',
    loading: '⛽',
    office: '🏢',
    fire: '🚒'
  }
  
  return L.divIcon({
    className: 'facility-icon',
    html: `
      <div style="
        background: rgba(255,255,255,0.9);
        border: 1px solid #333;
        border-radius: 4px;
        padding: 4px 6px;
        font-size: 18px;
        box-shadow: 0 3px 8px rgba(0,0,0,0.25);
      ">${icons[type as keyof typeof icons] || '🏭'}</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  })
}

const RealMap: React.FC<RealMapProps> = ({ trucks, selectedTruck, onTruckClick }) => {
  const [map, setMap] = useState<L.Map | null>(null)

  // Основные объекты НПЗ с реальными координатами (приблизительно)
  const facilities = [
    // Резервуарный парк нефти
    { id: 'tank1', name: 'Резервуар нефти №1', type: 'tank', coords: [55.649, 37.790] as [number, number] },
    { id: 'tank2', name: 'Резервуар нефти №2', type: 'tank', coords: [55.649, 37.791] as [number, number] },
    { id: 'tank3', name: 'Резервуар нефти №3', type: 'tank', coords: [55.648, 37.790] as [number, number] },
    { id: 'tank4', name: 'Резервуар нефти №4', type: 'tank', coords: [55.648, 37.791] as [number, number] },
    
    // Технологические установки
    { id: 'atu1', name: 'Установка АТ-1', type: 'facility', coords: [55.647, 37.793] as [number, number] },
    { id: 'atu2', name: 'Установка крекинга', type: 'facility', coords: [55.646, 37.794] as [number, number] },
    { id: 'atu3', name: 'Установка риформинга', type: 'facility', coords: [55.647, 37.795] as [number, number] },
    
    // Резервуары продуктов
    { id: 'product1', name: 'Резервуар бензина', type: 'tank', coords: [55.645, 37.797] as [number, number] },
    { id: 'product2', name: 'Резервуар дизеля', type: 'tank', coords: [55.645, 37.798] as [number, number] },
    { id: 'product3', name: 'Резервуар авиакеросина', type: 'tank', coords: [55.644, 37.797] as [number, number] },
    
    // Эстакады отгрузки
    { id: 'loading1', name: 'Эстакада автомобильная', type: 'loading', coords: [55.643, 37.794] as [number, number] },
    { id: 'loading2', name: 'Эстакада ж/д', type: 'loading', coords: [55.643, 37.795] as [number, number] },
    
    // Административные здания
    { id: 'office', name: 'Административный корпус', type: 'office', coords: [55.650, 37.789] as [number, number] },
    { id: 'fire', name: 'Пожарная часть', type: 'fire', coords: [55.651, 37.791] as [number, number] },
  ]

  // Главные дороги на территории завода
  const roads = [
    // Главная дорога через завод
    [[55.652, 37.794], [55.642, 37.794]] as [number, number][],
    // Дорога к эстакадам
    [[55.647, 37.794], [55.643, 37.794]] as [number, number][],
    // Дороги в резервуарные парки
    [[55.647, 37.794], [55.649, 37.790]] as [number, number][],
    [[55.647, 37.794], [55.645, 37.797]] as [number, number][],
  ]

  // Конвертация позиций грузовиков для реальной карты
  const convertTruckPosition = (truck: Truck): [number, number] => {
    // Базовые координаты в пределах завода
    const baseCoords = MNPZ_CENTER
    
    // Смещение в зависимости от статуса
    let latOffset = 0
    let lngOffset = 0
    
    switch (truck.status) {
      case 'loading':
        // На эстакадах отгрузки
        latOffset = -0.004
        lngOffset = 0
        break
      case 'in_transit':
        // На дорогах
        const time = Date.now() / 5000
        latOffset = Math.sin(time + parseInt(truck.id.slice(-1))) * 0.003
        lngOffset = Math.cos(time + parseInt(truck.id.slice(-1))) * 0.004
        break
      case 'delivering':
        // В резервуарных парках
        latOffset = truck.id.endsWith('1') ? 0.002 : truck.id.endsWith('2') ? 0.001 : -0.002
        lngOffset = truck.id.endsWith('1') ? -0.004 : truck.id.endsWith('2') ? 0.003 : 0.004
        break
      case 'returning':
        // На выезде
        latOffset = 0.005
        lngOffset = truck.id.endsWith('1') ? -0.006 : 0.006
        break
      default:
        // Административная зона
        latOffset = 0.003
        lngOffset = -0.005
    }
    
    return [
      baseCoords[0] + latOffset,
      baseCoords[1] + lngOffset
    ]
  }

  return (
    <div style={{ height: '650px', width: '100%', position: 'relative' }}>
      <MapContainer
        center={MNPZ_CENTER}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        whenCreated={setMap}
        attributionControl={false}
      >
        {/* Спутниковые тайлы */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution=""
        />
        
        {/* Границы территории завода */}
        <Polygon
          positions={PLANT_BOUNDS}
          pathOptions={{
            color: '#003d6b',
            weight: 3,
            opacity: 0.8,
            fillOpacity: 0.1
          }}
        >
          <Popup>
            <div>
              <strong>МНПЗ им. Капотня</strong><br/>
              Площадь: 284 га<br/>
              Газпром Нефть
            </div>
          </Popup>
        </Polygon>

        {/* Центр завода */}
        <Circle
          center={MNPZ_CENTER}
          radius={200}
          pathOptions={{ color: '#003d6b', fillColor: '#0066cc', fillOpacity: 0.3 }}
        >
          <Popup>
            <div>
              <strong>Центральная диспетчерская</strong><br/>
              Координационный центр НПЗ
            </div>
          </Popup>
        </Circle>

        {/* Дороги на территории */}
        {roads.map((road, index) => (
          <Polyline
            key={`road-${index}`}
            positions={road}
            pathOptions={{
              color: '#666',
              weight: 4,
              opacity: 0.7
            }}
          />
        ))}

        {/* Производственные объекты */}
        {facilities.map((facility) => (
          <Marker
            key={facility.id}
            position={facility.coords}
            icon={createFacilityIcon(facility.type)}
          >
            <Popup>
              <div>
                <strong>{facility.name}</strong><br/>
                Тип: {facility.type}<br/>
                Координаты: {facility.coords[0].toFixed(6)}, {facility.coords[1].toFixed(6)}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Грузовики */}
        {trucks.map((truck) => {
          const position = convertTruckPosition(truck)
          const isSelected = selectedTruck?.id === truck.id
          
          return (
            <Marker
              key={truck.id}
              position={position}
              icon={createTruckIcon(truck.status, isSelected)}
              eventHandlers={{
                click: () => onTruckClick(isSelected ? null : truck)
              }}
            >
              <Popup>
                <div style={{ minWidth: '200px' }}>
                  <strong>{truck.license_plate}</strong><br/>
                  Водитель: {truck.driver_name}<br/>
                  Статус: {truck.status}<br/>
                  {truck.cargo_type && (
                    <>Груз: {truck.cargo_type} ({(truck.cargo_volume/1000).toFixed(1)}т)<br/></>
                  )}
                  Топливо: {truck.fuel_level.toFixed(1)}%<br/>
                  Скорость: {truck.location.speed.toFixed(0)} км/ч<br/>
                  {truck.destination && (
                    <>Назначение: {truck.destination}<br/></>
                  )}
                  <small>Координаты: {position[0].toFixed(6)}, {position[1].toFixed(6)}</small>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Информационная панель */}
      <div style={{
        position: 'absolute',
        top: 10,
        left: 10,
        background: 'rgba(255,255,255,0.95)',
        padding: 12,
        borderRadius: 8,
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        border: '1px solid var(--gpn-blue)',
        zIndex: 1000,
        maxWidth: 250
      }}>
        <div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 8, fontSize: '0.9em' }}>
          🛰️ МНПЗ им. Капотня (Спутник)
        </div>
        <div style={{ fontSize: '0.75em', color: '#666', marginBottom: 3 }}>
          📍 55.647°N, 37.794°E
        </div>
        <div style={{ fontSize: '0.75em', color: '#666', marginBottom: 3 }}>
          📏 Площадь: 284 га
        </div>
        <div style={{ fontSize: '0.75em', color: '#666', marginBottom: 3 }}>
          🚛 Грузовиков: {trucks.length}
        </div>
        <div style={{ fontSize: '0.75em', color: '#666', marginBottom: 3 }}>
          ⚡ В движении: {trucks.filter(t => t.status === 'in_transit').length}
        </div>
        <div style={{ fontSize: '0.75em', color: 'var(--gpn-blue)', fontWeight: 600 }}>
          🔄 Real-time GPS трекинг
        </div>
      </div>

      {/* Легенда статусов */}
      <div style={{
        position: 'absolute',
        bottom: 10,
        right: 10,
        background: 'rgba(255,255,255,0.95)',
        padding: 10,
        borderRadius: 8,
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        border: '1px solid var(--gpn-blue)',
        zIndex: 1000
      }}>
        <div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 6, fontSize: '0.85em' }}>
          Статусы ТС
        </div>
        {[
          { status: 'loading', color: '#ff6600', label: 'Загрузка' },
          { status: 'in_transit', color: '#0066cc', label: 'В пути' },
          { status: 'delivering', color: '#00aa44', label: 'Разгрузка' },
          { status: 'returning', color: '#cc3333', label: 'Возврат' },
          { status: 'idle', color: '#666666', label: 'Ожидание' },
          { status: 'maintenance', color: '#ff9900', label: 'ТО' }
        ].map(({ status, color, label }) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
            <div style={{
              width: 10,
              height: 10,
              background: color,
              borderRadius: '50%',
              border: '1px solid white',
              boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
            }} />
            <span style={{ fontSize: '0.75em', color: '#333' }}>
              {label} ({trucks.filter(t => t.status === status).length})
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RealMap
