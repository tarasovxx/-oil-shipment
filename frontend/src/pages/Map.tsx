import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { YMaps, Map as YMap, Polygon as YPolygon, Placemark, ZoomControl, GeolocationControl, SearchControl } from '@pbe/react-yandex-maps'

export default function MapPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [layout, setLayout] = useState<any>(null)
	const [selectedArea, setSelectedArea] = useState<string | null>(null)
	const location = useLocation()

	useEffect(() => {
		fetch(`${api}/api/v1/map/layout`).then((r) => r.json()).then(setLayout).catch(() => setLayout({
			center: { lat: 59.9311, lng: 30.3609, zoom: 10 }, // Санкт-Петербург
			areas: [
				{
					id: 'terminal-a',
					name: 'Терминал А - Отгрузка дизеля',
					polygon: [[59.933, 30.306], [59.935, 30.306], [59.935, 30.312], [59.933, 30.312]]
				},
				{
					id: 'terminal-b', 
					name: 'Терминал Б - Отгрузка бензина',
					polygon: [[59.929, 30.315], [59.931, 30.315], [59.931, 30.320], [59.929, 30.320]]
				}
			],
			cameras: [
				{ id: 'cam-gate', name: 'Въездные ворота', lat: 59.933, lng: 30.306 },
				{ id: 'cam-scale', name: 'Весовая', lat: 59.934, lng: 30.309 },
				{ id: 'cam-loading-a', name: 'Погрузка терминал А', lat: 59.934, lng: 30.310 },
				{ id: 'cam-loading-b', name: 'Погрузка терминал Б', lat: 59.930, lng: 30.318 },
				{ id: 'cam-exit', name: 'Выездные ворота', lat: 59.932, lng: 30.314 }
			]
		}))
	}, [api])

	if (!layout) return (
		<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
			<div>Загрузка карты...</div>
		</div>
	)

	const params = new URLSearchParams(location.search)
	const camParam = params.get('cam')
	const selectedCam = (layout.cameras || []).find((c: any) => c.id === camParam)

	const state = { 
		center: [selectedCam?.lat ?? layout.center.lat, selectedCam?.lng ?? layout.center.lng] as [number, number], 
		zoom: selectedCam ? 16 : layout.center.zoom 
	}

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
				<h2 className="page-title">Карта терминалов Газпром нефти</h2>
				<div style={{ display: 'flex', gap: 12 }}>
					<select 
						value={selectedArea || ''} 
						onChange={(e) => setSelectedArea(e.target.value || null)}
						style={{ minWidth: '200px' }}
					>
						<option value="">Все терминалы</option>
						{(layout.areas || []).map((area: any) => (
							<option key={area.id} value={area.id}>{area.name}</option>
						))}
					</select>
				</div>
			</div>

			<div style={{ 
				height: '75vh', 
				width: '100%', 
				border: '2px solid var(--gpn-blue)',
				borderRadius: '8px',
				overflow: 'hidden'
			}}>
				<YMaps>
					<YMap 
						state={state} 
						width="100%" 
						height="100%"
						options={{
							suppressMapOpenBlock: true,
							copyrightLogoVisible: false,
							copyrightProvidersVisible: false
						}}
					>
						<ZoomControl options={{ float: 'right' }} />
						<GeolocationControl options={{ float: 'left' }} />
						<SearchControl options={{ float: 'right', noPlacemark: true }} />
						
						{/* Области терминалов */}
						{(layout.areas || []).map((area: any) => {
							const isSelected = selectedArea === area.id
							const isHighlighted = !selectedArea || isSelected
							
							return (
								<YPolygon 
									key={area.id} 
									geometry={[area.polygon.map((p: any) => [p[0], p[1]])]} 
									options={{ 
										strokeColor: isSelected ? 'var(--gpn-orange)' : 'var(--gpn-blue)',
										fillColor: isSelected ? 'rgba(255, 102, 0, 0.3)' : 'rgba(0, 61, 107, 0.2)',
										strokeWidth: isSelected ? 3 : 2,
										fillOpacity: isHighlighted ? 0.4 : 0.1,
										strokeOpacity: isHighlighted ? 1 : 0.3
									}}
									properties={{
										balloonContentHeader: area.name,
										balloonContentBody: `Терминал отгрузки нефтепродуктов<br/>ID: ${area.id}`,
										hintContent: area.name
									}}
									onOptionsChange={(e: any) => {
										if (e.get('target').properties.get('hintContent')) {
											setSelectedArea(area.id)
										}
									}}
								/>
							)
						})}

						{/* Камеры */}
						{(layout.cameras || []).map((camera: any) => (
							<Placemark 
								key={camera.id} 
								geometry={[camera.lat, camera.lng]} 
								properties={{ 
									balloonContentHeader: camera.name,
									balloonContentBody: `Камера видеонаблюдения<br/>ID: ${camera.id}`,
									hintContent: camera.name,
									iconContent: '📹'
								}} 
								options={{ 
									preset: camera.id === camParam ? 'islands#redIcon' : 'islands#blueIcon',
									hideIconOnBalloonOpen: false
								}}
							/>
						))}
					</YMap>
				</YMaps>
			</div>

			{/* Легенда */}
			<div style={{ 
				display: 'grid', 
				gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
				gap: 16, 
				marginTop: 16 
			}}>
				<div className="chart-container">
					<h3 className="chart-title">Терминалы</h3>
					<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
						{(layout.areas || []).map((area: any) => (
							<div 
								key={area.id} 
								style={{ 
									padding: '8px 12px',
									background: selectedArea === area.id ? 'var(--gpn-light)' : 'transparent',
									border: `1px solid ${selectedArea === area.id ? 'var(--gpn-orange)' : 'var(--gpn-blue)'}`,
									borderRadius: '6px',
									cursor: 'pointer',
									transition: 'all 0.2s ease'
								}}
								onClick={() => setSelectedArea(selectedArea === area.id ? null : area.id)}
							>
								<div style={{ fontWeight: 600, color: 'var(--gpn-blue)' }}>{area.name}</div>
								<div style={{ fontSize: '0.9em', color: 'var(--gpn-dark-gray)' }}>ID: {area.id}</div>
							</div>
						))}
					</div>
				</div>

				<div className="chart-container">
					<h3 className="chart-title">Камеры видеонаблюдения</h3>
					<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
						{(layout.cameras || []).map((camera: any) => (
							<div 
								key={camera.id} 
								style={{ 
									padding: '8px 12px',
									background: camParam === camera.id ? 'var(--gpn-light)' : 'transparent',
									border: `1px solid ${camParam === camera.id ? 'var(--gpn-orange)' : 'rgba(0, 61, 107, 0.2)'}`,
									borderRadius: '6px',
									fontSize: '0.9em'
								}}
							>
								📹 {camera.name}
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	)
}
