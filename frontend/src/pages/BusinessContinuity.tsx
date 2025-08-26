import { useEffect, useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell, RadialBarChart, RadialBar } from 'recharts'

type BCPPhase = 'isolation' | 'assessment' | 'recovery' | 'restoration' | 'normal'

type RecoveryStep = {
	id: string
	name: string
	phase: BCPPhase
	status: 'completed' | 'in_progress' | 'pending' | 'blocked'
	priority: 'low' | 'medium' | 'high' | 'critical'
	estimated_time: number // в минутах
	actual_time?: number
	dependencies: string[]
	responsible: string
	description: string
}

type SystemStatus = {
	system: string
	status: 'operational' | 'degraded' | 'offline' | 'isolated'
	criticality: 'low' | 'medium' | 'high' | 'critical'
	recovery_time: number
	backup_available: boolean
	last_backup: string
}

type CostImpact = {
	category: string
	hourly_cost: number
	total_estimated: number
	mitigation_savings: number
}

export default function BusinessContinuityPage() {
	const [currentPhase, setCurrentPhase] = useState<BCPPhase>('isolation')
	const [recoverySteps, setRecoverySteps] = useState<RecoveryStep[]>([])
	const [systemStatuses, setSystemStatuses] = useState<SystemStatus[]>([])
	const [costAnalysis, setCostAnalysis] = useState<CostImpact[]>([])
	const [selectedPhase, setSelectedPhase] = useState<BCPPhase | 'all'>('all')

	useEffect(() => {
		// Генерация данных плана восстановления
		const generateRecoverySteps = (): RecoveryStep[] => {
			return [
				// Фаза изоляции
				{
					id: 'isolation-001',
					name: 'Активация режима изоляции',
					phase: 'isolation',
					status: 'completed',
					priority: 'critical',
					estimated_time: 15,
					actual_time: 12,
					dependencies: [],
					responsible: 'Команда ИБ',
					description: 'Немедленная изоляция от корпоративной сети'
				},
				{
					id: 'isolation-002',
					name: 'Инвентаризация активных систем',
					phase: 'isolation',
					status: 'completed',
					priority: 'high',
					estimated_time: 30,
					actual_time: 25,
					dependencies: ['isolation-001'],
					responsible: 'Системные администраторы',
					description: 'Проверка статуса всех критичных систем'
				},
				{
					id: 'isolation-003',
					name: 'Активация локальных ресурсов',
					phase: 'isolation',
					status: 'completed',
					priority: 'critical',
					estimated_time: 45,
					actual_time: 50,
					dependencies: ['isolation-002'],
					responsible: 'Команда инфраструктуры',
					description: 'Запуск автономных систем терминала'
				},

				// Фаза оценки
				{
					id: 'assessment-001',
					name: 'Анализ ущерба и рисков',
					phase: 'assessment',
					status: 'completed',
					priority: 'high',
					estimated_time: 60,
					actual_time: 55,
					dependencies: ['isolation-003'],
					responsible: 'Аналитики рисков',
					description: 'Оценка воздействия на бизнес-процессы'
				},
				{
					id: 'assessment-002',
					name: 'Проверка систем безопасности',
					phase: 'assessment',
					status: 'in_progress',
					priority: 'critical',
					estimated_time: 120,
					dependencies: ['assessment-001'],
					responsible: 'Команда ИБ',
					description: 'Углубленный анализ систем на предмет компрометации'
				},

				// Фаза восстановления
				{
					id: 'recovery-001',
					name: 'Восстановление базовых сервисов',
					phase: 'recovery',
					status: 'pending',
					priority: 'critical',
					estimated_time: 180,
					dependencies: ['assessment-002'],
					responsible: 'Команда инфраструктуры',
					description: 'Запуск критичных систем отгрузки'
				},
				{
					id: 'recovery-002',
					name: 'Валидация данных',
					phase: 'recovery',
					status: 'pending',
					priority: 'high',
					estimated_time: 90,
					dependencies: ['recovery-001'],
					responsible: 'DBA команда',
					description: 'Проверка целостности данных'
				},
				{
					id: 'recovery-003',
					name: 'Тестирование бизнес-процессов',
					phase: 'recovery',
					status: 'pending',
					priority: 'medium',
					estimated_time: 120,
					dependencies: ['recovery-002'],
					responsible: 'Команда QA',
					description: 'Проверка функциональности процесса отгрузки'
				},

				// Фаза полного восстановления
				{
					id: 'restoration-001',
					name: 'Подготовка к интеграции',
					phase: 'restoration',
					status: 'pending',
					priority: 'medium',
					estimated_time: 240,
					dependencies: ['recovery-003'],
					responsible: 'Архитекторы',
					description: 'Подготовка к переподключению к корпоративной сети'
				},
				{
					id: 'restoration-002',
					name: 'Синхронизация данных',
					phase: 'restoration',
					status: 'pending',
					priority: 'high',
					estimated_time: 300,
					dependencies: ['restoration-001'],
					responsible: 'DBA команда',
					description: 'Синхронизация с центральными системами'
				}
			]
		}

		const generateSystemStatuses = (): SystemStatus[] => {
			return [
				{
					system: 'Система отгрузки',
					status: 'operational',
					criticality: 'critical',
					recovery_time: 15,
					backup_available: true,
					last_backup: '2024-01-15T14:30:00Z'
				},
				{
					system: 'База данных продуктов',
					status: 'operational',
					criticality: 'critical',
					recovery_time: 30,
					backup_available: true,
					last_backup: '2024-01-15T14:00:00Z'
				},
				{
					system: 'Система мониторинга',
					status: 'operational',
					criticality: 'high',
					recovery_time: 10,
					backup_available: true,
					last_backup: '2024-01-15T14:45:00Z'
				},
				{
					system: 'Веб-интерфейс',
					status: 'operational',
					criticality: 'medium',
					recovery_time: 5,
					backup_available: true,
					last_backup: '2024-01-15T14:15:00Z'
				},
				{
					system: 'Система безопасности',
					status: 'operational',
					criticality: 'critical',
					recovery_time: 20,
					backup_available: true,
					last_backup: '2024-01-15T14:30:00Z'
				},
				{
					system: 'Корпоративная сеть',
					status: 'offline',
					criticality: 'high',
					recovery_time: 480,
					backup_available: false,
					last_backup: ''
				},
				{
					system: 'Центральная ERP',
					status: 'offline',
					criticality: 'medium',
					recovery_time: 360,
					backup_available: false,
					last_backup: ''
				},
				{
					system: 'Email сервер',
					status: 'offline',
					criticality: 'low',
					recovery_time: 60,
					backup_available: true,
					last_backup: '2024-01-15T12:00:00Z'
				}
			]
		}

		const generateCostAnalysis = (): CostImpact[] => {
			return [
				{
					category: 'Потери от простоя отгрузки',
					hourly_cost: 150000,
					total_estimated: 3600000, // 24 часа
					mitigation_savings: 2700000 // экономия благодаря автономным системам
				},
				{
					category: 'Операционные расходы на восстановление',
					hourly_cost: 25000,
					total_estimated: 600000, // 24 часа
					mitigation_savings: 0
				},
				{
					category: 'Штрафы и пени',
					hourly_cost: 50000,
					total_estimated: 1200000,
					mitigation_savings: 800000
				},
				{
					category: 'Репутационные потери',
					hourly_cost: 30000,
					total_estimated: 720000,
					mitigation_savings: 500000
				},
				{
					category: 'Дополнительные ресурсы ИБ',
					hourly_cost: 15000,
					total_estimated: 360000,
					mitigation_savings: 0
				}
			]
		}

		setRecoverySteps(generateRecoverySteps())
		setSystemStatuses(generateSystemStatuses())
		setCostAnalysis(generateCostAnalysis())
	}, [])

	const getPhaseColor = (phase: BCPPhase): string => {
		const colors = {
			isolation: 'var(--chart-red)',
			assessment: 'var(--gpn-orange)',
			recovery: 'var(--chart-blue)',
			restoration: 'var(--chart-green)',
			normal: 'var(--gpn-blue)'
		}
		return colors[phase]
	}

	const getStatusColor = (status: string): string => {
		const colors = {
			completed: 'var(--chart-green)',
			in_progress: 'var(--chart-blue)',
			pending: 'var(--gpn-orange)',
			blocked: 'var(--chart-red)',
			operational: 'var(--chart-green)',
			degraded: 'var(--gpn-orange)',
			offline: 'var(--chart-red)',
			isolated: 'var(--gpn-orange)'
		}
		return colors[status] || 'var(--gpn-dark-gray)'
	}

	const getPhaseName = (phase: BCPPhase): string => {
		const names = {
			isolation: 'Изоляция',
			assessment: 'Оценка',
			recovery: 'Восстановление',
			restoration: 'Полное восстановление',
			normal: 'Нормальная работа'
		}
		return names[phase]
	}

	const filteredSteps = selectedPhase === 'all' ? recoverySteps : recoverySteps.filter(step => step.phase === selectedPhase)

	// Статистика по фазам
	const phaseProgress = useMemo(() => {
		const phases: BCPPhase[] = ['isolation', 'assessment', 'recovery', 'restoration', 'normal']
		return phases.map(phase => {
			const phaseSteps = recoverySteps.filter(step => step.phase === phase)
			const completedSteps = phaseSteps.filter(step => step.status === 'completed')
			const progress = phaseSteps.length > 0 ? (completedSteps.length / phaseSteps.length) * 100 : 0
			
			return {
				name: getPhaseName(phase),
				progress,
				total: phaseSteps.length,
				completed: completedSteps.length,
				fill: getPhaseColor(phase)
			}
		})
	}, [recoverySteps])

	// RTO (Recovery Time Objective) анализ
	const rtoData = systemStatuses.map(system => ({
		name: system.system,
		rto: system.recovery_time,
		criticality: system.criticality,
		fill: getStatusColor(system.status)
	}))

	// Общие затраты
	const totalCosts = costAnalysis.reduce((sum, item) => sum + item.total_estimated, 0)
	const totalSavings = costAnalysis.reduce((sum, item) => sum + item.mitigation_savings, 0)
	const netImpact = totalCosts - totalSavings

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
				<h2 className="page-title">План обеспечения непрерывности бизнеса</h2>
				<div style={{ display: 'flex', gap: 12 }}>
					<div style={{
						padding: '8px 16px',
						background: getPhaseColor(currentPhase),
						color: 'white',
						borderRadius: '6px',
						fontWeight: 600,
						fontSize: '0.9em'
					}}>
						Текущая фаза: {getPhaseName(currentPhase)}
					</div>
					<select 
						value={selectedPhase} 
						onChange={(e) => setSelectedPhase(e.target.value as BCPPhase | 'all')}
						style={{ minWidth: '150px' }}
					>
						<option value="all">Все фазы</option>
						<option value="isolation">Изоляция</option>
						<option value="assessment">Оценка</option>
						<option value="recovery">Восстановление</option>
						<option value="restoration">Полное восстановление</option>
					</select>
				</div>
			</div>

			{/* Ключевые метрики */}
			<div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
				<div className="metric-card" style={{ background: 'var(--chart-green)' }}>
					<div className="metric-value">{recoverySteps.filter(s => s.status === 'completed').length}</div>
					<div className="metric-label">Завершено шагов</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-blue)' }}>
					<div className="metric-value">{recoverySteps.filter(s => s.status === 'in_progress').length}</div>
					<div className="metric-label">В процессе</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--gpn-orange)' }}>
					<div className="metric-value">{systemStatuses.filter(s => s.status === 'operational').length}</div>
					<div className="metric-label">Систем работает</div>
				</div>
				<div className="metric-card" style={{ background: 'var(--chart-red)' }}>
					<div className="metric-value">{Math.round(netImpact / 1000000 * 10) / 10}М₽</div>
					<div className="metric-label">Чистые потери</div>
				</div>
			</div>

			{/* Прогресс по фазам и RTO анализ */}
			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
				{/* Прогресс по фазам */}
				<div className="chart-container">
					<h3 className="chart-title">Прогресс выполнения плана БКП</h3>
					<div style={{ width: '100%', height: 300 }}>
						<ResponsiveContainer>
							<BarChart data={phaseProgress} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis dataKey="name" tick={{ fontSize: 10 }} />
								<YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} />
								<Tooltip formatter={(v) => [`${Math.round(Number(v))}%`, 'Прогресс']} />
								<Bar dataKey="progress" fill="var(--chart-blue)" />
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>

				{/* RTO анализ */}
				<div className="chart-container">
					<h3 className="chart-title">RTO систем (минуты)</h3>
					<div style={{ width: '100%', height: 300 }}>
						<ResponsiveContainer>
							<BarChart data={rtoData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 61, 107, 0.1)" />
								<XAxis dataKey="name" tick={{ fontSize: 10 }} />
								<YAxis tick={{ fontSize: 12 }} />
								<Tooltip />
								<Bar dataKey="rto" fill="var(--chart-red)" />
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>
			</div>

			{/* Экономический анализ */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Экономический анализ инцидента</h3>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
					{costAnalysis.map(item => (
						<div key={item.category} style={{
							padding: 16,
							background: 'var(--gpn-light)',
							border: '1px solid var(--gpn-blue)',
							borderRadius: 8
						}}>
							<h4 style={{ color: 'var(--gpn-blue)', margin: '0 0 12px', fontSize: '0.9em' }}>
								{item.category}
							</h4>
							<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.85em' }}>
								<div>В час: <strong>{(item.hourly_cost / 1000).toFixed(0)}к₽</strong></div>
								<div>Всего: <strong>{(item.total_estimated / 1000000).toFixed(1)}М₽</strong></div>
								<div style={{ gridColumn: '1 / -1' }}>
									Экономия: <strong style={{ color: 'var(--chart-green)' }}>
										{(item.mitigation_savings / 1000000).toFixed(1)}М₽
									</strong>
								</div>
							</div>
						</div>
					))}
				</div>
				
				<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, textAlign: 'center' }}>
					<div style={{ padding: 16, background: 'var(--chart-red)', color: 'white', borderRadius: 8 }}>
						<div style={{ fontSize: '1.5em', fontWeight: 700 }}>
							{(totalCosts / 1000000).toFixed(1)}М₽
						</div>
						<div>Общие потери</div>
					</div>
					<div style={{ padding: 16, background: 'var(--chart-green)', color: 'white', borderRadius: 8 }}>
						<div style={{ fontSize: '1.5em', fontWeight: 700 }}>
							{(totalSavings / 1000000).toFixed(1)}М₽
						</div>
						<div>Предотвращено</div>
					</div>
					<div style={{ padding: 16, background: 'var(--gpn-orange)', color: 'white', borderRadius: 8 }}>
						<div style={{ fontSize: '1.5em', fontWeight: 700 }}>
							{(netImpact / 1000000).toFixed(1)}М₽
						</div>
						<div>Чистые потери</div>
					</div>
				</div>
			</div>

			{/* Статус систем */}
			<div className="chart-container" style={{ marginBottom: 20 }}>
				<h3 className="chart-title">Статус критичных систем</h3>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
					{systemStatuses.map(system => (
						<div key={system.system} style={{
							padding: 12,
							background: 'white',
							border: `2px solid ${getStatusColor(system.status)}`,
							borderRadius: 8,
							display: 'flex',
							justifyContent: 'space-between',
							alignItems: 'center'
						}}>
							<div>
								<div style={{ fontWeight: 600, color: 'var(--gpn-blue)' }}>
									{system.system}
								</div>
								<div style={{ fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
									Критичность: {system.criticality} • RTO: {system.recovery_time}мин
								</div>
								{system.backup_available && (
									<div style={{ fontSize: '0.75em', color: 'var(--chart-green)' }}>
										✅ Бэкап: {new Date(system.last_backup).toLocaleString('ru-RU')}
									</div>
								)}
							</div>
							<div style={{
								padding: '6px 12px',
								background: getStatusColor(system.status),
								color: 'white',
								borderRadius: '6px',
								fontSize: '0.8em',
								fontWeight: 600
							}}>
								{system.status === 'operational' ? 'Работает' :
								 system.status === 'degraded' ? 'Снижено' :
								 system.status === 'offline' ? 'Отключен' : 'Изолирован'}
							</div>
						</div>
					))}
				</div>
			</div>

			{/* План восстановления */}
			<div className="chart-container">
				<h3 className="chart-title">
					План восстановления 
					<span style={{ fontSize: '0.8em', fontWeight: 'normal', marginLeft: 8 }}>
						({filteredSteps.length} шагов)
					</span>
				</h3>
				
				<div style={{ 
					maxHeight: '500px', 
					overflowY: 'auto',
					display: 'flex',
					flexDirection: 'column',
					gap: 8
				}}>
					{filteredSteps.map((step) => (
						<div key={step.id} style={{
							padding: 12,
							background: 'white',
							border: `2px solid ${getStatusColor(step.status)}`,
							borderRadius: 8,
							display: 'grid',
							gridTemplateColumns: '1fr auto auto auto',
							gap: 12,
							alignItems: 'center'
						}}>
							<div>
								<div style={{ fontWeight: 600, color: 'var(--gpn-blue)', marginBottom: 4 }}>
									{step.name}
								</div>
								<div style={{ fontSize: '0.85em', color: 'var(--gpn-dark-gray)', marginBottom: 4 }}>
									{step.description}
								</div>
								<div style={{ fontSize: '0.8em', color: 'var(--gpn-dark-gray)' }}>
									Ответственный: {step.responsible} • 
									Время: {step.estimated_time}мин
									{step.actual_time && ` (факт: ${step.actual_time}мин)`}
								</div>
								{step.dependencies.length > 0 && (
									<div style={{ fontSize: '0.75em', color: 'var(--gpn-orange)' }}>
										Зависимости: {step.dependencies.join(', ')}
									</div>
								)}
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: getPhaseColor(step.phase),
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{getPhaseName(step.phase)}
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: step.priority === 'critical' ? 'var(--chart-red)' :
										   step.priority === 'high' ? 'var(--gpn-orange)' :
										   step.priority === 'medium' ? 'var(--chart-blue)' : 'var(--chart-green)',
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{step.priority.toUpperCase()}
							</div>
							
							<div style={{
								padding: '4px 8px',
								background: getStatusColor(step.status),
								color: 'white',
								borderRadius: '4px',
								fontSize: '0.8em',
								fontWeight: 600,
								textAlign: 'center'
							}}>
								{step.status === 'completed' ? 'Готово' :
								 step.status === 'in_progress' ? 'В работе' :
								 step.status === 'pending' ? 'Ожидает' : 'Заблокирован'}
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
