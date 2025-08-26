import React, { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'

// Типы данных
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

interface FleetStats {
	total_trucks: number
	status_distribution: Record<string, number>
	total_cargo_volume: number
	average_fuel_level: number
	active_deliveries: number
}

const STAGES = ['request','gate','scale','loading','paperwork','exit']

const STAGE_NAMES: Record<string, { ru: string, en: string }> = {
	'request': { ru: 'Заявка', en: 'Request' },
	'gate': { ru: 'Въезд', en: 'Gate' },
	'scale': { ru: 'Весы', en: 'Scale' },
	'loading': { ru: 'Погрузка', en: 'Loading' },
	'paperwork': { ru: 'Документы', en: 'Paperwork' },
	'exit': { ru: 'Выезд', en: 'Exit' }
}

const PRODUCT_NAMES: Record<string, { ru: string, en: string }> = {
	'diesel': { ru: 'Дизель', en: 'Diesel' },
	'gasoline_92': { ru: 'Бензин АИ-92', en: 'Gasoline 92' },
	'gasoline_95': { ru: 'Бензин АИ-95', en: 'Gasoline 95' },
	'gasoline': { ru: 'Бензин', en: 'Gasoline' },
	'oil': { ru: 'Нефть', en: 'Oil' },
	'kerosene': { ru: 'Керосин', en: 'Kerosene' }
}

const STATUS_NAMES: Record<string, { ru: string, en: string, color: string, icon: string }> = {
	'loading': { ru: 'Загрузка', en: 'Loading', color: '#ff6600', icon: '⚡' },
	'in_transit': { ru: 'В пути', en: 'In Transit', color: '#0066cc', icon: '🚛' },
	'delivering': { ru: 'Разгрузка', en: 'Delivering', color: '#00aa44', icon: '📦' },
	'returning': { ru: 'Возврат', en: 'Returning', color: '#cc3333', icon: '🔄' },
	'idle': { ru: 'Ожидание', en: 'Idle', color: '#666666', icon: '⏸️' },
	'maintenance': { ru: 'ТО', en: 'Maintenance', color: '#ff9900', icon: '🔧' }
}

export default function ProcessPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [groups, setGroups] = useState<Record<string, any[]>>({})
	const [trucks, setTrucks] = useState<Truck[]>([])
	const [fleetStats, setFleetStats] = useState<FleetStats | null>(null)
	const [selectedTruck, setSelectedTruck] = useState<Truck | null>(null)
	const [viewMode, setViewMode] = useState<'process' | 'map'>('process')
	const [mapCenter, setMapCenter] = useState({ lat: 55.7558, lng: 37.6176 })
	const [isTrackingActive, setIsTrackingActive] = useState(false)
	const mapRef = useRef<HTMLDivElement>(null)
	const { i18n } = useTranslation()
	const currentLang = i18n.language as 'ru' | 'en'

	// Загрузка данных о грузовиках
	const fetchTrucks = async () => {
		try {
			const response = await fetch(`${api}/api/v1/trucks/trucks`)
			const data = await response.json()
			setTrucks(data.trucks || [])
			setFleetStats(data.fleet_statistics)
		} catch (error) {
			console.error('Failed to fetch trucks:', error)
		}
	}

	// Запуск отслеживания грузовиков
	const startTracking = async () => {
		try {
			const response = await fetch(`${api}/api/v1/trucks/tracking/start`, {
				method: 'POST'
			})
			const data = await response.json()
			if (data.status === 'started' || data.status === 'already_running') {
				setIsTrackingActive(true)
			}
		} catch (error) {
			console.error('Failed to start tracking:', error)
		}
	}

	useEffect(() => {
		// Инициализация
		fetchTrucks()
		startTracking()

		// Обновление данных каждые 3 секунды
		const interval = setInterval(fetchTrucks, 3000)

		// WebSocket для процесса отгрузки (оригинальная логика)
		let socket: WebSocket | null = null
		let reconnectAttempts = 0
		const maxReconnectAttempts = 5
		
		const connect = () => {
			try {
				const url = api.replace('http', 'ws') + '/api/v1/ws/process'
				socket = new WebSocket(url)
				
				socket.onopen = () => {
					reconnectAttempts = 0
				}
				
				socket.onmessage = (ev) => {
					try {
						const data = JSON.parse(ev.data)
						setGroups(data.stages || {})
					} catch (error) {
						console.error('Failed to parse WebSocket message:', error)
					}
				}
				
				socket.onclose = (ev) => {
					socket = null
					if (reconnectAttempts < maxReconnectAttempts) {
						const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
						setTimeout(connect, delay)
						reconnectAttempts++
					}
				}
			} catch (error) {
				console.error('Failed to create WebSocket connection:', error)
			}
		}
		
		connect()
		
		return () => { 
			clearInterval(interval)
			if (socket) {
				socket.close(1000, 'Component unmounting')
			}
		}
	}, [api])

	// Функция рендера карты
	const renderMap = () => {
		return (
			<div style={{ height: '600px', border: '1px solid #ddd', borderRadius: 8, position: 'relative', background: '#f0f8ff' }}>
				{/* Простая карта-заглушка с грузовиками */}
				<div style={{ 
					position: 'absolute', 
					top: 10, 
					left: 10, 
					background: 'white', 
					padding: 8, 
					borderRadius: 4,
					boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
					zIndex: 10
				}}>
					<div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 4 }}>
						🗺️ Мониторинг автопарка
					</div>
					<div style={{ fontSize: '0.9em', color: '#666' }}>
						Активно: {trucks.filter(t => t.status === 'in_transit').length} грузовиков
					</div>
				</div>

				{/* Центр НПЗ */}
				<div style={{
					position: 'absolute',
					top: '50%',
					left: '50%',
					transform: 'translate(-50%, -50%)',
					width: 60,
					height: 60,
					background: 'var(--gpn-blue)',
					borderRadius: '50%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: 'white',
					fontWeight: 'bold',
					fontSize: '24px',
					boxShadow: '0 4px 12px rgba(0, 61, 107, 0.3)',
					zIndex: 5
				}}>
					🏭
				</div>

				{/* Грузовики на карте */}
				{trucks.map((truck, index) => {
					const angle = (index * 60) % 360
					const radius = 150 + (index % 3) * 80
					const x = 50 + (radius * Math.cos(angle * Math.PI / 180)) / 6
					const y = 50 + (radius * Math.sin(angle * Math.PI / 180)) / 6
					const statusInfo = STATUS_NAMES[truck.status] || STATUS_NAMES.idle

					return (
						<div
							key={truck.id}
							style={{
								position: 'absolute',
								left: `${Math.max(5, Math.min(90, x))}%`,
								top: `${Math.max(5, Math.min(90, y))}%`,
								transform: 'translate(-50%, -50%)',
								cursor: 'pointer',
								zIndex: selectedTruck?.id === truck.id ? 20 : 10
							}}
							onClick={() => setSelectedTruck(selectedTruck?.id === truck.id ? null : truck)}
						>
							{/* Иконка грузовика */}
							<div style={{
								width: 40,
								height: 40,
								background: statusInfo.color,
								borderRadius: '50%',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								color: 'white',
								fontSize: '18px',
								fontWeight: 'bold',
								boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
								border: selectedTruck?.id === truck.id ? '3px solid #fff' : 'none',
								animation: truck.status === 'in_transit' ? 'pulse 2s infinite' : 'none'
							}}>
								🚛
							</div>

							{/* Tooltip с информацией */}
							{selectedTruck?.id === truck.id && (
								<div style={{
									position: 'absolute',
									bottom: '100%',
									left: '50%',
									transform: 'translateX(-50%)',
									background: 'white',
									padding: 12,
									borderRadius: 8,
									boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
									minWidth: 200,
									marginBottom: 8,
									border: '1px solid #ddd'
								}}>
									<div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 4 }}>
										{truck.license_plate}
									</div>
									<div style={{ fontSize: '0.9em', marginBottom: 2 }}>
										👤 {truck.driver_name}
									</div>
									<div style={{ fontSize: '0.9em', marginBottom: 2 }}>
										📦 {truck.cargo_type ? PRODUCT_NAMES[truck.cargo_type]?.[currentLang] || truck.cargo_type : 'Пустой'}
									</div>
									<div style={{ fontSize: '0.9em', marginBottom: 2 }}>
										📍 {statusInfo[currentLang]}
									</div>
									<div style={{ fontSize: '0.9em', marginBottom: 2 }}>
										⛽ {truck.fuel_level.toFixed(1)}%
									</div>
									{truck.destination && (
										<div style={{ fontSize: '0.9em', marginBottom: 2 }}>
											🎯 {truck.destination}
										</div>
									)}
									<div style={{ fontSize: '0.9em', color: statusInfo.color, fontWeight: 600 }}>
										{statusInfo.icon} {truck.location.speed.toFixed(0)} км/ч
									</div>
								</div>
							)}
						</div>
					)
				})}

				{/* Легенда */}
				<div style={{
					position: 'absolute',
					bottom: 10,
					right: 10,
					background: 'white',
					padding: 12,
					borderRadius: 8,
					boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
					minWidth: 150
				}}>
					<div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--gpn-blue)' }}>
						Статусы
					</div>
					{Object.entries(STATUS_NAMES).map(([status, info]) => (
						<div key={status} style={{ 
							display: 'flex', 
							alignItems: 'center', 
							gap: 8, 
							marginBottom: 4,
							fontSize: '0.85em'
						}}>
							<div style={{
								width: 12,
								height: 12,
								background: info.color,
								borderRadius: '50%'
							}} />
							<span>{info[currentLang]}</span>
						</div>
					))}
				</div>
			</div>
		)
	}

	// Автоматически переключаемся в компактный режим если слишком много машин
	const totalVehicles = Object.values(groups).reduce((sum, arr) => sum + arr.length, 0)
	const gridColumns = 'repeat(6, 1fr)'
	const maxItemsPerStage = 10

	return (
		<div>
			{/* Заголовок с переключателем режимов */}
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
				<h2 className="page-title">
					🚚 Процесс отгрузки и мониторинг автопарка
				</h2>
				<div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
					{fleetStats && (
						<div style={{ fontSize: '0.9em', color: 'var(--gpn-dark-gray)', marginRight: 16 }}>
							Автопарк: {fleetStats.total_trucks} ТС | Активных: {fleetStats.active_deliveries} | 
							Груза: {(fleetStats.total_cargo_volume / 1000).toFixed(1)}т
						</div>
					)}
					<div style={{ display: 'flex', background: '#f0f0f0', borderRadius: 8, padding: 4 }}>
						<button
							style={{
								padding: '8px 16px',
								border: 'none',
								borderRadius: 6,
								background: viewMode === 'process' ? 'var(--gpn-blue)' : 'transparent',
								color: viewMode === 'process' ? 'white' : 'var(--gpn-blue)',
								fontWeight: 600,
								cursor: 'pointer',
								fontSize: '0.9em'
							}}
							onClick={() => setViewMode('process')}
						>
							📋 Процесс
						</button>
						<button
							style={{
								padding: '8px 16px',
								border: 'none',
								borderRadius: 6,
								background: viewMode === 'map' ? 'var(--gpn-blue)' : 'transparent',
								color: viewMode === 'map' ? 'white' : 'var(--gpn-blue)',
								fontWeight: 600,
								cursor: 'pointer',
								fontSize: '0.9em'
							}}
							onClick={() => setViewMode('map')}
						>
							🗺️ Карта
						</button>
					</div>
				</div>
			</div>

			{/* Статистика автопарка */}
			{fleetStats && (
				<div style={{ 
					display: 'grid', 
					gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
					gap: 12, 
					marginBottom: 20 
				}}>
					{Object.entries(fleetStats.status_distribution).map(([status, count]) => {
						const statusInfo = STATUS_NAMES[status] || { ru: status, en: status, color: '#666', icon: '🚛' }
						return (
							<div key={status} className="metric-card" style={{
								background: statusInfo.color,
								color: 'white',
								padding: '12px',
								borderRadius: 8,
								textAlign: 'center'
							}}>
								<div className="metric-value" style={{ fontSize: '1.5em', marginBottom: 4 }}>
									{statusInfo.icon} {count}
								</div>
								<div className="metric-label" style={{ fontSize: '0.85em', opacity: 0.9 }}>
									{statusInfo[currentLang]}
								</div>
							</div>
						)
					})}
				</div>
			)}

			{/* Основной контент */}
			{viewMode === 'map' ? (
				<div>
					{renderMap()}
					{/* Список грузовиков под картой */}
					<div style={{ marginTop: 20 }}>
						<h3 style={{ color: 'var(--gpn-blue)', marginBottom: 12 }}>
							🚛 Активные грузовики ({trucks.length})
						</h3>
						<div style={{ 
							display: 'grid', 
							gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
							gap: 12 
						}}>
							{trucks.map((truck) => {
								const statusInfo = STATUS_NAMES[truck.status] || STATUS_NAMES.idle
								return (
									<div 
										key={truck.id} 
										className="process-item"
										style={{
											background: '#fff',
											border: `2px solid ${statusInfo.color}`,
											borderRadius: 8,
											padding: 12,
											cursor: 'pointer',
											transform: selectedTruck?.id === truck.id ? 'scale(1.02)' : 'scale(1)',
											boxShadow: selectedTruck?.id === truck.id ? 
												'0 4px 16px rgba(0, 61, 107, 0.2)' : 
												'0 2px 8px rgba(0, 61, 107, 0.1)'
										}}
										onClick={() => setSelectedTruck(selectedTruck?.id === truck.id ? null : truck)}
									>
										<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
											<span style={{ fontWeight: 600, color: 'var(--gpn-blue)' }}>
												{truck.license_plate}
											</span>
											<span style={{ 
												background: statusInfo.color, 
												color: 'white', 
												padding: '2px 8px', 
												borderRadius: 12, 
												fontSize: '0.8em',
												fontWeight: 600
											}}>
												{statusInfo.icon} {statusInfo[currentLang]}
											</span>
										</div>
										<div style={{ fontSize: '0.9em', color: '#666', marginBottom: 4 }}>
											👤 {truck.driver_name}
										</div>
										<div style={{ fontSize: '0.9em', color: '#666', marginBottom: 4 }}>
											📦 {truck.cargo_type ? 
												`${PRODUCT_NAMES[truck.cargo_type]?.[currentLang] || truck.cargo_type} (${(truck.cargo_volume/1000).toFixed(1)}т)` : 
												'Пустой'
											}
										</div>
										<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85em', color: '#888' }}>
											<span>⛽ {truck.fuel_level.toFixed(0)}%</span>
											<span>🌡️ {truck.temperature.toFixed(1)}°C</span>
											<span>⚡ {truck.location.speed.toFixed(0)} км/ч</span>
										</div>
									</div>
								)
							})}
						</div>
					</div>
				</div>
			) : (
				/* Оригинальный процесс отгрузки */
				<div style={{ 
					display: 'grid', 
					gridTemplateColumns: gridColumns,
					gap: 16,
					height: 'calc(100vh - 300px)'
				}}>
					{STAGES.map((s) => {
						const stageItems = groups[s] || []
						const visibleItems = stageItems.slice(0, maxItemsPerStage)
						const hiddenCount = Math.max(0, stageItems.length - maxItemsPerStage)

						return (
							<div key={s} className="process-stage" style={{ 
								display: 'flex', 
								flexDirection: 'column',
								height: '100%'
							}}>
								<h3 style={{ 
									color: 'var(--gpn-blue)', 
									margin: '0 0 12px', 
									fontWeight: 600,
									fontSize: '1.1em',
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'center'
								}}>
									<span>{STAGE_NAMES[s]?.[currentLang] || s}</span>
									<span style={{ 
										background: 'var(--gpn-blue)', 
										color: 'white', 
										borderRadius: '12px',
										padding: '2px 8px',
										fontSize: '0.8em',
										fontWeight: 'bold'
									}}>
										{stageItems.length}
									</span>
								</h3>
								
								<div style={{ 
									display: 'flex', 
									flexDirection: 'column', 
									gap: 8,
									flex: 1,
									overflowY: 'auto',
									maxHeight: 'calc(100% - 60px)'
								}}>
									{visibleItems.map((it) => (
										<div key={it.id} className="process-item" style={{
											background: '#fff',
											border: '1px solid rgba(0, 61, 107, 0.2)',
											borderRadius: 8,
											padding: 12,
											boxShadow: '0 1px 4px rgba(0, 61, 107, 0.05)',
											transition: 'all 0.2s ease'
										}}>
											<div style={{ 
												fontWeight: 600, 
												color: 'var(--gpn-blue)',
												fontSize: '0.95em',
												marginBottom: 4
											}}>
												{it.vehicle_plate}
											</div>
											<div style={{ 
												fontSize: '0.85em', 
												color: 'var(--gpn-dark-gray)',
												display: 'flex',
												justifyContent: 'space-between'
											}}>
												<span>{PRODUCT_NAMES[it.product]?.[currentLang] || it.product}</span>
												<span>T{it.terminal_id}</span>
											</div>
										</div>
									))}
									
									{hiddenCount > 0 && (
										<div style={{
											background: 'var(--gpn-light)',
											border: '1px dashed var(--gpn-blue)',
											borderRadius: 8,
											padding: 12,
											textAlign: 'center',
											color: 'var(--gpn-blue)',
											fontSize: '0.9em',
											fontWeight: 500
										}}>
											+ еще {hiddenCount} ТС
										</div>
									)}
								</div>
							</div>
						)
					})}
				</div>
			)}

			{/* CSS для анимации */}
			<style>{`
				@keyframes pulse {
					0%, 100% { transform: translate(-50%, -50%) scale(1); }
					50% { transform: translate(-50%, -50%) scale(1.1); }
				}
			`}</style>
		</div>
	)
}
