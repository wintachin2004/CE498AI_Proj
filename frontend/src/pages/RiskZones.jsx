import { useState } from 'react'
import { SEVERITY } from '../constants'
import { mockRiskZones } from '../data/mockRiskZones'

const nowText = () => new Date().toLocaleString('sv-SE').slice(0, 16)

const emptyForm = {
  name: '',
  location_name: '',
  risk_level: 'medium',
  lat: '',
  lng: '',
  reason: '',
  is_active: true,
}

export default function RiskZones({
  initialZones = mockRiskZones,
  zones: controlledZones,
  setZones: setControlledZones,
}) {
  const [internalZones, setInternalZones] = useState(initialZones)
  const zones = controlledZones ?? internalZones
  const setZones = setControlledZones ?? setInternalZones

  const [filterLevel, setFilterLevel] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const visibleZones =
    filterLevel === 'all'
      ? zones
      : zones.filter((z) => z.risk_level === filterLevel)

  const totalCount = zones.length
  const highCount = zones.filter((z) => z.risk_level === 'high').length
  const activeCount = zones.filter((z) => z.is_active).length

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowAddForm(false)
  }

  const startAdd = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowAddForm(true)
  }

  const startEdit = (zone) => {
    setShowAddForm(false)
    setEditingId(zone.id)
    setForm({
      name: zone.name,
      location_name: zone.location_name || '',
      risk_level: zone.risk_level || 'medium',
      lat: String(zone.lat ?? ''),
      lng: String(zone.lng ?? ''),
      reason: zone.reason || '',
      is_active: Boolean(zone.is_active),
    })
  }

  const handleSave = (e) => {
    e.preventDefault()
    const latNum = parseFloat(form.lat)
    const lngNum = parseFloat(form.lng)
    if (!form.name.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      return
    }

    const updatedAt = nowText()

    if (editingId !== null) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === editingId
            ? {
                ...z,
                name: form.name.trim(),
                location_name: form.location_name.trim(),
                risk_level: form.risk_level,
                lat: latNum,
                lng: lngNum,
                reason: form.reason.trim(),
                is_active: Boolean(form.is_active),
                updated_at: updatedAt,
              }
            : z
        )
      )
    } else {
      const nextId = zones.length ? Math.max(...zones.map((z) => z.id)) + 1 : 1
      setZones((prev) => [
        {
          id: nextId,
          name: form.name.trim(),
          location_name: form.location_name.trim(),
          risk_level: form.risk_level,
          lat: latNum,
          lng: lngNum,
          reason: form.reason.trim(),
          is_active: Boolean(form.is_active),
          updated_at: updatedAt,
        },
        ...prev,
      ])
    }

    resetForm()
  }

  const toggleActive = (id) => {
    setZones((prev) =>
      prev.map((z) =>
        z.id === id ? { ...z, is_active: !z.is_active, updated_at: nowText() } : z
      )
    )
  }

  const removeZone = (id) => {
    setZones((prev) => prev.filter((z) => z.id !== id))
    if (editingId === id) resetForm()
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการจุดเสี่ยง</h1>
          <p className="mt-1 text-sm text-slate-500">
            จัดการจุดเสี่ยงบนเส้นทาง ข้อมูลตัวอย่างชั่วคราวก่อนเชื่อมต่อฐานข้อมูลจริง
          </p>
        </div>
        <button
          onClick={startAdd}
          className="rounded-lg bg-[#0b2239] px-4 py-2 text-sm font-medium text-white hover:opacity-95"
        >
          + เพิ่มจุดเสี่ยง
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">จุดเสี่ยงทั้งหมด</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{totalCount}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">ระดับความเสี่ยงสูง</p>
          <p className="mt-1 text-3xl font-bold text-rose-600">{highCount}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">เปิดใช้งานอยู่</p>
          <p className="mt-1 text-3xl font-bold text-emerald-600">{activeCount}</p>
        </div>
      </section>

      {(showAddForm || editingId !== null) && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-bold text-slate-900">
            {editingId !== null ? 'แก้ไขจุดเสี่ยง' : 'เพิ่มจุดเสี่ยงใหม่'}
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                ชื่อจุดเสี่ยง *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="เช่น แยกอโศก-เพชรบุรี"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                สถานที่ / เขต / จังหวัด
              </label>
              <input
                value={form.location_name}
                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                placeholder="เช่น เขตวัฒนา กรุงเทพฯ"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                ระดับความเสี่ยง
              </label>
              <select
                value={form.risk_level}
                onChange={(e) => setForm({ ...form, risk_level: e.target.value })}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              >
                {Object.entries(SEVERITY).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                ละติจูด (lat) *
              </label>
              <input
                required
                type="number"
                step="any"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                placeholder="13.7563"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                ลองจิจูด (lng) *
              </label>
              <input
                required
                type="number"
                step="any"
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
                placeholder="100.5018"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              สาเหตุ / รายละเอียดจุดเสี่ยง
            </label>
            <textarea
              rows={2}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="อธิบายลักษณะจุดเสี่ยงหรือช่วงเวลาที่ควรระวัง"
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            เปิดใช้งานจุดเสี่ยงนี้
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              บันทึก
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border px-4 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
          </div>
        </form>
      )}

      <section className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <h2 className="text-lg font-bold text-slate-900">รายการจุดเสี่ยง</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterLevel('all')}
              className={`rounded-full border px-3 py-1 text-sm ${
                filterLevel === 'all' ? 'bg-[#0b2239] text-white' : 'bg-white text-slate-700'
              }`}
            >
              ทั้งหมด
            </button>
            {Object.entries(SEVERITY).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => setFilterLevel(key)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  filterLevel === key ? 'bg-[#0b2239] text-white' : 'bg-white text-slate-700'
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>
        </div>

        <table className="w-full min-w-[850px] border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-100">
            <tr>
              <th className="p-3">ชื่อจุดเสี่ยง</th>
              <th className="p-3">สถานที่</th>
              <th className="p-3">ความเสี่ยง</th>
              <th className="p-3">พิกัด</th>
              <th className="p-3">สถานะ</th>
              <th className="p-3">อัปเดตล่าสุด</th>
              <th className="p-3">ดำเนินการ</th>
            </tr>
          </thead>
          <tbody>
            {visibleZones.map((zone) => {
              const sev = SEVERITY[zone.risk_level] || { label: zone.risk_level, color: '#475569' }
              return (
                <tr key={zone.id} className="border-t border-slate-200 hover:bg-slate-50">
                  <td className="p-3">
                    <div className="font-medium text-slate-900">{zone.name}</div>
                    {zone.reason && (
                      <div className="text-xs text-slate-500">{zone.reason}</div>
                    )}
                  </td>
                  <td className="p-3 text-slate-600">{zone.location_name || '-'}</td>
                  <td className="p-3 font-medium" style={{ color: sev.color }}>
                    {sev.label}
                  </td>
                  <td className="p-3 text-xs text-slate-500">
                    {Number(zone.lat).toFixed(4)}, {Number(zone.lng).toFixed(4)}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => toggleActive(zone.id)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        zone.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {zone.is_active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                    </button>
                  </td>
                  <td className="p-3 text-xs text-slate-500">{zone.updated_at || '-'}</td>
                  <td className="p-3 space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => startEdit(zone)}
                      className="rounded bg-slate-600 px-2.5 py-1 text-xs text-white hover:bg-slate-700"
                    >
                      แก้ไข
                    </button>
                    <button
                      onClick={() => removeZone(zone.id)}
                      className="rounded bg-rose-600 px-2.5 py-1 text-xs text-white hover:bg-rose-700"
                    >
                      ลบ
                    </button>
                  </td>
                </tr>
              )
            })}
            {visibleZones.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-400">
                  ไม่มีข้อมูลจุดเสี่ยงในระดับที่เลือก
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}