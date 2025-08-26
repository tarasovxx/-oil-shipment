import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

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
	'gasoline': { ru: 'Бензин', en: 'Gasoline' },
	'oil': { ru: 'Нефть', en: 'Oil' },
	'kerosene': { ru: 'Керосин', en: 'Kerosene' }
}

export default function ProcessPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [groups, setGroups] = useState<Record<string, any[]>>({})
	const [isCompact, setIsCompact] = useState(false)
	const { i18n } = useTranslation()
	const currentLang = i18n.language as 'ru' | 'en'

	useEffect(() => {
		let socket: WebSocket | null = null
		let reconnectAttempts = 0
		const maxReconnectAttempts = 5
		
		const connect = () => {
			try {
				const url = api.replace('http', 'ws') + '/api/v1/ws/process'
				console.log('Connecting to WebSocket:', url)
				socket = new WebSocket(url)
				
				socket.onopen = () => {
					console.log('WebSocket connected')
					reconnectAttempts = 0 // Reset on successful connection
				}
				
				socket.onmessage = (ev) => {
					try {
						const data = JSON.parse(ev.data)
						setGroups(data.stages || {})
					} catch (error) {
						console.error('Failed to parse WebSocket message:', error)
					}
				}
				
				socket.onerror = (error) => {
					console.error('WebSocket error:', error)
				}
				
				socket.onclose = (ev) => {
					console.log('WebSocket closed:', ev.code, ev.reason)
					socket = null
					
					// Exponential backoff for reconnection
					if (reconnectAttempts < maxReconnectAttempts) {
						const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
						console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts + 1}/${maxReconnectAttempts})`)
						setTimeout(connect, delay)
						reconnectAttempts++
					} else {
						console.error('Max reconnection attempts reached')
					}
				}
			} catch (error) {
				console.error('Failed to create WebSocket connection:', error)
			}
		}
		
		connect()
		return () => { 
			if (socket) {
				socket.close(1000, 'Component unmounting')
			}
		}
	}, [api])

	// Автоматически переключаемся в компактный режим если слишком много машин
	const totalVehicles = Object.values(groups).reduce((sum, arr) => sum + arr.length, 0)
	useEffect(() => {
		setIsCompact(totalVehicles > 30)
	}, [totalVehicles])

	const gridColumns = isCompact ? 'repeat(3, 1fr)' : 'repeat(6, 1fr)'
	const maxItemsPerStage = isCompact ? 3 : 10

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
				<h2 className="page-title">Процесс отгрузки нефтепродуктов</h2>
				<div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
					<span style={{ fontSize: '0.9em', color: 'var(--gpn-dark-gray)' }}>
						Всего ТС: {totalVehicles}
					</span>
					<label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9em' }}>
						<input 
							type="checkbox" 
							checked={isCompact} 
							onChange={(e) => setIsCompact(e.target.checked)}
						/>
						Компактный режим
					</label>
				</div>
			</div>
			
			<div style={{ 
				display: 'grid', 
				gridTemplateColumns: gridColumns,
				gap: 16,
				height: isCompact ? 'auto' : 'calc(100vh - 200px)'
			}}>
				{STAGES.map((s) => {
					const stageItems = groups[s] || []
					const visibleItems = stageItems.slice(0, maxItemsPerStage)
					const hiddenCount = Math.max(0, stageItems.length - maxItemsPerStage)

					return (
						<div key={s} className="process-stage" style={{ 
							display: 'flex', 
							flexDirection: 'column',
							height: isCompact ? 'auto' : '100%'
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
								overflowY: isCompact ? 'visible' : 'auto',
								maxHeight: isCompact ? 'none' : 'calc(100% - 60px)'
							}}>
								{visibleItems.map((it) => (
									<div key={it.id} className="process-item" style={{
										background: '#fff',
										border: '1px solid rgba(0, 61, 107, 0.2)',
										borderRadius: 8,
										padding: isCompact ? 8 : 12,
										boxShadow: '0 1px 4px rgba(0, 61, 107, 0.05)',
										transition: 'all 0.2s ease'
									}}>
										<div style={{ 
											fontWeight: 600, 
											color: 'var(--gpn-blue)',
											fontSize: isCompact ? '0.85em' : '0.95em',
											marginBottom: 4
										}}>
											{it.vehicle_plate}
										</div>
										<div style={{ 
											fontSize: isCompact ? '0.75em' : '0.85em', 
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
		</div>
	)
}
