import { useEffect, useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, ScatterChart, Scatter, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar } from 'recharts'

type AnomalyType = 'network' | 'process' | 'user' | 'system' | 'security' | 'business'

type Anomaly = {
	id: string
	timestamp: number
	type: AnomalyType
	severity: number // 0-100
	confidence: number // 0-100
	description: string
	affected_system: string
	ml_model: string
	features: Record<string, number>
	is_confirmed: boolean
	false_positive: boolean
}

type ModelMetrics = {
	name: string
	accuracy: number
	precision: number
	recall: number
	f1_score: number
	last_trained: string
	samples_processed: number
}

export default function AIPage() {
	const [anomalies, setAnomalies] = useState<Anomaly[]>([])
	const [models, setModels] = useState<ModelMetrics[]>([])
	const [realTimeData, setRealTimeData] = useState<any[]>([])
	const [selectedModel, setSelectedModel] = useState<string>('all')

	useEffect(() => {
		// Симуляция данных ИИ
		const generateAnomalies = (): Anomaly[] => {
			const types: AnomalyType[] = ['network', 'process', 'user', 'system', 'security', 'business']
			const systems = ['WEB-01', 'DB-01', 'APP-01', 'Monitoring-01', 'Security-01', 'LoadBalancer']
			const mlModels = ['IsolationForest', 'LSTM-Autoencoder', 'OneClassSVM', 'DeepAnomalyDetection', 'EnsembleModel']
			
			return Array.from({ length: 50 }, (_, i) => {
				const type = types[Math.floor(Math.random() * types.length)]
				const severity = Math.random() * 100
				const confidence = Math.random() * 40 + 60 // 60-100%
				
				return {
					id: `anomaly-${i + 1}`,
					timestamp: Date.now() - Math.random() * 86400000,
					type,
					severity,
					confidence,
					description: generateAnomalyDescription(type, severity),
					affected_system: systems[Math.floor(Math.random() * systems.length)],
					ml_model: mlModels[Math.floor(Math.random() * mlModels.length)],
					features: generateFeatures(type),
					is_confirmed: Math.random() > 0.7,
					false_positive: Math.random() > 0.9
				}
			}).sort((a, b) => b.timestamp - a.timestamp)
		}

		const mockModels: ModelMetrics[] = [
			{
				name: 'IsolationForest',
				accuracy: 0.94,
				precision: 0.89,
				recall: 0.91,
				f1_score: 0.90,
				last_trained: '2024-01-15T10:30:00Z',
				samples_processed: 1250000
			},
			{
				name: 'LSTM-Autoencoder',
				accuracy: 0.97,
				precision: 0.93,
				recall: 0.95,
				f1_score: 0.94,
				last_trained: '2024-01-14T08:15:00Z',
				samples_processed: 980000
			},
			{
				name: 'OneClassSVM',
				accuracy: 0.91,
				precision: 0.87,
				recall: 0.88,
				f1_score: 0.875,
				last_trained: '2024-01-16T14:20:00Z',
				samples_processed: 750000
			},
			{
				name: 'EnsembleModel',
				accuracy: 0.98,
				precision: 0.96,
				recall: 0.97,
				f1_score: 0.965,
				last_trained: '2024-01-16T16:45:00Z',
				samples_processed: 2100000
			}
		]

		// Генерация данных в реальном времени
		const generateRealTimeData = () => {
			return Array.from({ length: 60 }, (_, i) => ({
				time: new Date(Date.now() - (59 - i) * 1000).toLocaleTimeString(),
				anomalies_detected: Math.floor(Math.random() * 5),
				confidence_avg: Math.random() * 30 + 70,
				false_positives: Math.floor(Math.random() * 2),
				processing_time: Math.random() * 50 + 10
			}))
		}

		setAnomalies(generateAnomalies())
		setModels(mockModels)
		setRealTimeData(generateRealTimeData())

		// Обновление данных в реальном времени
		const interval = setInterval(() => {
			setRealTimeData(prev => {
				const newPoint = {
					time: new Date().toLocaleTimeString(),
					anomalies_detected: Math.floor(Math.random() * 5),
					confidence_avg: Math.random() * 30 + 70,
					false_positives: Math.floor(Math.random() * 2),
					processing_time: Math.random() * 50 + 10
				}
				return [...prev.slice(1), newPoint]
			})
		}, 2000)

		return () => clearInterval(interval)
	}, [])

	const generateAnomalyDescription = (type: AnomalyType, severity: number): string => {
		const descriptions = {
			network: [
				'Аномальный сетевой трафик',
				'Подозрительные соединения',
				'Необычные паттерны передачи данных',
				'Отклонение в пропускной способности'
			],
			process: [
				'Аномальное поведение процесса',
				'Неожиданное потребление ресурсов',
				'Подозрительная активность приложения',
				'Отклонение в производительности'
			],
			user: [
				'Аномальная активность пользователя',
				'Подозрительный паттерн доступа',
				'Необычное время активности',
				'Отклонение в поведении'
			],
			system: [
				'Системная аномалия',
				'Нестандартное поведение ОС',
				'Подозрительные системные вызовы',
				'Отклонение в метриках системы'
			],
			security: [
				'Нарушение политики безопасности',
				'Подозрительная активность безопасности',
				'Потенциальная угроза',
				'Аномальное поведение в безопасности'
			],
			business: [
				'Бизнес-аномалия в процессе отгрузки',
				'Отклонение в операционных показателях',
				'Подозрительная транзакция',
				'Аномалия в бизнес-логике'
			]
		}
		
		const typeDescriptions = descriptions[type]
		const baseDescription = typeDescriptions[Math.floor(Math.random() * typeDescriptions.length)]
		
		if (severity > 80) return `[КРИТИЧЕСКАЯ] ${baseDescription}`
		if (severity > 60) return `[ВЫСОКАЯ] ${baseDescription}`
		if (severity > 40) return `[СРЕДНЯЯ] ${baseDescription}`
		return `[НИЗКАЯ] ${baseDescription}`
	}

	const generateFeatures = (type: AnomalyType): Record<string, number> => {
		const baseFeatures = {
			network: {
				'bytes_in': Math.random() * 1000000,
				'bytes_out': Math.random() * 1000000,
				'connections': Math.random() * 100,
				'latency': Math.random() * 1000
			},
			process: {
				'cpu_usage': Math.random() * 100,
				'memory_usage': Math.random() * 100,
				'disk_io': Math.random() * 1000,
				'threads': Math.random() * 50
			},
			user: {
				'login_attempts': Math.random() * 10,
				'session_duration': Math.random() * 3600,
				'actions_per_hour': Math.random() * 100,
				'unique_ips': Math.random() * 5
			},
			system: {
				'load_average': Math.random() * 10,
				'disk_usage': Math.random() * 100,
				'network_errors': Math.random() * 50,
				'system_calls': Math.random() * 10000
			},
			security: {
				'failed_logins': Math.random() * 20,
				'privilege_escalations': Math.random() * 5,
				'file_modifications': Math.random() * 100,
				'suspicious_processes': Math.random() * 10
			},
			business: {
				'transaction_volume': Math.random() * 1000,
				'processing_time': Math.random() * 300,
				'error_rate': Math.random() * 10,
				'throughput': Math.random() * 500
			}
		}
		return baseFeatures[type] || {}
	}

	const getTypeColor = (type: AnomalyType): string => {
		const colors = {
			network: 'var(--chart-blue)',
			process: 'var(--chart-green)',
			user: 'var(--gpn-orange)',
			system: 'var(--chart-red)',
			security: '#8B0000',
			business: 'var(--gpn-light-blue)'
		}
		return colors[type]
	}

	const getTypeName = (type: AnomalyType): string => {
		const names = {
			network: 'Сеть',
			process: 'Процессы',
			user: 'Пользователи',
			system: 'Система',
			security: 'Безопасность',
			business: 'Бизнес-логика'
		}
		return names[type]
	}

	const getSeverityLevel = (severity: number): string => {
		if (severity > 80) return 'Критическая'
		if (severity > 60) return 'Высокая'
		if (severity > 40) return 'Средняя'
		return 'Низкая'
	}

	const filteredAnomalies = selectedModel === 'all' 
		? anomalies 
		: anomalies.filter(anomaly => anomaly.ml_model === selectedModel)

	// Статистика по типам
	const typeStats = useMemo(() => {
		const stats = anomalies.reduce((acc, anomaly) => {
			acc[anomaly.type] = (acc[anomaly.type] || 0) + 1
			return acc
		}, {} as Record<string, number>)

		return Object.entries(stats).map(([type, count]) => ({
			name: getTypeName(type as AnomalyType),
			value: count,
			fill: getTypeColor(type as AnomalyType)
		}))
	}, [anomalies])

	// Данные для радарной диаграммы моделей
	const radarData = models.map(model => ({
		model: model.name,
		accuracy: model.accuracy * 100,
		precision: model.precision * 100,
		recall: model.recall * 100,
		f1_score: model.f1_score * 100
	}))

	// Scatter plot для корреляции уверенности и серьезности
	const scatterData = anomalies.map(anomaly => ({
		x: anomaly.confidence,
		y: anomaly.severity,
		type: anomaly.type
	}))

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">ИИ-центр детекции аномалий</h2>
				<div style={{ display: 'flex', gap: 12 }}>
					<select 
						value={selectedModel} 
						onChange={(e) => setSelectedModel(e.target.value)}
						style={{ minWidth: '180px' }}
					>
						<option value="all">Все модели</option>
						{models.map(model => (
							<option key={model.name} value={model.name}>{model.name}</option>
						))}
					</select>
				</div>
			</div>

			{/* Метрики ИИ */}
			<div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
				<div className="metric-card" style={{ background: 'var(--chart-blue)' }}>
					<div className="metric-value">{anomalies.length}</div>
					<div className="metric-label">Всего аномалий</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-red)' }}>
					<div className="metric-value">{anomalies.filter(a => a.severity > 80).length}</div>
					<div className="metric-label">Критические</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-green)' }}>
					<div className="metric-value">{Math.round(anomalies.filter(a => a.is_confirmed).length / anomalies.length * 100)}%</div>
					<div className="metric-label">Подтверждено</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--gpn-orange)' }}>
					<div className="metric-value">{Math.round(anomalies.reduce((sum, a) => sum + a.confidence, 0) / anomalies.length)}%</div>
					<div className="metric-label">Ср. уверенность</div>
				</div>
			</div>

			{/* Мониторинг в реальном времени */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Мониторинг ИИ в реальном времени</h3>
				<div style={{ width: '100%', height: 300 }}>
					<ResponsiveContainer>
						<LineChart data={realTimeData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
							<XAxis dataKey="time" tick={{ fontSize: 12 }} />
							<YAxis yAxisId="left" tick={{ fontSize: 12 }} />
							<YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
							<Tooltip />
							<Legend />
							<Line yAxisId="left" type="monotone" dataKey="anomalies_detected" stroke="var(--chart-red)" name="Аномалии" strokeWidth={2} />
							<Line yAxisId="right" type="monotone" dataKey="confidence_avg" stroke="var(--chart-blue)" name="Ср. уверенность %" strokeWidth={2} />
							<Line yAxisId="left" type="monotone" dataKey="false_positives" stroke="var(--gpn-orange)" name="Ложные срабат." strokeWidth={2} />
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>

			{/* Производительность моделей и анализ */}
			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
				{/* Производительность моделей */}
				<div className="chart-container">
					<h3 className="chart-title">Производительность ML моделей</h3>
					<div style={{ width: '100%', height: 300 }}>
						<ResponsiveContainer>
							<BarChart data={models} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis dataKey="name" tick={{ fontSize: 10 }} />
								<YAxis domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 12 }} />
								<Tooltip formatter={(v) => `${Math.round(Number(v) * 100)}%`} />
								<Legend />
								<Bar dataKey="accuracy" fill="var(--chart-blue)" name="Точность" />
								<Bar dataKey="precision" fill="var(--chart-green)" name="Precision" />
								<Bar dataKey="recall" fill="var(--gpn-orange)" name="Recall" />
								<Bar dataKey="f1_score" fill="var(--chart-red)" name="F1-Score" />
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* Корреляция уверенности и серьезности */}
				<div className="chart-container">
					<h3 className="chart-title">Корреляция: Уверенность vs Серьезность</h3>
					<div style={{ width: '100%', height: 300 }}>
						<ResponsiveContainer>
							<ScatterChart margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis dataKey="x" name="Уверенность %" tick={{ fontSize: 12 }} />
								<YAxis dataKey="y" name="Серьезность" tick={{ fontSize: 12 }} />
								<Tooltip 
									formatter={(value, name) => [Math.round(Number(value)), name === 'x' ? 'Уверенность %' : 'Серьезность']}
								/>
								<Scatter data={scatterData} fill="var(--chart-blue)" />
							</ScatterChart>
						</ResponsiveContainer>
					</div>
				</div>
			</div>

			{/* Детальная информация о моделях */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Информация о ML моделях</h3>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
					{models.map(model => (
						<div key={model.name} style={{
							padding: 16,
							background: 'var(--gpn-light)',
							border: '1px solid var(--gpn-blue)',
							borderRadius: 8
						}}>
							<h4 style={{ color: 'var(--gpn-blue)', margin: '0 0 12px' }}>{model.name}</h4>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.9em' }}>
								<div>Точность: <strong>{Math.round(model.accuracy * 100)}%</strong></div>
								<div>Precision: <strong>{Math.round(model.precision * 100)}%</strong></div>
								<div>Recall: <strong>{Math.round(model.recall * 100)}%</strong></div>
								<div>F1-Score: <strong>{Math.round(model.f1_score * 100)}%</strong></div>
							</div>
							<div style={{ marginTop: 8, fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
								<div>Обработано: {model.samples_processed.toLocaleString()} образцов</div>
								<div>Обучена: {new Date(model.last_trained).toLocaleDateString('ru-RU')}</div>
							</div>
						</div>
					))}
				</div>
			</div>

			{/* Список аномалий */}
			<div className="chart-container">
				<h3 className="chart-title">
					Обнаруженные аномалии 
					<span style={{ fontSize: '0.8em', fontWeight: 'normal', marginLeft: 8 }}>
						({filteredAnomalies.length})
					</span>
				</h3>
				
				<div style={{ 
					maxHeight: '500px', 
					overflowY: 'auto',
					display: 'flex',
					flexDirection: 'column',
					gap: 8
				}}>
					{filteredAnomalies.slice(0, 20).map((anomaly) => (
						<div key={anomaly.id} style={{
							padding: 12,
							background: 'white',
							border: `2px solid ${getTypeColor(anomaly.type)}`,
							borderRadius: 8,
							display: 'grid',
							gridTemplateColumns: '1fr auto auto auto',
							gap: 12,
							alignItems: 'center'
						}}>
							<div>
								<div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 4 }}>
									{anomaly.description}
								</div>
								<div style={{ fontSize: '0.85em', color: 'var(--gpn-dark-gray)' }}>
									Система: {anomaly.affected_system} • Модель: {anomaly.ml_model}
								</div>
								<div style={{ fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
									{new Date(anomaly.timestamp).toLocaleString('ru-RU')}
								</div>
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: getTypeColor(anomaly.type),
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{getTypeName(anomaly.type)}
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: anomaly.severity > 80 ? 'var(--chart-red)' : 
										   anomaly.severity > 60 ? 'var(--gpn-orange)' : 'var(--chart-green)',
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{Math.round(anomaly.severity)}%
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: anomaly.confidence > 80 ? 'var(--chart-green)' : 
										   anomaly.confidence > 60 ? 'var(--gpn-orange)' : 'var(--chart-red)',
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{Math.round(anomaly.confidence)}%
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}