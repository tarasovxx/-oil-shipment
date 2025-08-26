import { useEffect, useRef, useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

export default function MonitoringPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [data, setData] = useState<any>({})
	const [range, setRange] = useState<string>('1d')
	const [cpu, setCpu] = useState<any[]>([])
	const [ram, setRam] = useState<any[]>([])
	const [bwIn, setBwIn] = useState<any[]>([])
	const [bwOut, setBwOut] = useState<any[]>([])
	const [live, setLive] = useState<any[]>([])
	const wsRef = useRef<WebSocket | null>(null)
	const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
	useEffect(() => {
		fetch(`${api}/api/v1/monitoring/metrics`).then((r) => r.json()).then(setData).catch(() => setData({}))
		fetch(`${api}/api/v1/monitoring/timeseries/cpu?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => setCpu(d.series || [])).catch(() => setCpu([]))
		fetch(`${api}/api/v1/monitoring/timeseries/ram?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => setRam(d.series || [])).catch(() => setRam([]))
		fetch(`${api}/api/v1/monitoring/timeseries/bandwidth?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => { setBwIn(d.in || []); setBwOut(d.out || []) }).catch(() => { setBwIn([]); setBwOut([]) })
		const url = api.replace('http', 'ws') + '/api/v1/ws/metrics'
		const ws = new WebSocket(url)
		wsRef.current = ws
		ws.onmessage = (ev) => {
			try {
				const m = JSON.parse(ev.data)
				setLive((prev) => {
					const next = [...prev, { ts: m.ts, cpu: m.cpu, ram: m.ram, in: m.in, out: m.out }]
					return next.slice(-120)
				})
				setLastUpdate(new Date())
			} catch {}
		}
		ws.onclose = () => { wsRef.current = null }
		return () => { ws.close() }
	}, [api, range])
	// Форматируем время с фиксированной частотой обновления
	const formattedTime = useMemo(() => {
		return lastUpdate.toLocaleTimeString('ru-RU')
	}, [Math.floor(lastUpdate.getTime() / 1000)]) // Обновляем только каждую секунду

	// Дополнительные данные для графиков
	const serviceData = useMemo(() => {
		if (!data.services) return []
		return Object.entries(data.services).map(([name, status]) => ({
			name,
			status: status === 'up' ? 1 : 0,
			fill: status === 'up' ? 'var(--chart-green)' : 'var(--chart-red)'
		}))
	}, [data.services])

	const resourceData = useMemo(() => [
		{ name: 'CPU', value: Math.round((data.cpu_load || 0) * 100), fill: 'var(--chart-blue)' },
		{ name: 'RAM', value: Math.round((data.ram_usage || 0) * 100), fill: 'var(--chart-orange)' },
		{ name: 'Свободно', value: 100 - Math.round(((data.cpu_load || 0) + (data.ram_usage || 0)) * 50), fill: 'var(--chart-green)' }
	], [data])

	return (
		<div>
			{/* Заголовок и управление */}
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">Мониторинг системы</h2>
				<div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
					<div style={{ fontSize: '0.9em', color: 'var(--gpn-dark-gray)' }}>
						Обновлено: {formattedTime}
					</div>
					<select value={range} onChange={(e) => setRange(e.target.value)} style={{ minWidth: '100px' }}>
						<option value="1h">1 час</option>
						<option value="6h">6 часов</option>
						<option value="12h">12 часов</option>
						<option value="1d">1 день</option>
						<option value="7d">7 дней</option>
						<option value="30d">30 дней</option>
						<option value="90d">90 дней</option>
					</select>
				</div>
			</div>

			{/* Карточки метрик */}
			<div className="metrics-grid">
				<div className="metric-card">
					<div className="metric-value">{Math.round((data.cpu_load || 0) * 100)}%</div>
					<div className="metric-label">Процессор</div>
				</div>
				<div className="metric-card">
					<div className="metric-value">{Math.round((data.ram_usage || 0) * 100)}%</div>
					<div className="metric-label">Память</div>
				</div>
				<div className="metric-card">
					<div className="metric-value">{data.network_in_mbps || 0}</div>
					<div className="metric-label">Входящий трафик (Мбит/с)</div>
				</div>
				<div className="metric-card">
					<div className="metric-value">{data.network_out_mbps || 0}</div>
					<div className="metric-label">Исходящий трафик (Мбит/с)</div>
				</div>
			</div>

			{/* Основные графики */}
			<div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
				{/* Живые данные */}
				<div className="chart-container">
					<h3 className="chart-title">Мониторинг в реальном времени</h3>
					<div style={{ width: '100%', height: 280 }}>
						<ResponsiveContainer>
							<LineChart data={live} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis 
									dataKey="ts" 
									tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
									minTickGap={32}
									tick={{ fontSize: 12 }}
								/>
								<YAxis domain={[0, 1]} yAxisId="l" tick={{ fontSize: 12 }} />
								<YAxis orientation="right" yAxisId="r" tick={{ fontSize: 12 }} />
								<Tooltip 
									labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')}
									contentStyle={{ 
										background: 'white', 
										border: '1px solid var(--gpn-blue)',
										borderRadius: '6px'
									}}
								/>
								<Legend />
								<Line type="monotone" yAxisId="l" dataKey="cpu" name="CPU" stroke="var(--chart-blue)" strokeWidth={2} dot={false} />
								<Line type="monotone" yAxisId="l" dataKey="ram" name="RAM" stroke="var(--chart-orange)" strokeWidth={2} dot={false} />
								<Line type="monotone" yAxisId="r" dataKey="in" name="Входящий (Мбит/с)" stroke="var(--chart-green)" strokeWidth={2} dot={false} />
								<Line type="monotone" yAxisId="r" dataKey="out" name="Исходящий (Мбит/с)" stroke="var(--chart-red)" strokeWidth={2} dot={false} />
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* Круговая диаграмма ресурсов */}
				<div className="chart-container">
					<h3 className="chart-title">Использование ресурсов</h3>
					<div style={{ width: '100%', height: 280 }}>
						<ResponsiveContainer>
							<PieChart>
								<Pie
									data={resourceData}
									cx="50%"
									cy="50%"
									outerRadius={80}
									fill="#8884d8"
									dataKey="value"
									label={({ name, value }) => `${name}: ${value}%`}
								>
									{resourceData.map((entry, index) => (
										<Cell key={`cell-${index}`} fill={entry.fill} />
									))}
								</Pie>
								<Tooltip />
							</PieChart>
						</ResponsiveContainer>
					</div>
				</div>
			</div>

			{/* Сервисы */}
			{serviceData.length > 0 && (
				<div className="chart-container">
					<h3 className="chart-title">Состояние сервисов</h3>
					<div style={{ width: '100%', height: 200 }}>
						<ResponsiveContainer>
							<BarChart data={serviceData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis dataKey="name" tick={{ fontSize: 12 }} />
								<YAxis domain={[0, 1]} tickFormatter={(v) => v ? 'UP' : 'DOWN'} tick={{ fontSize: 12 }} />
								<Tooltip formatter={(v) => [v ? 'Работает' : 'Остановлен', 'Статус']} />
								<Bar dataKey="status" fill="var(--chart-blue)" />
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>
			)}

			{/* Исторические данные */}
			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
				{/* CPU */}
				<div className="chart-container">
					<h3 className="chart-title">История процессора</h3>
					<div style={{ width: '100%', height: 240 }}>
						<ResponsiveContainer>
							<LineChart data={cpu} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis 
									dataKey="ts" 
									tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
									minTickGap={32}
									tick={{ fontSize: 12 }}
								/>
								<YAxis domain={[0, 1]} tickFormatter={(v) => `${Math.round(v*100)}%`} tick={{ fontSize: 12 }} />
								<Tooltip 
									labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')} 
									formatter={(v) => [`${Math.round((Number(v)||0)*100)}%`, 'CPU']}
								/>
								<Line type="monotone" dataKey="value" name="CPU" stroke="var(--chart-blue)" strokeWidth={2} dot={false} />
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* RAM */}
				<div className="chart-container">
					<h3 className="chart-title">История памяти</h3>
					<div style={{ width: '100%', height: 240 }}>
						<ResponsiveContainer>
							<LineChart data={ram} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis 
									dataKey="ts" 
									tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
									minTickGap={32}
									tick={{ fontSize: 12 }}
								/>
								<YAxis domain={[0, 1]} tickFormatter={(v) => `${Math.round(v*100)}%`} tick={{ fontSize: 12 }} />
								<Tooltip 
									labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')} 
									formatter={(v) => [`${Math.round((Number(v)||0)*100)}%`, 'RAM']}
								/>
								<Line type="monotone" dataKey="value" name="RAM" stroke="var(--chart-orange)" strokeWidth={2} dot={false} />
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>
			</div>

			{/* Сетевой трафик */}
			<div className="chart-container" style={{ marginTop: 20 }}>
				<h3 className="chart-title">Сетевой трафик</h3>
				<div style={{ width: '100%', height: 260 }}>
					<ResponsiveContainer>
						<LineChart data={bwIn.map((p, i) => ({ ts: p.ts, in: p.value, out: (bwOut[i]?.value)||0 }))} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
							<XAxis 
								dataKey="ts" 
								tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
								minTickGap={32}
								tick={{ fontSize: 12 }}
							/>
							<YAxis tick={{ fontSize: 12 }} />
							<Tooltip 
								labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')}
								formatter={(v, name) => [`${v} Мбит/с`, name === 'in' ? 'Входящий' : 'Исходящий']}
							/>
							<Legend />
							<Line type="monotone" dataKey="in" name="Входящий" stroke="var(--chart-green)" strokeWidth={2} dot={false} />
							<Line type="monotone" dataKey="out" name="Исходящий" stroke="var(--chart-red)" strokeWidth={2} dot={false} />
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	)
}
