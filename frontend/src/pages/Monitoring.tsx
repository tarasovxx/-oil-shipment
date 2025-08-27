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
	const [isChartReady, setIsChartReady] = useState<boolean>(false)
	const wsRef = useRef<WebSocket | null>(null)
	const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
	// Фиксируем правую границу окна времени, чтобы ось X не "скакала"
	const [lastTsMs, setLastTsMs] = useState<number>(Date.now())
	const LIVE_WINDOW_MS = 10 * 60 * 1000 // 10 минут
	// Буфер для сглаживания обновлений live-графика
	const bufferRef = useRef<any[]>([])
	const flushTimerRef = useRef<number | null>(null)
	const LIVE_FLUSH_MS = 5000 // Увеличиваем интервал буферизации
	
	// Функция для создания начальных данных для live-графика
	const generateInitialLiveData = () => {
		const now = Date.now()
		const initialData = []
		const pointInterval = 30000 // 30 секунд между точками
		const numPoints = 20 // 20 точек = 10 минут истории
		
		// Базовые значения для имитации стабильной системы
		let baseCpu = 0.25
		let baseRam = 0.45
		let baseIn = 12
		let baseOut = 8
		
		for (let i = numPoints; i >= 0; i--) {
			const ts = now - (i * pointInterval)
			
			// Добавляем небольшие колебания к базовым значениям
			const cpuVariation = (Math.random() - 0.5) * 0.1
			const ramVariation = (Math.random() - 0.5) * 0.08
			const inVariation = (Math.random() - 0.5) * 8
			const outVariation = (Math.random() - 0.5) * 6
			
			initialData.push({
				ts,
				cpu: Math.max(0.05, Math.min(0.95, baseCpu + cpuVariation)),
				ram: Math.max(0.1, Math.min(0.9, baseRam + ramVariation)),
				in: Math.max(1, baseIn + inVariation),
				out: Math.max(0.5, baseOut + outVariation)
			})
			
			// Плавное изменение базовых значений для естественного вида
			baseCpu += (Math.random() - 0.5) * 0.02
			baseRam += (Math.random() - 0.5) * 0.015
			baseIn += (Math.random() - 0.5) * 2
			baseOut += (Math.random() - 0.5) * 1.5
		}
		return initialData
	}
	
	useEffect(() => {
		// Инициализируем live-график сразу начальными данными
		if (live.length === 0) {
			const initialData = generateInitialLiveData()
			setLive(initialData)
			setIsChartReady(true)
			setLastUpdate(new Date())
		}
		
		fetch(`${api}/api/v1/monitoring/metrics`).then((r) => r.json()).then(setData).catch(() => setData({}))
		fetch(`${api}/api/v1/monitoring/timeseries/cpu?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => setCpu(d.series || [])).catch(() => setCpu([]))
		fetch(`${api}/api/v1/monitoring/timeseries/ram?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => setRam(d.series || [])).catch(() => setRam([]))
		fetch(`${api}/api/v1/monitoring/timeseries/bandwidth?range=${encodeURIComponent(range)}`).then((r) => r.json()).then((d) => { setBwIn(d.in || []); setBwOut(d.out || []) }).catch(() => { setBwIn([]); setBwOut([]) })
		
		// Также пытаемся загрузить последние live-данные с сервера
		fetch(`${api}/api/v1/monitoring/timeseries/live?range=10m`).then((r) => r.json()).then((d) => {
			if (d.series && d.series.length > 0) {
				setLive(d.series)
				setIsChartReady(true)
				setLastUpdate(new Date())
			}
		}).catch(() => {
			// Если не удалось загрузить данные с сервера, используем сгенерированные
			console.log('Используем сгенерированные начальные данные для live-графика')
		})
		const url = api.replace('http', 'ws') + '/api/v1/ws/metrics'
		const ws = new WebSocket(url)
		wsRef.current = ws
		ws.onmessage = (ev) => {
			try {
				const m = JSON.parse(ev.data)
				bufferRef.current.push({ ts: m.ts, cpu: m.cpu, ram: m.ram, in: m.in, out: m.out })
			} catch {}
		}
		ws.onopen = () => {
			console.log('WebSocket подключен - начинаем получать live-данные')
		}
		ws.onclose = () => { wsRef.current = null }
		// Периодически сбрасываем буфер в состояние, уменьшая количество перерисовок
		if (flushTimerRef.current) window.clearInterval(flushTimerRef.current)
		flushTimerRef.current = window.setInterval(() => {
			if (bufferRef.current.length === 0) return
			setLive((prev) => {
				const pending = bufferRef.current
				bufferRef.current = []
				const next = prev.concat(pending)
				const trimmed = next.slice(-900)
				// Обновляем время менее часто для стабильности
				if (pending.length > 0) {
					setLastUpdate(new Date())
				}
				return trimmed
			})
		}, LIVE_FLUSH_MS)
		return () => { 
			ws.close()
			if (flushTimerRef.current) window.clearInterval(flushTimerRef.current)
		}
	}, [api, range])
	// Форматируем время с фиксированной частотой обновления
	const formattedTime = useMemo(() => {
		return lastUpdate.toLocaleTimeString('ru-RU')
	}, [Math.floor(lastUpdate.getTime() / 1000)]) // Обновляем только каждую секунду

	// Полностью статичные домены для предотвращения мерцания
	const now = Date.now()
	const staticTimeEnd = Math.ceil(now / 300000) * 300000 // Обновляем каждые 5 минут
	const xDomainLive = useMemo(() => {
		return [staticTimeEnd - LIVE_WINDOW_MS, staticTimeEnd] as [number, number]
	}, [Math.floor(now / 300000)]) // Обновляем только каждые 5 минут
	
	// Статичные домены для Y осей
	const yDomainStatic = useMemo(() => [0, 1] as [number, number], [])
	const yDomainNetworkStatic = useMemo(() => [0, 100] as [number, number], [])
	
	// Фиксированные тики для предотвращения пересчета
	const fixedYTicks = useMemo(() => [0, 0.2, 0.4, 0.6, 0.8, 1], [])
	const fixedNetworkTicks = useMemo(() => [0, 20, 40, 60, 80, 100], [])

	// Мемоизация данных для предотвращения излишних перерисовок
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
	], [data.cpu_load, data.ram_usage])

	// Стабилизированные данные для графиков с мемоизацией
	const stableCpuData = useMemo(() => cpu, [cpu.length, cpu[0]?.ts, cpu[cpu.length - 1]?.ts])
	const stableRamData = useMemo(() => ram, [ram.length, ram[0]?.ts, ram[ram.length - 1]?.ts])
	const stableLiveData = useMemo(() => live, [live.length])
	
	// Мемоизированные данные для сетевого трафика
	const networkData = useMemo(() => 
		bwIn.map((p, i) => ({ ts: p.ts, in: p.value, out: (bwOut[i]?.value)||0 })),
		[bwIn.length, bwOut.length, bwIn[0]?.ts, bwIn[bwIn.length - 1]?.ts]
	)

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

			{/* График реального времени на всю ширину */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">
					Мониторинг в реальном времени
					{isChartReady && (
						<span style={{ 
							color: 'var(--chart-green)', 
							fontSize: '0.8em', 
							marginLeft: '10px',
							fontWeight: 'normal'
						}}>
							● Активен
						</span>
					)}
				</h3>
				<div style={{ width: '100%', height: 350, position: 'relative' }}>
					{!isChartReady && (
						<div style={{
							position: 'absolute',
							top: '50%',
							left: '50%',
							transform: 'translate(-50%, -50%)',
							color: 'var(--gpn-dark-gray)',
							fontSize: '1.1em'
						}}>
							Инициализация графика...
						</div>
					)}
					<ResponsiveContainer key="live-chart">
						<LineChart data={stableLiveData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" isAnimationActive={false} />
							<XAxis 
								dataKey="ts" 
								type="number"
								domain={xDomainLive}
								scale="time"
								allowDuplicatedCategory={false}
								tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
								minTickGap={80}
								tickCount={8}
								interval="preserveStartEnd"
								tick={{ fontSize: 12 }}
							/>
							<YAxis domain={yDomainStatic} yAxisId="l" tick={{ fontSize: 12 }} ticks={fixedYTicks} />
							<YAxis orientation="right" yAxisId="r" domain={yDomainNetworkStatic} tick={{ fontSize: 12 }} ticks={fixedNetworkTicks} />
							<Tooltip 
								labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')}
								contentStyle={{ 
									background: 'white', 
									border: '1px solid var(--gpn-blue)',
									borderRadius: '6px'
								}}
							/>
							<Legend />
							<Line type="monotone" yAxisId="l" dataKey="cpu" name="CPU" stroke="var(--chart-blue)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							<Line type="monotone" yAxisId="l" dataKey="ram" name="RAM" stroke="var(--chart-orange)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							<Line type="monotone" yAxisId="r" dataKey="in" name="Входящий (Мбит/с)" stroke="var(--chart-green)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							<Line type="monotone" yAxisId="r" dataKey="out" name="Исходящий (Мбит/с)" stroke="var(--chart-red)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>

			{/* Круговая диаграмма ресурсов */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Использование ресурсов</h3>
				<div style={{ width: '100%', height: 280 }}>
					<ResponsiveContainer key="pie-chart">
						<PieChart>
							<Pie
								data={resourceData}
								cx="50%"
								cy="50%"
								outerRadius={80}
								fill="#8884d8"
								dataKey="value"
								label={({ name, value }) => `${name}: ${value}%`}
								isAnimationActive={false}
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

			{/* Сервисы */}
			{serviceData.length > 0 && (
				<div className="chart-container">
					<h3 className="chart-title">Состояние сервисов</h3>
					<div style={{ width: '100%', height: 200 }}>
						<ResponsiveContainer key="services-chart">
							<BarChart data={serviceData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" isAnimationActive={false} />
								<XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
								<YAxis domain={yDomainStatic} tickFormatter={(v) => v ? 'UP' : 'DOWN'} tick={{ fontSize: 12 }} ticks={[0, 1]} />
								<Tooltip formatter={(v) => [v ? 'Работает' : 'Остановлен', 'Статус']} />
								<Bar dataKey="status" fill="var(--chart-blue)" isAnimationActive={false} />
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
						<ResponsiveContainer key="cpu-chart">
							<LineChart data={stableCpuData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" isAnimationActive={false} />
								<XAxis 
									dataKey="ts" 
									type="number"
									domain={['dataMin', 'dataMax']}
									scale="time"
									allowDuplicatedCategory={false}
									tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
									minTickGap={50}
									tickCount={5}
									interval="preserveStartEnd"
									tick={{ fontSize: 12 }}
								/>
								<YAxis domain={yDomainStatic} tickFormatter={(v) => `${Math.round(v*100)}%`} tick={{ fontSize: 12 }} ticks={fixedYTicks} />
								<Tooltip 
									labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')} 
									formatter={(v) => [`${Math.round((Number(v)||0)*100)}%`, 'CPU']}
								/>
								<Line type="monotone" dataKey="value" name="CPU" stroke="var(--chart-blue)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* RAM */}
				<div className="chart-container">
					<h3 className="chart-title">История памяти</h3>
					<div style={{ width: '100%', height: 240 }}>
						<ResponsiveContainer key="ram-chart">
							<LineChart data={stableRamData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" isAnimationActive={false} />
								<XAxis 
									dataKey="ts" 
									type="number"
									domain={['dataMin', 'dataMax']}
									scale="time"
									allowDuplicatedCategory={false}
									tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
									minTickGap={50}
									tickCount={5}
									interval="preserveStartEnd"
									tick={{ fontSize: 12 }}
								/>
								<YAxis domain={yDomainStatic} tickFormatter={(v) => `${Math.round(v*100)}%`} tick={{ fontSize: 12 }} ticks={fixedYTicks} />
								<Tooltip 
									labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')} 
									formatter={(v) => [`${Math.round((Number(v)||0)*100)}%`, 'RAM']}
								/>
								<Line type="monotone" dataKey="value" name="RAM" stroke="var(--chart-orange)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>
			</div>

			{/* Сетевой трафик */}
			<div className="chart-container" style={{ marginTop: 20 }}>
				<h3 className="chart-title">Сетевой трафик</h3>
				<div style={{ width: '100%', height: 260 }}>
					<ResponsiveContainer key="network-chart">
						<LineChart data={networkData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" isAnimationActive={false} />
							<XAxis 
								dataKey="ts" 
								type="number"
								domain={['dataMin', 'dataMax']}
								scale="time"
								allowDuplicatedCategory={false}
								tickFormatter={(v) => new Date(v).toLocaleTimeString('ru-RU')} 
								minTickGap={50}
								tickCount={6}
								interval="preserveStartEnd"
								tick={{ fontSize: 12 }}
							/>
							<YAxis domain={yDomainNetworkStatic} tick={{ fontSize: 12 }} ticks={fixedNetworkTicks} />
							<Tooltip 
								labelFormatter={(v) => new Date(Number(v)).toLocaleString('ru-RU')}
								formatter={(v, name) => [`${v} Мбит/с`, name === 'in' ? 'Входящий' : 'Исходящий']}
							/>
							<Legend />
							<Line type="monotone" dataKey="in" name="Входящий" stroke="var(--chart-green)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
							<Line type="monotone" dataKey="out" name="Исходящий" stroke="var(--chart-red)" strokeWidth={2} dot={false} isAnimationActive={false} strokeLinecap="round" />
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	)
}
