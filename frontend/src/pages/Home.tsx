import { useState, useEffect } from 'react'

export default function HomePage() {
	const [stats, setStats] = useState({
		activeConnections: 0,
		systemUptime: '0d 0h 0m',
		dataPoints: 0,
		securityEvents: 0
	})

	useEffect(() => {
		// Симуляция статистики системы
		const updateStats = () => {
			setStats({
				activeConnections: Math.floor(Math.random() * 50) + 150,
				systemUptime: `${Math.floor(Math.random() * 30) + 1}d ${Math.floor(Math.random() * 24)}h ${Math.floor(Math.random() * 60)}m`,
				dataPoints: Math.floor(Math.random() * 10000) + 50000,
				securityEvents: Math.floor(Math.random() * 5) + 2
			})
		}

		updateStats()
		const interval = setInterval(updateStats, 30000) // Обновляем каждые 30 секунд

		return () => clearInterval(interval)
	}, [])

	return (
		<div className="home-page">
			{/* Hero Section */}
			<div className="hero-section">
				<div className="hero-content">
					<div className="hero-text">
						<h1 className="hero-title">
							Автономная система<br />
							<span className="hero-highlight">отгрузки нефтепродуктов</span>
						</h1>
						<p className="hero-description">
							Интеллектуальная автономная система для полной автоматизации процессов 
							отгрузки нефтепродуктов с использованием передовых технологий ИИ и машинного обучения.
						</p>
						<div className="hero-features">
							<div className="feature-item">
								<span className="feature-icon">🛡️</span>
								<span>Безопасность на первом месте</span>
							</div>
							<div className="feature-item">
								<span className="feature-icon">📊</span>
								<span>Аналитика в реальном времени</span>
							</div>
							<div className="feature-item">
								<span className="feature-icon">🚛</span>
								<span>Отслеживание транспорта</span>
							</div>
							<div className="feature-item">
								<span className="feature-icon">🤖</span>
								<span>ИИ-управление</span>
							</div>
						</div>
					</div>
					<div className="hero-visual">
						<div className="hero-card">
							<div className="hero-card-header">
								<div className="status-indicator active"></div>
								<span>Система активна</span>
							</div>
							<div className="hero-stats">
								<div className="stat-item">
									<span className="stat-value">{stats.activeConnections}</span>
									<span className="stat-label">Активных соединений</span>
								</div>
								<div className="stat-item">
									<span className="stat-value">{stats.systemUptime}</span>
									<span className="stat-label">Время работы</span>
								</div>
								<div className="stat-item">
									<span className="stat-value">{(stats.dataPoints / 1000).toFixed(1)}K</span>
									<span className="stat-label">Точек данных</span>
								</div>
								<div className="stat-item">
									<span className="stat-value">{stats.securityEvents}</span>
									<span className="stat-label">Событий безопасности</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Features Section */}
			<div className="features-section">
				<h2 className="section-title">Ключевые возможности системы</h2>
				<div className="features-grid">
					<div className="feature-card">
						<div className="feature-icon">🔍</div>
						<h3>Мониторинг в реальном времени</h3>
						<p>
							Непрерывное отслеживание всех процессов с мгновенным уведомлением 
							о критических событиях и аномалиях в системе.
						</p>
						<ul>
							<li>CPU, RAM, сетевой трафик</li>
							<li>Состояние сервисов</li>
							<li>Производительность системы</li>
						</ul>
					</div>

					<div className="feature-card">
						<div className="feature-icon">🚛</div>
						<h3>Отслеживание транспорта</h3>
						<p>
							GPS-мониторинг автоцистерн, контроль маршрутов, времени доставки 
							и состояния груза в режиме реального времени.
						</p>
						<ul>
							<li>Геопозиционирование</li>
							<li>Контроль маршрутов</li>
							<li>Состояние автоцистерн</li>
						</ul>
					</div>

					<div className="feature-card">
						<div className="feature-icon">🔒</div>
						<h3>Система безопасности</h3>
						<p>
							Многоуровневая защита с анализом поведения пользователей, 
							обнаружением угроз и автоматическим реагированием на инциденты.
						</p>
						<ul>
							<li>Анализ поведения (UBA)</li>
							<li>Обнаружение аномалий</li>
							<li>SIEM интеграция</li>
						</ul>
					</div>

					<div className="feature-card">
						<div className="feature-icon">📊</div>
						<h3>Аналитика и отчеты</h3>
						<p>
							Комплексная аналитика операций с интерактивными дашбордами, 
							прогнозированием и детальными отчетами.
						</p>
						<ul>
							<li>Интерактивные графики</li>
							<li>Прогнозная аналитика</li>
							<li>Экспорт отчетов</li>
						</ul>
					</div>

					<div className="feature-card">
						<div className="feature-icon">🤖</div>
						<h3>ИИ и автоматизация</h3>
						<p>
							Искусственный интеллект для оптимизации процессов, предсказания 
							проблем и автоматического управления операциями.
						</p>
						<ul>
							<li>Машинное обучение</li>
							<li>Автономный режим</li>
							<li>Предиктивная аналитика</li>
						</ul>
					</div>

					<div className="feature-card">
						<div className="feature-icon">📁</div>
						<h3>Управление документами</h3>
						<p>
							Централизованное хранение и управление всей документацией 
							с версионированием и контролем доступа.
						</p>
						<ul>
							<li>Электронный документооборот</li>
							<li>Версионирование</li>
							<li>Контроль доступа</li>
						</ul>
					</div>
				</div>
			</div>



			{/* CTA Section */}
			<div className="cta-section">
				<div className="cta-content">
					<h2>Готовы начать мониторинг?</h2>
					<p>
						Переходите к панелям управления и начните контролировать 
						ваши нефтеналивные операции уже сегодня.
					</p>
					<div className="cta-buttons">
						<a href="/monitoring" className="cta-button primary">
							Открыть мониторинг
						</a>
						<a href="/process" className="cta-button secondary">
							Процесс отгрузки
						</a>
					</div>
					<div className="cta-links" style={{ marginTop: '24px' }}>
						<a href="/map" style={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none', marginRight: '24px' }}>
							Посмотреть карту →
						</a>
						<a href="/ai" style={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none' }}>
							ИИ и аналитика →
						</a>
					</div>
				</div>
			</div>

			<style jsx>{`
				.home-page {
					min-height: 100vh;
					background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
				}

				.hero-section {
					padding: 60px 20px;
					background: linear-gradient(135deg, var(--gpn-blue) 0%, #1e3a8a 100%);
					color: white;
					position: relative;
					overflow: hidden;
				}

				.hero-section::before {
					content: '';
					position: absolute;
					top: 0;
					left: 0;
					right: 0;
					bottom: 0;
					background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") repeat;
					opacity: 0.3;
				}

				.hero-content {
					max-width: 1200px;
					margin: 0 auto;
					display: grid;
					grid-template-columns: 1fr 1fr;
					gap: 60px;
					align-items: center;
					position: relative;
					z-index: 1;
				}

				.hero-title {
					font-size: 3.5rem;
					font-weight: 700;
					line-height: 1.2;
					margin-bottom: 24px;
				}

				.hero-highlight {
					color: #fbbf24;
				}

				.hero-description {
					font-size: 1.2rem;
					line-height: 1.6;
					opacity: 0.9;
					margin-bottom: 32px;
				}

				.hero-features {
					display: grid;
					grid-template-columns: 1fr 1fr;
					gap: 16px;
				}

				.feature-item {
					display: flex;
					align-items: center;
					gap: 12px;
					font-size: 1rem;
				}

				.feature-icon {
					font-size: 1.5rem;
				}

				.hero-card {
					background: rgba(255, 255, 255, 0.1);
					backdrop-filter: blur(10px);
					border: 1px solid rgba(255, 255, 255, 0.2);
					border-radius: 16px;
					padding: 32px;
					box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
				}

				.hero-card-header {
					display: flex;
					align-items: center;
					gap: 12px;
					margin-bottom: 24px;
					font-weight: 600;
				}

				.status-indicator {
					width: 12px;
					height: 12px;
					border-radius: 50%;
					background: #10b981;
					box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.3);
					animation: pulse 2s infinite;
				}

				@keyframes pulse {
					0%, 100% { box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.3); }
					50% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0.1); }
				}

				.hero-stats {
					display: grid;
					grid-template-columns: 1fr 1fr;
					gap: 20px;
				}

				.stat-item {
					text-align: center;
				}

				.stat-value {
					display: block;
					font-size: 1.8rem;
					font-weight: 700;
					color: #fbbf24;
				}

				.stat-label {
					display: block;
					font-size: 0.85rem;
					opacity: 0.8;
					margin-top: 4px;
				}

				.features-section {
					padding: 80px 20px;
					max-width: 1200px;
					margin: 0 auto;
				}

				.section-title {
					font-size: 2.5rem;
					font-weight: 700;
					text-align: center;
					margin-bottom: 60px;
					color: var(--gpn-blue);
				}

				.features-grid {
					display: grid;
					grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
					gap: 32px;
				}

				.feature-card {
					background: white;
					border-radius: 16px;
					padding: 32px;
					box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
					transition: transform 0.3s ease, box-shadow 0.3s ease;
				}

				.feature-card:hover {
					transform: translateY(-4px);
					box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
				}

				.feature-card .feature-icon {
					font-size: 3rem;
					margin-bottom: 20px;
				}

				.feature-card h3 {
					font-size: 1.5rem;
					font-weight: 600;
					margin-bottom: 16px;
					color: var(--gpn-blue);
				}

				.feature-card p {
					color: #64748b;
					line-height: 1.6;
					margin-bottom: 20px;
				}

				.feature-card ul {
					list-style: none;
					padding: 0;
				}

				.feature-card li {
					padding: 6px 0;
					color: #64748b;
					position: relative;
					padding-left: 20px;
				}

				.feature-card li::before {
					content: '✓';
					position: absolute;
					left: 0;
					color: var(--chart-green);
					font-weight: bold;
				}



				.cta-section {
					background: var(--gpn-blue);
					color: white;
					padding: 80px 20px;
					text-align: center;
				}

				.cta-content {
					max-width: 600px;
					margin: 0 auto;
				}

				.cta-content h2 {
					font-size: 2.5rem;
					font-weight: 700;
					margin-bottom: 16px;
				}

				.cta-content p {
					font-size: 1.2rem;
					opacity: 0.9;
					margin-bottom: 32px;
				}

				.cta-buttons {
					display: flex;
					gap: 16px;
					justify-content: center;
					flex-wrap: wrap;
				}

				.cta-button {
					padding: 16px 32px;
					border-radius: 8px;
					text-decoration: none;
					font-weight: 600;
					font-size: 1rem;
					transition: all 0.3s ease;
				}

				.cta-button.primary {
					background: #fbbf24;
					color: var(--gpn-blue);
				}

				.cta-button.primary:hover {
					background: #f59e0b;
					transform: translateY(-2px);
				}

				.cta-button.secondary {
					background: transparent;
					color: white;
					border: 2px solid white;
				}

				.cta-button.secondary:hover {
					background: white;
					color: var(--gpn-blue);
				}

				@media (max-width: 768px) {
					.hero-content {
						grid-template-columns: 1fr;
						gap: 40px;
						text-align: center;
					}

					.hero-title {
						font-size: 2.5rem;
					}

					.hero-features {
						grid-template-columns: 1fr;
					}

					.features-grid {
						grid-template-columns: 1fr;
					}

					.cta-buttons {
						flex-direction: column;
						align-items: center;
					}

					.cta-button {
						width: 200px;
					}
				}
			`}</style>
		</div>
	)
}
