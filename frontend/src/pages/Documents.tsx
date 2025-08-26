import { useEffect, useState } from 'react'

export default function DocumentsPage() {
	const [data, setData] = useState<any>({})
	const [previewId, setPreviewId] = useState<string | null>(null)
	useEffect(() => {
		fetch(`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api/v1/documents/samples`)
			.then((r) => r.json())
			.then(setData)
			.catch(() => setData({}))
	}, [])
	return (
		<div>
			<div>TTN: {String(data?.ttn?.available)}</div>
			<div>Quality Passport: {String(data?.quality_passport?.available)}</div>
			<div>Archive Count: {data?.archive?.count}</div>
			{data?.archive?.items && (
				<div>
					<h4>Archive</h4>
					<ul>
						{data.archive.items.map((it: any) => (
							<li key={it.id}>
								{it.id} · {it.type} · {it.date} — 
								<a href={`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api/v1/documents/download/${it.id}`} target="_blank" rel="noreferrer">download</a>
								{' '}|{' '}
								<button onClick={() => setPreviewId(it.id)}>preview</button>
							</li>
						))}
					</ul>
				</div>
			)}
			{previewId && (
				<div style={{ marginTop: 12 }}>
					<h4>Preview: {previewId}</h4>
					<iframe
						src={`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api/v1/documents/download/${previewId}`}
						style={{ width: '100%', height: 480, border: '1px solid #dde6f2', borderRadius: 6 }}
					/>
				</div>
			)}
		</div>
	)
}
