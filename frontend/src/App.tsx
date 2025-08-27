import { useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import './i18n'
import HomePage from './pages/Home'
import ProcessPage from './pages/Process'
import MonitoringPage from './pages/Monitoring'
import SecurityPage from './pages/Security'
import AIPage from './pages/AI'
import TopologyPage from './pages/Topology'
import BusinessContinuityPage from './pages/BusinessContinuity'
import AutonomousModePage from './pages/AutonomousMode'
import MapPage from './pages/Map'

function Tabs() {
	const location = useLocation()
	const { t, i18n } = useTranslation()
	const [lang, setLang] = useState(i18n.language)

	const tabs = [
		{ to: '/', label: t('tabs.home') },
		{ to: '/process', label: t('tabs.process') },
		{ to: '/monitoring', label: t('tabs.monitoring') },
		{ to: '/map', label: t('tabs.map') },
		{ to: '/security', label: t('tabs.security') },
		{ to: '/ai', label: t('tabs.ai') },
		{ to: '/topology', label: t('tabs.topology') },
		{ to: '/autonomous', label: t('tabs.autonomous') },
		{ to: '/bcp', label: t('tabs.bcp') },
	]

	return (
		<div>
			<header className="topbar">
				<div className="brand">{t('app.title')}</div>
				<div className="lang">
					<select
						value={lang}
						onChange={(e) => {
							const lng = e.target.value
							setLang(lng)
							i18n.changeLanguage(lng)
						}}
					>
						<option value="ru">RU</option>
						<option value="en">EN</option>
					</select>
				</div>
			</header>
			<nav className="tabs">
				{tabs.map((tab) => (
					<Link key={tab.to} to={tab.to} className={location.pathname === tab.to ? 'active' : ''}>
						{tab.label}
					</Link>
				))}
			</nav>
		</div>
	)
}

export default function App() {
	const { t } = useTranslation()
	return (
		<div className="container">
			<Tabs />
			<main>
				<Routes>
					<Route path="/" element={<HomePage />} />
					<Route path="/process" element={<ProcessPage />} />
					<Route path="/monitoring" element={<MonitoringPage />} />
					<Route path="/map" element={<MapPage />} />
					<Route path="/security" element={<SecurityPage />} />
					<Route path="/ai" element={<AIPage />} />
					<Route path="/topology" element={<TopologyPage />} />
					<Route path="/autonomous" element={<AutonomousModePage />} />
					<Route path="/bcp" element={<BusinessContinuityPage />} />
				</Routes>
			</main>
		</div>
	)
}


