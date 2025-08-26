import { useEffect, useState, useRef } from 'react'
import Hls from 'hls.js'

type MediaItem = { name: string; url: string; kind?: 'mp4' | 'hls' }

type Detection = {
	ts: number
	camera: { id: string; name: string; lat: number; lng: number }
	event: string
	probability: number
	bbox: { x: number; y: number; w: number; h: number }
}

export default function MediaPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [items, setItems] = useState<MediaItem[]>([])
	const [detections, setDetections] = useState<Detection[]>([])
	const [selectedCamera, setSelectedCamera] = useState<string>('all')
	const wsRef = useRef<WebSocket | null>(null)

	useEffect(() => {
		// Загружаем список медиа
		fetch(`${api}/api/v1/media/list`).then((r) => r.json()).then((d) => {
			const mediaItems = d.items || []
			// Добавляем заглушку видео с отгрузкой
			const defaultItems: MediaItem[] = [
				{
					name: 'Отгрузка нефтепродуктов - Терминал А',
					url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
					kind: 'mp4'
				},
				{
					name: 'Отгрузка дизельного топлива - Терминал Б',
					url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_640x360_1mb.mp4', 
					kind: 'mp4'
				}
			]
			setItems([...defaultItems, ...mediaItems])
		}).catch(() => {
			// Fallback если API недоступен
			setItems([
				{
					name: 'Отгрузка нефтепродуктов - Терминал А',
					url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
					kind: 'mp4'
				}
			])
		})

		// WebSocket для детекции объектов
		const connectWS = () => {
			const url = api.replace('http', 'ws') + '/api/v1/ws/cv'
			const ws = new WebSocket(url)
			wsRef.current = ws

			ws.onmessage = (ev) => {
				try {
					const detection: Detection = JSON.parse(ev.data)
					setDetections(prev => {
						const next = [...prev, detection].slice(-50) // Храним последние 50 детекций
						return next.sort((a, b) => b.ts - a.ts)
					})
				} catch {}
			}

			ws.onclose = () => {
				setTimeout(connectWS, 2000) // Переподключение
			}
		}

		connectWS()

		return () => {
			wsRef.current?.close()
		}
	}, [api])

	const filteredDetections = selectedCamera === 'all' 
		? detections 
		: detections.filter(d => d.camera.id === selectedCamera)

	const cameras = Array.from(new Set(detections.map(d => d.camera.id)))
		.map(id => detections.find(d => d.camera.id === id)?.camera)
		.filter(Boolean)

	const getEventColor = (event: string) => {
		switch (event) {
			case 'car': case 'truck': case 'bus': return 'var(--chart-blue)'
			case 'intrusion': return 'var(--chart-red)'
			case 'no_operator': return 'var(--chart-orange)'
			case 'vehicle_misalign': return 'var(--chart-orange)'
			case 'helmet_missing': return 'var(--chart-red)'
			default: return 'var(--gpn-dark-gray)'
		}
	}

	const getEventName = (event: string) => {
		const names: Record<string, string> = {
			'car': 'Легковой автомобиль',
			'truck': 'Грузовик',
			'bus': 'Автобус',
			'intrusion': 'Нарушение границы',
			'no_operator': 'Отсутствие оператора',
			'vehicle_misalign': 'Неправильная постановка ТС',
			'helmet_missing': 'Отсутствие каски',
			'heartbeat': 'Система работает'
		}
		return names[event] || event
	}

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">Видеоконтроль отгрузки</h2>
				<select 
					value={selectedCamera} 
					onChange={(e) => setSelectedCamera(e.target.value)}
					style={{ minWidth: '200px' }}
				>
					<option value="all">Все камеры</option>
					{cameras.map(camera => camera && (
						<option key={camera.id} value={camera.id}>{camera.name}</option>
					))}
				</select>
			</div>

			<div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
				{/* Видео */}
				<div>
					<h3 className="chart-title">Видеопотоки</h3>
					<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
						{items.map((m) => (
							<div key={m.url} className="chart-container">
								<div style={{ marginBottom: 8, fontWeight: 600, color: 'var(--gpn-blue)' }}>{m.name}</div>
								{m.kind === 'hls' && Hls.isSupported() ? (
									<HlsPlayer src={m.url.startsWith('http') ? m.url : `${api}${m.url}`} />
								) : (
									<video 
										src={m.url.startsWith('http') ? m.url : `${api}${m.url}`} 
										controls 
										style={{ width: '100%', borderRadius: 6 }}
										poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'%3E%3Crect width='320' height='180' fill='%23f0f6ff'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='0.3em' fill='%23003d6b' font-family='Arial' font-size='14'%3EГазпром нефть%3C/text%3E%3C/svg%3E"
									/>
								)}
							</div>
						))}
						{items.length === 0 && (
							<div className="chart-container" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
								<div style={{ color: 'var(--gpn-dark-gray)' }}>
									Видеопотоки недоступны. Добавьте MP4 файлы в backend/app/static/media
								</div>
							</div>
						)}
					</div>
				</div>

				{/* Детекции */}
				<div className="chart-container">
					<h3 className="chart-title">
						Детекция объектов 
						<span style={{ fontSize: '0.8em', fontWeight: 'normal', marginLeft: 8 }}>
							({filteredDetections.length})
						</span>
					</h3>
					
					<div style={{ 
						maxHeight: '600px', 
						overflowY: 'auto',
						display: 'flex',
						flexDirection: 'column',
						gap: 8
					}}>
						{filteredDetections.length === 0 && (
							<div style={{ 
								textAlign: 'center', 
								padding: 20, 
								color: 'var(--gpn-dark-gray)',
								fontSize: '0.9em'
							}}>
								Детекции не обнаружены
							</div>
						)}
						
						{filteredDetections.map((detection, index) => (
							<div key={`${detection.ts}-${index}`} style={{
								padding: 12,
								background: 'white',
								border: `1px solid ${getEventColor(detection.event)}`,
								borderRadius: 6,
								fontSize: '0.85em'
							}}>
								<div style={{ 
									display: 'flex', 
									justifyContent: 'space-between', 
									alignItems: 'center',
									marginBottom: 6
								}}>
									<span style={{ 
										fontWeight: 600, 
										color: getEventColor(detection.event)
									}}>
										{getEventName(detection.event)}
									</span>
									<span style={{ 
										background: getEventColor(detection.event),
										color: 'white',
										padding: '2px 6px',
										borderRadius: '10px',
										fontSize: '0.8em'
									}}>
										{Math.round(detection.probability * 100)}%
									</span>
								</div>
								
								<div style={{ color: 'var(--gpn-dark-gray)', fontSize: '0.8em', marginBottom: 4 }}>
									📹 {detection.camera.name}
								</div>
								
								<div style={{ color: 'var(--gpn-dark-gray)', fontSize: '0.8em' }}>
									🕐 {new Date(detection.ts).toLocaleTimeString('ru-RU')}
								</div>
								
								{detection.bbox && Object.keys(detection.bbox).length > 0 && (
									<div style={{ 
										marginTop: 6, 
										padding: 6,
										background: 'var(--gpn-light)',
										borderRadius: 4,
										fontSize: '0.75em',
										color: 'var(--gpn-dark-gray)'
									}}>
										Координаты: x={Math.round(detection.bbox.x * 100)}%, y={Math.round(detection.bbox.y * 100)}%
									</div>
								)}
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Статистика */}
			<div style={{ marginTop: 20 }}>
				<h3 className="chart-title">Статистика детекций за последний час</h3>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
					{Object.entries(
						detections.reduce((acc, d) => {
							const event = getEventName(d.event)
							acc[event] = (acc[event] || 0) + 1
							return acc
						}, {} as Record<string, number>)
					).map(([event, count]) => (
						<div key={event} className="metric-card" style={{ 
							background: getEventColor(event),
							fontSize: '0.9em'
						}}>
							<div className="metric-value" style={{ fontSize: '1.5em' }}>{count}</div>
							<div className="metric-label" style={{ fontSize: '0.8em' }}>{event}</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}

function HlsPlayer({ src }: { src: string }) {
	const id = `v-${Math.random().toString(36).slice(2)}`
	useEffect(() => {
		const video = document.getElementById(id) as HTMLVideoElement | null
		if (!video) return
		const hls = new Hls()
		hls.loadSource(src)
		hls.attachMedia(video)
		return () => {
			hls.destroy()
		}
	}, [src])
	return <video id={id} controls style={{ width: '100%', borderRadius: 6 }} />
}


