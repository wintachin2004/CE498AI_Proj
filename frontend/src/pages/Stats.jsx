import { useState } from 'react'
import { buildDailySeries } from '../utils/dailySeries'
import {
    PieChart, Pie, Cell, ResponsiveContainer,
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import { SEVERITY } from '../constants'

const RANGES = [
    { key: 'today', label: 'วันนี้', days: 0 },
    { key: '7d', label: '7 วัน', days: 6 },
    { key: 'all', label: 'ทั้งหมด', days: null },
]

const SEVERITY_META = [
    { key: 'high', label: 'รุนแรง', fallback: '#e11d48' },
    { key: 'medium', label: 'ปานกลาง', fallback: '#d97706' },
    { key: 'low', label: 'เล็กน้อย', fallback: '#059669' },
]

const STATUS_META = [
    { key: 'pending', label: 'รออนุมัติ', color: '#0284C7' },
    { key: 'approved', label: 'อนุมัติแล้ว', color: '#059669' },
    { key: 'rejected', label: 'ปฏิเสธ', color: '#e11d48' },
]

const TYPE_META = [
  { key: 'รถชนรถ', label: 'รถชนรถ', color: '#2563EB' },
  { key: 'รถชนคน', label: 'รถชนคน', color: '#D946EF' },
  { key: 'รถจักรยานยนต์', label: 'รถจักรยานยนต์', color: '#7c3aed' },
  { key: 'รถพลิกคว่ำ', label: 'รถพลิกคว่ำ', color: '#831843' },
  { key: 'น้ำท่วม', label: 'น้ำท่วม', color: '#0ea5e9' },
  { key: 'เส้นทางถูกปิดกั้น', label: 'เส้นทางถูกปิดกั้น', color: '#f59e0b' },
  { key: 'อื่น ๆ', label: 'อื่น ๆ', color: '#64748b' },
]

const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

const dateText = (d) => d.toLocaleDateString('sv-SE')

function ChartCard({ title, children }) {
    return (
        <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <div className="mt-4">{children}</div>
        </div>
    )
}

function Empty() {
    return (
        <div className="flex h-48 items-center justify-center text-sm text-slate-400">
            ยังไม่มีข้อมูลในช่วงเวลานี้
        </div>
    )
}

function SimpleBar({ data, xKey, color = '#0ea5e9' }) {
    return (
        <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey={xKey} />
                    <YAxis allowDecimals={false} />
                    <Bar dataKey="value" name="รายงาน" fill={color} radius={[6, 6, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    )
}

export default function Stats({ reports = [] }) {
    const [range, setRange] = useState('all')

    const selected = RANGES.find((r) => r.key === range)
    let filtered = reports
    if (selected.days !== null) {
        const d = new Date()
        d.setDate(d.getDate() - selected.days)
        const cutoff = dateText(d)
        filtered = reports.filter((r) => (r.date || '') >= cutoff)
    }

    // รายงานที่อนุมัติแล้ว ใช้กับกราฟเหตุการณ์
    const approvedReports = filtered.filter((r) => r.status === 'approved')

    const count = (field, value) => filtered.filter((r) => r[field] === value).length
    const totalCount = filtered.length
    const pendingCount = count('status', 'pending')
    const approvedCount = approvedReports.length
    const rejectedCount = count('status', 'rejected')
    const readyPercent = totalCount ? Math.round((approvedCount / totalCount) * 100) : 0

    const severityData = SEVERITY_META.map((s) => ({
        key: s.key,
        name: s.label,
        value: approvedReports.filter((r) => r.severity === s.key).length,
        color: SEVERITY?.[s.key]?.color || s.fallback,
    }))

    const statusData = STATUS_META.map((s) => ({
        key: s.key,
        name: s.label,
        value: count('status', s.key),
        color: s.color,
    }))

    const typeKey = (r) => (TYPE_META.some((t) => t.key === r.type) ? r.type : 'other')
    const typeData = TYPE_META.map((t) => ({
        key: t.key,
        name: t.label,
        color: t.color,
        value: approvedReports.filter((r) => typeKey(r) === t.key).length,
    }))

const dailyData = buildDailySeries(approvedReports, range)

    const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: String(h).padStart(2, '0'), value: 0 }))
    approvedReports.forEach((r) => {
        const h = parseInt((r.time || '').slice(0, 2), 10)
        if (!Number.isNaN(h) && h >= 0 && h < 24) hourly[h].value += 1
    })

    const weekly = WEEKDAYS.map((day) => ({ day, value: 0 }))
    approvedReports.forEach((r) => {
        if (!r.date) return
        const dow = new Date(`${r.date}T00:00:00`).getDay()
        if (!Number.isNaN(dow)) weekly[dow].value += 1
    })

    const byPlace = {}
    approvedReports.forEach((r) => {
        const place = r.location_name || '-'
        byPlace[place] = (byPlace[place] || 0) + 1
    })
    const topPlaces = Object.entries(byPlace)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)

    const cards = [
        { id: 'total', label: 'รายงานทั้งหมด', value: totalCount, color: 'text-slate-900' },
        { id: 'pending', label: 'รออนุมัติ', value: pendingCount, color: 'text-blue-600' },
        { id: 'approved', label: 'อนุมัติแล้ว', value: approvedCount, color: 'text-emerald-600' },
        { id: 'rejected', label: 'ปฏิเสธ', value: rejectedCount, color: 'text-rose-600' },
    ]

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">สถิติรายงานเหตุการณ์</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        การ์ดและกราฟสถานะนับทุกรายงาน ส่วนกราฟอื่นนับเฉพาะรายงานที่อนุมัติแล้ว
                    </p>
                </div>
                <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm">
                    {RANGES.map((r) => (
                        <button
                            key={r.key}
                            onClick={() => setRange(r.key)}
                            className={`rounded-md px-3 py-1.5 text-sm ${
                                range === r.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((c) => (
                    <div key={c.id} data-testid={`card-${c.id}`} className="rounded-xl bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">{c.label}</p>
                        <p className={`mt-2 text-2xl font-bold ${c.color}`}>{c.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ChartCard title="สัดส่วนตามระดับความรุนแรง">
                    {approvedCount === 0 ? (
                        <Empty />
                    ) : (
                        <>
                            <div className="h-45">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={severityData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={90}>
                                            {severityData.map((s) => (
                                                <Cell key={s.key} fill={s.color} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <ul className="mt-3 space-y-2 text-sm">
                                {severityData.map((s) => (
                                    <li key={s.key} data-testid={`sev-${s.key}`} className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-slate-600">
                                            <span className="inline-block h-3 w-3 rounded-full" style={{ background: s.color }} />
                                            {s.name}
                                        </span>
                                        <span className="font-semibold text-slate-900">{s.value} รายการ</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </ChartCard>

                <ChartCard title="จำนวนรายงานตามสถานะ">
                    {totalCount === 0 ? (
                        <Empty />
                    ) : (
                        <div className="h-70">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={statusData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis allowDecimals={false} />
                                    <Bar dataKey="value" name="รายงาน" radius={[6, 6, 0, 0]}>
                                        {statusData.map((s) => (
                                            <Cell key={s.name} fill={s.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </ChartCard>
            </div>

            <ChartCard title="สัดส่วนตามประเภทเหตุการณ์">
                {approvedCount === 0 ? (
                    <Empty />
                ) : (
                    <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
                        <div className="h-40">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={typeData} dataKey="value" nameKey="name" innerRadius={47} outerRadius={80}>
                                        {typeData.map((t) => (
                                            <Cell key={t.key} fill={t.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <ul className="space-y-2 text-sm">
                            {typeData.map((t) => (
                                <li key={t.key} className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-slate-600">
                                        <span className="inline-block h-3 w-3 rounded-full" style={{ background: t.color }} />
                                        {t.name}
                                    </span>
                                    <span className="font-semibold text-slate-900">{t.value} รายการ</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </ChartCard>

            <ChartCard title="จำนวนรายงานตามช่วงเวลา">
                {approvedCount === 0 ? <Empty /> : <SimpleBar data={dailyData} xKey="label" />}
            </ChartCard>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ChartCard title="ช่วงเวลาที่เกิดเหตุ (ตามชั่วโมง)">
                    {approvedCount === 0 ? <Empty /> : <SimpleBar data={hourly} xKey="hour" color="#6366f1" />}
                </ChartCard>
                <ChartCard title="วันในสัปดาห์ที่เกิดเหตุ">
                    {approvedCount === 0 ? <Empty /> : <SimpleBar data={weekly} xKey="day" color="#8b5cf6" />}
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ChartCard title="จุดที่มีรายงานมากสุด (Top 5)">
                    {topPlaces.length === 0 ? (
                        <Empty />
                    ) : (
                        <ol className="space-y-3 text-sm">
                            {topPlaces.map(([place, n], i) => (
                                <li key={place} className="flex items-center justify-between">
                                    <span className="text-slate-600">
                                        {i + 1}. {place}
                                    </span>
                                    <span className="font-semibold text-slate-900">{n} รายการ</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </ChartCard>

                <ChartCard title="อัตราการอนุมัติรายงาน">
                    <p className="text-sm leading-relaxed text-slate-600">
                        มีรายงานที่อนุมัติแล้ว{' '}
                        <span className="font-semibold text-slate-900">{approvedCount}</span>{' '}
                        รายการจากทั้งหมด {totalCount} รายการ เฉพาะรายงานที่อนุมัติแล้วเท่านั้นที่จะแสดงบนแผนที่และใช้ปรับปรุงโมเดล
                    </p>
                    <div className="mt-4 h-2 w-full rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${readyPercent}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">อนุมัติแล้ว {readyPercent}%</p>
                </ChartCard>
            </div>
        </div>
    )
}