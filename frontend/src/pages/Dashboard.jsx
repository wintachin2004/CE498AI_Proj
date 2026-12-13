import { useState } from 'react'
import { SEVERITY, REPORT_STATUS } from '../constants'
import { mockReports } from '../data/mockReports'
import { findDuplicateIds } from '../utils/duplicates'

const nowText = () => new Date().toLocaleString('sv-SE').slice(0, 16)
const ADMIN_NAME = 'SARA ADMIN'

export default function Dashboard({ 
  initialReports = mockReports,
  reports: controlledReports,
  setReports: setControlledReports,
}) {
  const [internalReports, setInternalReports] = useState(initialReports)
  const reports = controlledReports ?? internalReports                    
  const setReports = setControlledReports ?? setInternalReports 
  const [filter, setFilter] = useState('all')  
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', location_name: '', description: '' })

  const selectedReport = reports.find((r) => r.id === selectedId)
    const visible = reports
    .filter((r) => filter === 'all' || r.status === filter)
    .filter((r) => typeFilter === 'all' || r.type === typeFilter)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

  const setStatus = (id, status) => {
    setEditingId(null)
    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status, approved_at: status === 'approved' ? nowText() : null, handled_by: ADMIN_NAME }
          : r
      )
    )
  }

  const startEdit = (r) => {
    setSelectedId(r.id)
    setEditingId(r.id)
    setForm({ name: r.name, location_name: r.location_name || '', description: r.description || '' })
  }

  const saveEdit = () => {
    setReports((prev) => prev.map((r) => (r.id === editingId ? { ...r, ...form } : r)))
    setEditingId(null)
  }
  const count = (status) => reports.filter((r) => r.status === status).length

  const duplicateIds = findDuplicateIds(reports)

  return (
    <div>
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">แดชบอร์ดผู้ดูแลระบบ</h1>
      </header>

      <section className="grid grid-cols-3 gap-4 mb-6">
        {Object.entries(REPORT_STATUS).map(([key, label]) => (
          <div key={key} className={`bg-white rounded-xl shadow p-4 ${key === 'approved' ? 'text-green-500' : key === 'rejected' ? 'text-red-600' : 'text-blue-500'}`}>
            <p className="text-sm">{label}</p>
            <p className="text-3xl font-bold">{count(key)}</p>
          </div>
        ))}
      </section>

      <section className="bg-white rounded-xl shadow overflow-x-auto">
        <h2 className="text-lg font-bold p-4">รายงานเหตุ</h2>
      
          <div className="flex gap-2 px-4 pb-3">
            <button
              onClick={() => setFilter('all')}
              className={`rounded-full border px-3 py-1 text-sm ${filter === 'all' ? 'bg-[#0b2239] text-white' : 'bg-white'}`}
            >
              ทั้งหมด
            </button>
            {Object.entries(REPORT_STATUS).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-full border px-3 py-1 text-sm ${filter === key ? 'bg-[#0b2239] text-white' : 'bg-white'}`}
              >
                {label}
              </button>
            ))}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ml-auto rounded-lg border px-3 py-1 text-sm"
            >
              <option value="all">ทุกประเภท</option>
              {['รถชนรถ', 'รถชนคน', 'รถจักรยานยนต์', 'รถพลิกคว่ำ', 'น้ำท่วม', 'เส้นทางถูกปิดกั้น', 'อื่น ๆ'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="border-b border-slate-200 bg-slate-100 text-sm">
              <tr>
                <th className="p-3">ชื่อเหตุ</th>
                <th className="p-3">วันที่</th>
                <th className="p-3">เวลา</th>
                <th className="p-3">ความรุนแรง</th>
                <th className="p-3">สถานะ</th>
                <th className="p-3">อนุมัติเมื่อ</th>
                <th className="p-3">ดำเนินการโดย</th>
                <th className="p-3">พิกัด</th>
                <th className="p-3">ดำเนินการ</th>
              </tr>
              </thead>
          <tbody>
            
            {visible.map((r) => (
              <tr
              key={r.id}
              onClick={() => setSelectedId((prev) => (prev === r.id ? null : r.id))}
              className="border-t border-slate-200 cursor-pointer hover:bg-slate-50"
              >
                <td className="p-3">
                  {r.name}
                  {duplicateIds.has(r.id) && (
                    <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700">อาจซ้ำ</span>
                  )}
                </td>
                <td className="p-3">{r.date}</td>
                <td className="p-3">{r.time}</td>
                <td className="p-3" style={{ color: SEVERITY[r.severity].color }}>
                  {SEVERITY[r.severity].label}
                </td>
                <td className={`p-3 font-semibold ${r.status === 'approved' ? 'text-green-600' : r.status === 'rejected' ? 'text-red-700' : 'text-blue-600'}`}>
                  {REPORT_STATUS[r.status]}
                </td>
                <td className="p-3">{r.approved_at || '-'}</td>
                <td className="p-3">{r.handled_by || '-'}</td>   
                <td className="p-3 text-xs text-slate-500">{r.lat.toFixed(4)}, {r.lng.toFixed(4)}</td> 
                <td className="p-3 space-x-2">
                  {r.status === 'pending' && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); setStatus(r.id, 'approved') }}
                        className="bg-green-600 text-white rounded px-3 py-1"
                      >
                        อนุมัติ
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setStatus(r.id, 'rejected') }}
                        className="bg-red-600 text-white rounded px-3 py-1"
                      >
                        ปฏิเสธ
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); startEdit(r) }}
                        className="bg-slate-600 text-white rounded px-3 py-1"
                      >
                        แก้ไข
                     </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {selectedReport && (
          <div className="border-t bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                รายละเอียด: {selectedReport.name}
              </h3>
              <button
                onClick={() => setSelectedId(null)}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                ปิด ✕
              </button>
            </div>
            
            {editingId === selectedReport.id ? (
              <div className="space-y-2">
                <input
                  className="w-full rounded border p-2 text-sm"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ชื่อเหตุ"
                />
                <input
                  className="w-full rounded border p-2 text-sm"
                  value={form.location_name}
                  onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                  placeholder="สถานที่"
                />
                <textarea
                  className="w-full rounded border p-2 text-sm"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="รายละเอียดเหตุการณ์"
                />
                <div className="space-x-2">
                  <button onClick={saveEdit} className="bg-green-600 text-white rounded px-3 py-1 text-sm">บันทึก</button>
                  <button onClick={() => setEditingId(null)} className="rounded border px-3 py-1 text-sm">ยกเลิก</button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm">
                  <span className="font-semibold">ประเภท:</span>{' '}
                  {selectedReport.type || '-'}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">ผู้แจ้งเหตุ:</span>{' '}
                  {selectedReport.reporter_name || '-'}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">อีเมล:</span>{' '}
                  {selectedReport.reporter_email || '-'}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">สถานที่:</span>{' '}
                  {selectedReport.location_name || '-'}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">พิกัด:</span>{' '}
                  {selectedReport.lat}, {selectedReport.lng}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">รายละเอียดเหตุการณ์:</span>{' '}
                  {selectedReport.description || '-'}
                </p>
              </>
            )}

            <div className="pt-2">
              {selectedReport.image_url ? (
                <img
                  src={selectedReport.image_url}
                  alt={selectedReport.name}
                  className="max-h-60 rounded-lg border object-cover"
                />
              ) : (
                <p className="text-sm text-slate-500">ไม่มีรูปภาพแนบ</p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}