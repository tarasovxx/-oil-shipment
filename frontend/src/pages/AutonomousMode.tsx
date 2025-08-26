import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

interface AutonomousStatus {
	system_state: {
		mode: string
		security_level: string
		network_status: string
		active_shipments: number
		pending_orders: number
	}
	autonomous_duration?: string
	order_statistics: Record<string, number>
	storage_levels: Record<string, number>
	critical_alerts: Array<{
		id: string
		type: string
		severity: string
		message: string
		timestamp: string
	}>
}

export default function AutonomousModePage() {
	const { t } = useTranslation()
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [status, setStatus] = useState<AutonomousStatus | null>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [emergencyMode, setEmergencyMode] = useState(false)

	useEffect(() => {
		fetchAutonomousStatus()
		const interval = setInterval(fetchAutonomousStatus, 10000) // Обновление каждые 10 секунд
		return () => clearInterval(interval)
	}, [])

	const fetchAutonomousStatus = async () => {
		try {
			const response = await fetch(`${api}/api/v1/autonomous/status`)
			const data = await response.json()
			setStatus(data)
			setIsLoading(false)
		} catch (error) {
			console.error('Failed to fetch autonomous status:', error)
			setIsLoading(false)
		}
	}

	const activateAutonomousMode = async () => {
		try {
			const response = await fetch(`${api}/api/v1/autonomous/activate`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reason: 'manual_activation' })
			})
			const result = await response.json()
			if (result.status === 'autonomous_mode_activated') {
				await fetchAutonomousStatus()
				alert('Автономный режим активирован!')
			}
		} catch (error) {
			console.error('Failed to activate autonomous mode:', error)
			alert('Ошибка активации автономного режима')
		}
	}

	const emergencyStop = async () => {
		if (!confirm('ВНИМАНИЕ! Это приведет к немедленной остановке всех операций. Продолжить?')) {
			return
		}
		
		try {
			const response = await fetch(`${api}/api/v1/autonomous/emergency-stop`, {
				method: 'POST'
			})
			const result = await response.json()
			if (result.status === 'emergency_stop_activated') {
				setEmergencyMode(true)
				await fetchAutonomousStatus()
				alert('АВАРИЙНАЯ ОСТАНОВКА АКТИВИРОВАНА')
			}
		} catch (error) {
			console.error('Emergency stop failed:', error)
			alert('Ошибка аварийной остановки')
		}
	}

	const initiateRecovery = async () => {
		try {
			const response = await fetch(`${api}/api/v1/autonomous/recovery`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ network_available: true })
			})
			const result = await response.json()
			await fetchAutonomousStatus()
			alert('Режим восстановления запущен')
		} catch (error) {
			console.error('Recovery failed:', error)
			alert('Ошибка запуска восстановления')
		}
	}

	if (isLoading) {
		return (
			<div className="page">
				<div className="loading-spinner">
					<div className="spinner"></div>
					<p>Загрузка статуса автономной системы...</p>
				</div>
			</div>
		)
	}

	const getModeStatusClass = (mode: string) => {
		switch (mode) {
			case 'autonomous': return 'status-warning'
			case 'emergency': return 'status-critical'
			case 'recovery': return 'status-info'
			default: return 'status-normal'
		}
	}

	const getSecurityLevelClass = (level: string) => {
		switch (level) {
			case 'critical': return 'security-critical'
			case 'high': return 'security-high'
			case 'medium': return 'security-medium'
			default: return 'security-low'
		}
	}

	return (
		<div className="page autonomous-page">
			<div className="page-header">
				<h2>🚀 Автономный режим работы</h2>
				<div className="header-actions">
					{status?.system_state.mode === 'normal' && (
						<button className="btn btn-warning" onClick={activateAutonomousMode}>
							Активировать автономный режим
						</button>
					)}
					{status?.system_state.mode === 'autonomous' && (
						<button className="btn btn-info" onClick={initiateRecovery}>
							Запустить восстановление
						</button>
					)}
					<button className="btn btn-danger" onClick={emergencyStop}>
						🚨 АВАРИЙНАЯ ОСТАНОВКА
					</button>
				</div>
			</div>

			{/* Основной статус системы */}
			<div className="status-grid">
				<div className={`status-card main-status ${getModeStatusClass(status?.system_state.mode || 'normal')}`}>
					<div className="status-icon">
						{status?.system_state.mode === 'autonomous' ? '🛡️' : 
						 status?.system_state.mode === 'emergency' ? '🚨' :
						 status?.system_state.mode === 'recovery' ? '🔄' : '✅'}
					</div>
					<div className="status-content">
						<h3>Режим работы</h3>
						<div className="status-value">
							{status?.system_state.mode === 'autonomous' ? 'АВТОНОМНЫЙ' :
							 status?.system_state.mode === 'emergency' ? 'АВАРИЙНЫЙ' :
							 status?.system_state.mode === 'recovery' ? 'ВОССТАНОВЛЕНИЕ' : 'НОРМАЛЬНЫЙ'}
						</div>
						{status?.autonomous_duration && (
							<div className="status-detail">Время работы: {status.autonomous_duration}</div>
						)}
					</div>
				</div>

				<div className={`status-card ${getSecurityLevelClass(status?.system_state.security_level || 'medium')}`}>
					<div className="status-icon">🔒</div>
					<div className="status-content">
						<h3>Уровень безопасности</h3>
						<div className="status-value">
							{status?.system_state.security_level?.toUpperCase() || 'НЕИЗВЕСТНО'}
						</div>
					</div>
				</div>

				<div className={`status-card ${status?.system_state.network_status === 'isolated' ? 'status-warning' : 'status-normal'}`}>
					<div className="status-icon">
						{status?.system_state.network_status === 'isolated' ? '📡❌' : '📡✅'}
					</div>
					<div className="status-content">
						<h3>Сетевое подключение</h3>
						<div className="status-value">
							{status?.system_state.network_status === 'isolated' ? 'ИЗОЛИРОВАНА' : 'ПОДКЛЮЧЕНА'}
						</div>
					</div>
				</div>
			</div>

			{/* Операционная статистика */}
			<div className="metrics-section">
				<h3>Операционная статистика</h3>
				<div className="metrics-grid">
					<div className="metric-card active-operations">
						<div className="metric-value">{status?.system_state.active_shipments || 0}</div>
						<div className="metric-label">Активные отгрузки</div>
					</div>
					<div className="metric-card pending-orders">
						<div className="metric-value">{status?.system_state.pending_orders || 0}</div>
						<div className="metric-label">Заказы в очереди</div>
					</div>
					<div className="metric-card order-stats">
						<div className="metric-value">
							{Object.entries(status?.order_statistics || {}).map(([status, count]) => (
								<span key={status} className={`status-badge status-${status}`}>
									{status}: {count}
								</span>
							))}
						</div>
						<div className="metric-label">Статус заказов</div>
					</div>
				</div>
			</div>

			{/* Уровни хранилищ */}
			{status?.storage_levels && (
				<div className="storage-section">
					<h3>Уровни хранилищ</h3>
					<div className="storage-grid">
						{Object.entries(status.storage_levels).map(([product, level]) => (
							<div key={product} className="storage-tank">
								<div className="tank-header">{product.replace(/_/g, ' ').toUpperCase()}</div>
								<div className="tank-visual">
									<div 
										className="tank-fill" 
										style={{ height: `${level}%` }}
										data-level={`${level.toFixed(1)}%`}
									></div>
								</div>
								<div className="tank-level">{level.toFixed(1)}%</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Критические алерты */}
			{status?.critical_alerts && status.critical_alerts.length > 0 && (
				<div className="alerts-section">
					<h3>🚨 Критические алерты</h3>
					<div className="alerts-list">
						{status.critical_alerts.map((alert) => (
							<div key={alert.id} className={`alert alert-${alert.severity}`}>
								<div className="alert-header">
									<span className="alert-type">{alert.type.toUpperCase()}</span>
									<span className="alert-time">
										{new Date(alert.timestamp).toLocaleTimeString()}
									</span>
								</div>
								<div className="alert-message">{alert.message}</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Панель экстренных процедур */}
			<div className="emergency-procedures">
				<h3>⚡ Экстренные процедуры</h3>
				<div className="procedures-grid">
					<div className="procedure-card fire">
						<div className="procedure-icon">🔥</div>
						<div className="procedure-title">Пожарная тревога</div>
						<div className="procedure-action">+7(999)911-11-11</div>
					</div>
					<div className="procedure-card spill">
						<div className="procedure-icon">🌊</div>
						<div className="procedure-title">Разлив нефтепродуктов</div>
						<div className="procedure-action">+7(999)ECO-11-11</div>
					</div>
					<div className="procedure-card cyber">
						<div className="procedure-icon">🛡️</div>
						<div className="procedure-title">Кибератака</div>
						<div className="procedure-action">+7(999)SEC-24-7</div>
					</div>
					<div className="procedure-card power">
						<div className="procedure-icon">⚡</div>
						<div className="procedure-title">Отключение питания</div>
						<div className="procedure-action">+7(999)POWER-SRV</div>
					</div>
				</div>
			</div>

			{emergencyMode && (
				<div className="emergency-overlay">
					<div className="emergency-message">
						<h2>🚨 АВАРИЙНЫЙ РЕЖИМ АКТИВИРОВАН</h2>
						<p>Все операции остановлены. Обратитесь к руководству.</p>
					</div>
				</div>
			)}
		</div>
	)
}
