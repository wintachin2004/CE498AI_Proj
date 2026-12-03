import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { SEVERITY } from '../constants'
import { mockReports } from '../data/mockReports'

export default function LiveMap({ reports = mockReports }) {
    const approved = reports.filter(
        (r) =>
            r.status === 'approved' &&
        typeof r.lat === 'number' &&
        typeof r.lng === 'number'
    )

    return (
        <div>
            <h1 className="text-2xl font-bold mb-4">แผนที่เหตุการณ์</h1>
            <p className="mb-3 text-sm text-slate-500">
                แสดงเฉพาะรายงานที่อนุมัติแล้ว ({approved.length} รายการ)
            </p>

            <div className="h-[70vh] overflow-hidden rounded-xl shadow">
                <MapContainer center={[13.7563, 100.5018]} zoom={12} className="h-full w-full">
                    <TileLayer
                    attribution="&copy; OpenStreetMap contributors"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {approved.map((r) => {
                        const sev = SEVERITY[r.severity]
                        return (
                            <CircleMarker
                                key={r.id}
                                center={[r.lat, r.lng]}
                                radius={10}
                                pathOptions={{
                                    color: sev?.color || '#64748b',
                                    fillOpacity: 0.7,
                                }}
                            >
                                <Popup>
                                    <strong>{r.name}</strong>
                                    <br />
                                    {r.date} {r.time}
                                    <br />
                                    ความรุนแรง: {sev?.label || r.severity || '-'}
                                    <br />
                                    {r.location_name || '-'}
                                </Popup>
                            </CircleMarker>
                        )
                    })}
                </MapContainer>
            </div>
        </div>
    )
}
                        
                    
