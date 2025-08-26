import { useEffect, useState, useMemo, useRef } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

type NetworkNode = {
	id: string
	name: string
	type: 'server' | 'database' | 'loadbalancer' | 'firewall' | 'switch' | 'router' | 'security' | 'monitoring'
	status: 'online' | 'offline' | 'isolated' | 'warning'
	cpu: number
	memory: number
	network_in: number
	network_out: number
	connections: number
	security_level: 'low' | 'medium' | 'high' | 'critical'
	location: { x: number; y: number }
	zone: 'dmz' | 'internal' | 'secure' | 'isolated'
}

type NetworkConnection = {
	source: string
	target: string
	bandwidth: number
	latency: number
	status: 'active' | 'inactive' | 'blocked'
	security: 'encrypted' | 'plain' | 'vpn'
}

type ZoneInfo = {
	name: string
	color: string
	security_level: string
	nodes_count: number
	status: 'secured' | 'compromised' | 'isolated'
}

export default function TopologyPage() {
	const [nodes, setNodes] = useState<NetworkNode[]>([])
	const [connections, setConnections] = useState<NetworkConnection[]>([])
	const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null)
	const [selectedZone, setSelectedZone] = useState<string>('all')
	const containerRef = useRef<HTMLDivElement>(null)
	const BASE_WIDTH = 1000
	const BASE_HEIGHT = 600
	const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({ width: BASE_WIDTH, height: BASE_HEIGHT })

	useEffect(() => {
		if (!containerRef.current) return
		const el = containerRef.current
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) {
				const cr = entry.contentRect
				setCanvasSize({ width: cr.width, height: cr.height })
			}
		})
		ro.observe(el)
		return () => ro.disconnect()
	}, [])

	useEffect(() => {
		// Генерация сетевой топологии
		const generateNodes = (): NetworkNode[] => {
			return [
				// DMZ зона (верх схемы): y: 50-170
				{ id: 'internet', name: 'Internet', type: 'router', status: 'offline', cpu: 0, memory: 0, network_in: 0, network_out: 0, connections: 0, security_level: 'low', location: { x: 500, y: 70 }, zone: 'dmz' },
				{ id: 'firewall', name: 'Firewall', type: 'firewall', status: 'online', cpu: 25, memory: 40, network_in: 1200, network_out: 800, connections: 450, security_level: 'critical', location: { x: 520, y: 120 }, zone: 'dmz' },
				{ id: 'loadbalancer', name: 'Load Balancer', type: 'loadbalancer', status: 'online', cpu: 45, memory: 60, network_in: 2500, network_out: 2200, connections: 180, security_level: 'high', location: { x: 500, y: 170 }, zone: 'dmz' },
				
				// Внутренняя сеть (середина схемы): y: 220-300
				{ id: 'switch01', name: 'Core Switch', type: 'switch', status: 'online', cpu: 15, memory: 30, network_in: 5000, network_out: 5000, connections: 500, security_level: 'medium', location: { x: 500, y: 260 }, zone: 'internal' },
				{ id: 'web01', name: 'WEB-01', type: 'server', status: 'isolated', cpu: 65, memory: 75, network_in: 800, network_out: 1200, connections: 120, security_level: 'high', location: { x: 380, y: 260 }, zone: 'internal' },
				{ id: 'web02', name: 'WEB-02', type: 'server', status: 'isolated', cpu: 55, memory: 68, network_in: 750, network_out: 1100, connections: 110, security_level: 'high', location: { x: 620, y: 260 }, zone: 'internal' },
				
				// Защищенная зона (низ схемы): y: 350-550
				{ id: 'monitoring', name: 'Monitoring-01', type: 'monitoring', status: 'online', cpu: 35, memory: 55, network_in: 200, network_out: 150, connections: 50, security_level: 'high', location: { x: 120, y: 380 }, zone: 'secure' },
				{ id: 'security', name: 'Security-01', type: 'security', status: 'online', cpu: 40, memory: 65, network_in: 300, network_out: 250, connections: 75, security_level: 'critical', location: { x: 880, y: 380 }, zone: 'secure' },
				{ id: 'app01', name: 'APP-01', type: 'server', status: 'isolated', cpu: 70, memory: 80, network_in: 600, network_out: 900, connections: 85, security_level: 'high', location: { x: 280, y: 440 }, zone: 'secure' },
				{ id: 'app02', name: 'APP-02', type: 'server', status: 'isolated', cpu: 72, memory: 82, network_in: 620, network_out: 920, connections: 88, security_level: 'high', location: { x: 720, y: 440 }, zone: 'secure' },
				{ id: 'db01', name: 'DB-01', type: 'database', status: 'isolated', cpu: 45, memory: 90, network_in: 400, network_out: 300, connections: 25, security_level: 'critical', location: { x: 380, y: 520 }, zone: 'secure' },
				{ id: 'db02', name: 'DB-02', type: 'database', status: 'isolated', cpu: 48, memory: 88, network_in: 420, network_out: 320, connections: 28, security_level: 'critical', location: { x: 620, y: 520 }, zone: 'secure' },
			]
		}

		const generateConnections = (): NetworkConnection[] => {
			return [
				// Заблокированное соединение с интернетом (режим изоляции)
				{ source: 'internet', target: 'firewall', bandwidth: 1000, latency: 5, status: 'blocked', security: 'encrypted' },
				
				// Соединения в DMZ зоне
				{ source: 'firewall', target: 'loadbalancer', bandwidth: 10000, latency: 1, status: 'active', security: 'encrypted' },
				{ source: 'loadbalancer', target: 'switch01', bandwidth: 10000, latency: 1, status: 'active', security: 'encrypted' },
				
				// Соединения внутренней сети
				{ source: 'switch01', target: 'web01', bandwidth: 1000, latency: 1, status: 'active', security: 'encrypted' },
				{ source: 'switch01', target: 'web02', bandwidth: 1000, latency: 1, status: 'active', security: 'encrypted' },
				
				// Соединения между внутренней и защищенной зонами (VPN туннели)
				{ source: 'web01', target: 'app01', bandwidth: 1000, latency: 2, status: 'active', security: 'vpn' },
				{ source: 'web02', target: 'app02', bandwidth: 1000, latency: 2, status: 'active', security: 'vpn' },
				
				// Соединения в защищенной зоне
				{ source: 'app01', target: 'db01', bandwidth: 1000, latency: 1, status: 'active', security: 'vpn' },
				{ source: 'app02', target: 'db02', bandwidth: 1000, latency: 1, status: 'active', security: 'vpn' },
				
				// Мониторинг и безопасность (изолированные соединения)
				{ source: 'monitoring', target: 'web01', bandwidth: 500, latency: 1, status: 'active', security: 'vpn' },
				{ source: 'monitoring', target: 'app01', bandwidth: 500, latency: 1, status: 'active', security: 'vpn' },
				{ source: 'security', target: 'web02', bandwidth: 500, latency: 1, status: 'active', security: 'vpn' },
				{ source: 'security', target: 'app02', bandwidth: 500, latency: 1, status: 'active', security: 'vpn' },
				
				// Репликация баз данных
				{ source: 'db01', target: 'db02', bandwidth: 1000, latency: 1, status: 'active', security: 'vpn' },
			]
		}

		setNodes(generateNodes())
		setConnections(generateConnections())
	}, [])

	const zones: Record<string, ZoneInfo> = {
		dmz: { name: 'DMZ зона', color: '#ffeb3b', security_level: 'Средний', nodes_count: 0, status: 'secured' },
		internal: { name: 'Внутренняя сеть', color: '#4caf50', security_level: 'Высокий', nodes_count: 0, status: 'isolated' },
		secure: { name: 'Защищенная зона', color: '#2196f3', security_level: 'Критический', nodes_count: 0, status: 'secured' },
		isolated: { name: 'Изолированная зона', color: '#f44336', security_level: 'Максимальный', nodes_count: 0, status: 'isolated' }
	}

	// Подсчет узлов по зонам
	Object.keys(zones).forEach(zone => {
		zones[zone].nodes_count = nodes.filter(node => node.zone === zone).length
	})

	const getNodeColor = (node: NetworkNode): string => {
		if (node.status === 'offline') return '#666666'
		if (node.status === 'isolated') return '#f44336'
		if (node.status === 'warning') return '#ff9800'
		return '#4caf50'
	}

	const getNodeIcon = (type: NetworkNode['type']): string => {
		const icons = {
			server: '🖥️',
			database: '🗄️',
			loadbalancer: '⚖️',
			firewall: '🛡️',
			switch: '🔗',
			router: '📡',
			security: '🔒',
			monitoring: '📊'
		}
		return icons[type] || '💻'
	}

	const getConnectionColor = (conn: NetworkConnection): string => {
		if (conn.status === 'blocked') return '#f44336'
		if (conn.status === 'inactive') return '#666666'
		if (conn.security === 'encrypted') return '#4caf50'
		if (conn.security === 'vpn') return '#2196f3'
		return '#ff9800'
	}

	const filteredNodes = selectedZone === 'all' ? nodes : nodes.filter(node => node.zone === selectedZone)

	// Статистика по статусам
	const statusStats = useMemo(() => {
		const stats = nodes.reduce((acc, node) => {
			acc[node.status] = (acc[node.status] || 0) + 1
			return acc
		}, {} as Record<string, number>)

		return Object.entries(stats).map(([status, count]) => ({
			name: status === 'online' ? 'В сети' : 
				  status === 'offline' ? 'Отключен' : 
				  status === 'isolated' ? 'Изолирован' : 'Предупреждение',
			value: count,
			fill: status === 'online' ? 'var(--chart-green)' : 
				  status === 'offline' ? 'var(--gpn-dark-gray)' : 
				  status === 'isolated' ? 'var(--chart-red)' : 'var(--gpn-orange)'
		}))
	}, [nodes])

	// Данные производительности
	const performanceData = nodes.map(node => ({
		name: node.name,
		cpu: node.cpu,
		memory: node.memory,
		connections: node.connections
	}))

	const scaleX = canvasSize.width / BASE_WIDTH
	const scaleY = canvasSize.height / BASE_HEIGHT
	const scale = Math.min(scaleX, scaleY)
	const mapX = (x: number) => x * scaleX
	const mapY = (y: number) => y * scaleY
	const nodeDiameter = Math.max(44, Math.min(80, 60 * scale))

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">Сетевая топология терминала</h2>
				<select 
					value={selectedZone} 
					onChange={(e) => setSelectedZone(e.target.value)}
					style={{ minWidth: '200px' }}
				>
					<option value="all">Все зоны</option>
					{Object.entries(zones).map(([key, zone]) => (
						<option key={key} value={key}>{zone.name}</option>
					))}
				</select>
			</div>

			{/* Статистика зон */}
			<div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
				{Object.entries(zones).map(([key, zone]) => (
					<div key={key} className="metric-card" style={{ 
						background: zone.color,
						color: key === 'dmz' ? 'black' : 'white'
					}}>
						<div className="metric-value">{zone.nodes_count}</div>
						<div className="metric-label">{zone.name}</div>
						<div style={{ fontSize: '0.8em', marginTop: 4 }}>
							{zone.status === 'isolated' ? '🔒 Изолировано' : '✅ Защищено'}
						</div>
					</div>
				))}
			</div>

			{/* Основная топология */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
					<h3 className="chart-title">Схема сети (режим изоляции)</h3>
					<div style={{
						display: 'flex',
						alignItems: 'center',
						gap: 8,
						padding: '6px 12px',
						background: 'rgba(244, 67, 54, 0.1)',
						border: '1px solid #f44336',
						borderRadius: '4px',
						fontSize: '0.85em',
						fontWeight: 600,
						color: '#f44336'
					}}>
						🔒 РЕЖИМ ИЗОЛЯЦИИ АКТИВЕН
					</div>
				</div>
				<div ref={containerRef} style={{ 
					width: '100%', 
					height: `${700}px`, 
					position: 'relative',
					background: 'linear-gradient(135deg, #f0f6ff 0%, #e6f0fa 100%)',
					border: '2px solid var(--gpn-blue)',
					borderRadius: '8px',
					overflow: 'hidden'
				}}>
					{/* Зоны */}
					<div style={{
						position: 'absolute',
						top: 10,
						left: 10,
						right: 10,
						bottom: 10,
						background: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'40\' height=\'40\' viewBox=\'0 0 40 40\'%3E%3Cg fill=\'%23003d6b\' fill-opacity=\'0.03\'%3E%3Cpath d=\'M0 0h40v40H0V0z\'/%3E%3C/g%3E%3C/svg%3E")',
					}}>
						{/* DMZ зона */}
						<div style={{
							position: 'absolute',
							top: `${20 * scaleY}px`,
							left: '35%',
							right: '35%',
							height: `${180 * scaleY}px`,
							background: 'rgba(255, 235, 59, 0.2)',
							border: '2px dashed #ffeb3b',
							borderRadius: '8px',
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'center',
							padding: '5px',
							fontSize: '0.8em',
							fontWeight: 600,
							color: '#f57f17'
						}}>
							DMZ ЗОНА
						</div>

						{/* Внутренняя сеть */}
						<div style={{
							position: 'absolute',
							top: `${220 * scaleY}px`,
							left: '30%',
							right: '30%',
							height: `${80 * scaleY}px`,
							background: 'rgba(76, 175, 80, 0.2)',
							border: '2px dashed #4caf50',
							borderRadius: '8px',
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'center',
							padding: '5px',
							fontSize: '0.8em',
							fontWeight: 600,
							color: '#2e7d32'
						}}>
							ВНУТРЕННЯЯ СЕТЬ
						</div>

						{/* Защищенная зона */}
						<div style={{
							position: 'absolute',
							top: `${320 * scaleY}px`,
							left: '8%',
							right: '8%',
							bottom: `${15 * scaleY}px`,
							background: 'rgba(33, 150, 243, 0.2)',
							border: '2px dashed #2196f3',
							borderRadius: '8px',
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'center',
							padding: '5px',
							fontSize: '0.8em',
							fontWeight: 600,
							color: '#1565c0'
						}}>
							ЗАЩИЩЕННАЯ ЗОНА
						</div>
					</div>

					{/* Соединения */}
					<svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
						{connections.map((conn, index) => {
							const sourceNode = nodes.find(n => n.id === conn.source)
							const targetNode = nodes.find(n => n.id === conn.target)
							if (!sourceNode || !targetNode) return null

							return (
								<line
									key={index}
									x1={mapX(sourceNode.location.x)}
									y1={mapY(sourceNode.location.y)}
									x2={mapX(targetNode.location.x)}
									y2={mapY(targetNode.location.y)}
									stroke={getConnectionColor(conn)}
									strokeWidth={conn.status === 'blocked' ? 4 : 2}
									strokeDasharray={conn.status === 'blocked' ? '10,5' : 'none'}
									opacity={0.8}
								/>
							)
						})}
					</svg>

					{/* Узлы */}
					{filteredNodes.map((node) => (
						<div
							key={node.id}
							style={{
								position: 'absolute',
								left: mapX(node.location.x) - nodeDiameter / 2,
								top: mapY(node.location.y) - nodeDiameter / 2,
								width: nodeDiameter,
								height: nodeDiameter,
								background: getNodeColor(node),
								border: `3px solid ${selectedNode?.id === node.id ? 'var(--gpn-orange)' : 'white'}`,
								borderRadius: '50%',
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								cursor: 'pointer',
								boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
								transition: 'all 0.2s ease',
								fontSize: `${Math.max(14, Math.min(22, 20 * scale))}px`
							}}
							onClick={() => setSelectedNode(selectedNode?.id === node.id ? null : node)}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = 'scale(1.1)'
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = 'scale(1)'
							}}
						>
							{getNodeIcon(node.type)}
							<div style={{
								position: 'absolute',
								top: `${nodeDiameter + 5}px`,
								fontSize: '0.7em',
								fontWeight: 600,
								color: 'var(--gpn-blue)',
								textAlign: 'center',
								whiteSpace: 'nowrap',
								background: 'rgba(255,255,255,0.9)',
								padding: '2px 4px',
								borderRadius: '4px'
							}}>
								{node.name}
							</div>
						</div>
					))}
				</div>
				
				{/* Легенда режима изоляции */}
				<div style={{
					marginTop: 15,
					padding: 12,
					background: 'rgba(255, 255, 255, 0.9)',
					border: '1px solid #ddd',
					borderRadius: '6px',
					fontSize: '0.8em'
				}}>
					<div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--gpn-blue)' }}>
						Легенда режима изоляции:
					</div>
					<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 20, height: 3, background: '#f44336' }}></div>
							<span>Заблокированное соединение</span>
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 20, height: 3, background: '#4caf50' }}></div>
							<span>Активное локальное соединение</span>
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 20, height: 3, background: '#2196f3' }}></div>
							<span>VPN туннель</span>
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 15, height: 15, background: '#f44336', borderRadius: '50%' }}></div>
							<span>Изолированный узел</span>
						</div>
					</div>
				</div>
			</div>

			{/* Детальная информация и статистика */}
			<div style={{ display: 'grid', gridTemplateColumns: selectedNode ? '2fr 1fr' : '1fr 1fr', gap: 20 }}>
				{/* Статистика статусов */}
				<div className="chart-container">
					<h3 className="chart-title">Статус узлов сети</h3>
					<div style={{ width: '100%', height: 250 }}>
						<ResponsiveContainer>
							<PieChart>
								<Pie
									data={statusStats}
									cx="50%"
									cy="50%"
									outerRadius={80}
									fill="#8884d8"
									dataKey="value"
									label={({ name, value }) => `${name}: ${value}`}
								>
									{statusStats.map((entry, index) => (
										<Cell key={`cell-${index}`} fill={entry.fill} />
									))}
								</Pie>
								<Tooltip />
							</PieChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* Детальная информация о выбранном узле */}
				{selectedNode ? (
					<div className="chart-container">
						<h3 className="chart-title">Информация об узле</h3>
						<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
							<div style={{ textAlign: 'center', fontSize: '2em' }}>
								{getNodeIcon(selectedNode.type)}
							</div>
							<h4 style={{ color: 'var(--gpn-blue)', textAlign: 'center', margin: 0 }}>
								{selectedNode.name}
							</h4>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.9em' }}>
								<div>Тип: <strong>{selectedNode.type}</strong></div>
								<div>Статус: <strong style={{ color: getNodeColor(selectedNode) }}>
									{selectedNode.status === 'online' ? 'В сети' : 
									 selectedNode.status === 'offline' ? 'Отключен' : 
									 selectedNode.status === 'isolated' ? 'Изолирован' : 'Предупреждение'}
								</strong></div>
								<div>CPU: <strong>{selectedNode.cpu}%</strong></div>
								<div>RAM: <strong>{selectedNode.memory}%</strong></div>
								<div>Вход: <strong>{selectedNode.network_in} Мбит/с</strong></div>
								<div>Выход: <strong>{selectedNode.network_out} Мбит/с</strong></div>
								<div>Соединения: <strong>{selectedNode.connections}</strong></div>
								<div>Безопасность: <strong>{selectedNode.security_level}</strong></div>
							</div>
							<div style={{ 
								padding: 8, 
								background: zones[selectedNode.zone].color,
								color: selectedNode.zone === 'dmz' ? 'black' : 'white',
								borderRadius: 4,
								textAlign: 'center',
								fontWeight: 600,
								fontSize: '0.9em'
							}}>
								{zones[selectedNode.zone].name}
							</div>
						</div>
					</div>
				) : (
					/* Производительность узлов */
					<div className="chart-container">
						<h3 className="chart-title">Производительность узлов</h3>
						<div style={{ width: '100%', height: 250 }}>
							<ResponsiveContainer>
								<BarChart data={performanceData.slice(0, 8)} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
									<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
									<XAxis dataKey="name" tick={{ fontSize: 10 }} />
									<YAxis tick={{ fontSize: 12 }} />
									<Tooltip />
									<Legend />
									<Bar dataKey="cpu" fill="var(--chart-blue)" name="CPU %" />
									<Bar dataKey="memory" fill="var(--chart-red)" name="RAM %" />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>
				)}
			</div>
		</div>
	)
}
