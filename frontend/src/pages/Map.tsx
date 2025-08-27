import { useEffect, useState } from 'react'
import RealMap from '../components/RealMap'

export default function MapPage() {
	const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
	const [trucks, setTrucks] = useState<any[]>([])
	const [selectedTruck, setSelectedTruck] = useState<any | null>(null)

	useEffect(() => {
		let isMounted = true
		const fetchTrucks = async () => {
			try {
				const response = await fetch(`${api}/api/v1/trucks/trucks`)
				const data = await response.json()
				if (isMounted) setTrucks(data.trucks || [])
			} catch (e) {
				console.error('Failed to fetch trucks', e)
			}
		}
		fetchTrucks()
		const interval = setInterval(fetchTrucks, 3000)
		return () => { isMounted = false; clearInterval(interval) }
	}, [api])

	return (
		<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
				<h2 className="page-title">Карта автопарка (реальная)</h2>
			</div>

			<div style={{ height: '75vh', width: '100%', border: '2px solid var(--gpn-blue)', borderRadius: '8px', overflow: 'hidden' }}>
				<RealMap 
					trucks={trucks}
					selectedTruck={selectedTruck}
					onTruckClick={(t) => setSelectedTruck(t)}
				/>
			</div>
		</div>
	)
}
