import { useEffect, useState, useMemo } from 'react'

type ThreatLevel = 'low' | 'medium' | 'high' | 'critical'

type SecurityEvent = {
	id: string
	timestamp: number
	type: 'intrusion' | 'malware' | 'ddos' | 'data_breach' | 'unauthorized_access' | 'anomaly'
	severity: ThreatLevel
	source: string
	target: string
	description: string
	status: 'active' | 'investigating' | 'mitigated' | 'resolved'
	aiConfidence: number
}

type SecurityMetrics = {
	threatsBlocked: number
	activeIncidents: number
	systemsOnline: number
	lastScan: string
	isolationStatus: 'isolated' | 'connected' | 'partial'
	aiAnomaliesDetected: number
}

export default function SecurityPage() {
	const [events, setEvents] = useState<SecurityEvent[]>([])
	const [metrics, setMetrics] = useState<SecurityMetrics>({
		threatsBlocked: 0,
		activeIncidents: 0,
		systemsOnline: 0,
		lastScan: '',
		isolationStatus: 'isolated',
		aiAnomaliesDetected: 0
	})
	const [selectedSeverity, setSelectedSeverity] = useState<ThreatLevel | 'all'>('all')

	const getEventDescription = (type: SecurityEvent['type'], severity: ThreatLevel): string => {
		const descriptions = {
			intrusion: {
				low: 'Подозрительная сетевая активность',
				medium: 'Попытка несанкционированного доступа',
				high: 'Обнаружена сетевая атака',
				critical: 'Критическое нарушение периметра безопасности'
			},
			malware: {
				low: 'Подозрительный файл в карантине',
				medium: 'Вредоносное ПО заблокировано',
				high: 'Активное вредоносное ПО обнаружено',
				critical: 'Критическая угроза вредоносного ПО'
			},
			ddos: {
				low: 'Повышенная нагрузка на сеть',
				medium: 'Возможная DDoS атака',
				high: 'DDoS атака в процессе',
				critical: 'Массированная DDoS атака'
			},
			data_breach: {
				low: 'Подозрительный доступ к данным',
				medium: 'Попытка извлечения данных',
				high: 'Утечка данных обнаружена',
				critical: 'Критическая утечка данных'
			},
			unauthorized_access: {
				low: 'Неудачная попытка входа',
				medium: 'Множественные попытки входа',
				high: 'Несанкционированный доступ',
				critical: 'Компрометация учетной записи'
			},
			anomaly: {
				low: 'Незначительная аномалия поведения',
				medium: 'Аномальная активность пользователя',
				high: 'Критическая аномалия системы',
				critical: 'Подозрение на APT атаку'
			}
		}
		return descriptions[type][severity]
	}

	useEffect(() => {
		// Симуляция данных безопасности
		const generateSecurityEvents = () => {
			const eventTypes = ['intrusion', 'malware', 'ddos', 'data_breach', 'unauthorized_access', 'anomaly'] as const
			const severities = ['low', 'medium', 'high', 'critical'] as const
			const sources = ['192.168.1.100', '10.0.0.50', 'external', '172.16.0.25', 'unknown']
			const targets = ['DB-01', 'WEB-01', 'APP-01', 'Monitoring-01', 'Security-01']
			
			const newEvents: SecurityEvent[] = []
			
			for (let i = 0; i < 25; i++) {
				const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)]
				const severity = severities[Math.floor(Math.random() * severities.length)]
				
				newEvents.push({
					id: `evt-${i + 1}`,
					timestamp: Date.now() - Math.random() * 86400000, // последние 24 часа
					type: eventType,
					severity,
					source: sources[Math.floor(Math.random() * sources.length)],
					target: targets[Math.floor(Math.random() * targets.length)],
					description: getEventDescription(eventType, severity),
					status: Math.random() > 0.7 ? 'active' : 'resolved',
					aiConfidence: Math.random() * 40 + 60 // 60-100%
				})
			}
			
			return newEvents.sort((a, b) => b.timestamp - a.timestamp)
		}

		const mockMetrics: SecurityMetrics = {
			threatsBlocked: 1247,
			activeIncidents: 3,
			systemsOnline: 15,
			lastScan: new Date().toISOString(),
			isolationStatus: 'isolated',
			aiAnomaliesDetected: 42
		}

		setEvents(generateSecurityEvents())
		setMetrics(mockMetrics)
	}, [])

	const getSeverityColor = (severity: ThreatLevel): string => {
		const colors = {
			low: 'var(--chart-green)',
			medium: 'var(--gpn-orange)',
			high: 'var(--chart-red)',
			critical: '#8B0000'
		}
		return colors[severity]
	}

	// Вспомогательные функции должны быть объявлены до первого использования,
	// иначе при вычислении useMemo произойдет ошибка TDZ (Temporal Dead Zone)
	const getTypeName = (type: string): string => {
		const names: Record<string, string> = {
			'intrusion': 'Вторжения',
			'malware': 'Вредоносное ПО',
			'ddos': 'DDoS атаки',
			'data_breach': 'Утечки данных',
			'unauthorized_access': 'Несанкц. доступ',
			'anomaly': 'Аномалии'
		}
		return names[type] || type
	}

	const getTypeColor = (type: string): string => {
		const colors: Record<string, string> = {
			'intrusion': 'var(--chart-red)',
			'malware': 'var(--gpn-orange)',
			'ddos': 'var(--chart-blue)',
			'data_breach': '#8B0000',
			'unauthorized_access': 'var(--chart-green)',
			'anomaly': 'var(--gpn-light-blue)'
		}
		return colors[type] || 'var(--gpn-dark-gray)'
	}

	const filteredEvents = selectedSeverity === 'all' 
		? events 
		: events.filter(event => event.severity === selectedSeverity)

	// Статистика по типам угроз
	const threatStats = useMemo(() => {
		const stats = events.reduce((acc, event) => {
			acc[event.type] = (acc[event.type] || 0) + 1
			return acc
		}, {} as Record<string, number>)

		return Object.entries(stats).map(([type, count]) => ({
			name: getTypeName(type),
			value: count,
			fill: getTypeColor(type)
		}))
	}, [events])

	// Временная диаграмма инцидентов
	const timelineData = useMemo(() => {
		const hours = Array.from({ length: 24 }, (_, i) => {
			const hour = new Date()
			hour.setHours(hour.getHours() - (23 - i), 0, 0, 0)
			
			const hourEvents = events.filter(event => {
				const eventTime = new Date(event.timestamp)
				return eventTime.getHours() === hour.getHours() && 
					   eventTime.toDateString() === hour.toDateString()
			})

			return {
				hour: hour.getHours(),
				events: hourEvents.length,
				critical: hourEvents.filter(e => e.severity === 'critical').length,
				high: hourEvents.filter(e => e.severity === 'high').length
			}
		})
		return hours
	}, [events])


	const isolationData = [
		{ name: 'Изолированные системы', value: 85, fill: 'var(--chart-red)' },
		{ name: 'Подключенные системы', value: 15, fill: 'var(--chart-green)' }
	]

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">Центр кибербезопасности</h2>
				<div style={{ 
					padding: '8px 16px',
					background: metrics.isolationStatus === 'isolated' ? 'var(--chart-red)' : 'var(--chart-green)',
					color: 'white',
					borderRadius: '6px',
					fontWeight: 600,
					fontSize: '0.9em'
				}}>
					🛡️ Режим изоляции: {metrics.isolationStatus === 'isolated' ? 'АКТИВЕН' : 'НЕАКТИВЕН'}
				</div>
			</div>

			{/* Критические метрики */}
			<div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
				<div className="metric-card" style={{ background: 'var(--chart-red)' }}>
					<div className="metric-value">{metrics.activeIncidents}</div>
					<div className="metric-label">Активные инциденты</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-blue)' }}>
					<div className="metric-value">{metrics.threatsBlocked}</div>
					<div className="metric-label">Угроз заблокировано</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-green)' }}>
					<div className="metric-value">{metrics.systemsOnline}</div>
					<div className="metric-label">Систем онлайн</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--gpn-orange)' }}>
					<div className="metric-value">{metrics.aiAnomaliesDetected}</div>
					<div className="metric-label">ИИ-аномалии</div>
				</div>
			</div>

			{/* Простая статистика */}
			<div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
				{/* Timeline инцидентов - простая версия */}
				<div className="chart-container">
					<h3 className="chart-title">Активность инцидентов (последние 6 часов)</h3>
					<div style={{ 
						display: 'flex', 
						justifyContent: 'space-between', 
						alignItems: 'end',
						height: 200,
						padding: '20px 0',
						borderBottom: '2px solid var(--gpn-gray)'
					}}>
						{timelineData.slice(-6).map((item, index) => (
							<div key={index} style={{ textAlign: 'center', flex: 1 }}>
								<div style={{ 
									height: Math.max(item.events * 20, 10),
									width: '60%',
									margin: '0 auto',
									background: item.critical > 0 ? 'var(--chart-red)' : 
									           item.high > 0 ? 'var(--gpn-orange)' : 'var(--chart-blue)',
									borderRadius: '4px 4px 0 0',
									marginBottom: 8
								}} />
								<div style={{ fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
									{item.hour}:00
								</div>
								<div style={{ fontSize: '0.9em', fontWeight: 600 }}>
									{item.events}
								</div>
							</div>
						))}
					</div>
					<div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 12 }}>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 12, height: 12, background: 'var(--chart-blue)', borderRadius: 2 }} />
							<span style={{ fontSize: '0.85em' }}>Обычные</span>
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 12, height: 12, background: 'var(--gpn-orange)', borderRadius: 2 }} />
							<span style={{ fontSize: '0.85em' }}>Высокие</span>
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
							<div style={{ width: 12, height: 12, background: 'var(--chart-red)', borderRadius: 2 }} />
							<span style={{ fontSize: '0.85em' }}>Критические</span>
						</div>
					</div>
				</div>

				{/* Статус изоляции - простая версия */}
				<div className="chart-container">
					<h3 className="chart-title">Статус изоляции систем</h3>
					<div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 20 }}>
						{isolationData.map((item, index) => (
							<div key={index} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
								<div style={{ 
									width: 16, 
									height: 16, 
									background: item.fill,
									borderRadius: '50%'
								}} />
								<div style={{ flex: 1 }}>
									<div style={{ fontWeight: 600, marginBottom: 4 }}>{item.name}</div>
									<div style={{ 
										width: '100%',
										height: 8,
										background: '#eee',
										borderRadius: 4,
										overflow: 'hidden'
									}}>
										<div style={{
											width: `${item.value}%`,
											height: '100%',
											background: item.fill,
											transition: 'width 0.3s ease'
										}} />
									</div>
								</div>
								<div style={{ fontWeight: 600, color: item.fill }}>
									{item.value}%
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Типы угроз - простая версия */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Распределение типов угроз</h3>
				<div style={{ 
					display: 'grid', 
					gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
					gap: 12,
					padding: 20
				}}>
					{threatStats.map((threat, index) => (
						<div key={index} style={{
							padding: 16,
							background: 'white',
							border: '1px solid rgba(0, 61, 107, 0.2)',
							borderRadius: 8,
							textAlign: 'center'
						}}>
							<div style={{
								width: 60,
								height: 60,
								background: threat.fill,
								borderRadius: '50%',
								margin: '0 auto 12px',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								color: 'white',
								fontSize: '1.5em',
								fontWeight: 'bold'
							}}>
								{threat.value}
							</div>
							<div style={{ 
								fontWeight: 600, 
								color: 'var(--gpn-blue)',
								fontSize: '0.9em'
							}}>
								{threat.name}
							</div>
						</div>
					))}
				</div>
			</div>

			{/* События безопасности */}
			<div className="chart-container">
				<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
					<h3 className="chart-title">События безопасности</h3>
					<select 
						value={selectedSeverity} 
						onChange={(e) => setSelectedSeverity(e.target.value as ThreatLevel | 'all')}
						style={{ minWidth: '150px' }}
					>
						<option value="all">Все уровни</option>
						<option value="critical">Критические</option>
						<option value="high">Высокие</option>
						<option value="medium">Средние</option>
						<option value="low">Низкие</option>
					</select>
				</div>
				
				<div style={{ 
					maxHeight: '500px', 
					overflowY: 'auto',
					display: 'flex',
					flexDirection: 'column',
					gap: 8
				}}>
					{filteredEvents.map((event) => (
						<div key={event.id} style={{
							padding: 12,
							background: 'white',
							border: `2px solid ${getSeverityColor(event.severity)}`,
							borderRadius: 8,
							display: 'grid',
							gridTemplateColumns: 'auto 1fr auto auto',
							gap: 12,
							alignItems: 'center'
						}}>
							<div style={{
								width: 12,
								height: 12,
								borderRadius: '50%',
								background: getSeverityColor(event.severity)
							}} />
							
							<div>
								<div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 4 }}>
									{event.description}
								</div>
								<div style={{ fontSize: '0.85em', color: 'var(--gpn-dark-gray)' }}>
									{event.source} → {event.target} • ИИ-уверенность: {Math.round(event.aiConfidence)}%
								</div>
								<div style={{ fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
									{new Date(event.timestamp).toLocaleString('ru-RU')}
								</div>
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: getSeverityColor(event.severity),
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textTransform: 'uppercase'
							}}>
								{event.severity}
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: event.status === 'active' ? 'var(--chart-red)' : 'var(--chart-green)',
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600
							}}>
								{event.status === 'active' ? 'Активно' : 'Решено'}
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}