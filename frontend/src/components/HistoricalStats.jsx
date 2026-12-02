import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import { historicalSample } from '../data/historicalSample'

const fmt = (n) => n.toLocaleString('en-US')
const sum = (arr) => arr.reduce((a, b) => a + b.value, 0)

function Card({ title, children }) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  )
}

function VBar({ data, color }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="value" name="เหตุการณ์" fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function HistoricalStats({ data = historicalSample }) {
  const total = sum(data.byHour)

  const cards = [
    { id: 'total', label: 'เหตุการณ์ทั้งหมด', value: total, color: 'text-slate-900' },
    { id: 'injured', label: 'ผู้บาดเจ็บ', value: data.injured, color: 'text-amber-600' },
    { id: 'deaths', label: 'ผู้เสียชีวิต', value: data.deaths, color: 'text-rose-600' },
    { id: 'provinces', label: 'จังหวัดที่มีข้อมูล', value: data.provinceCount, color: 'text-sky-600' },
  ]

  return (
    <section className="space-y-4 border-t border-slate-200 pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-slate-900">สถิติอุบัติเหตุย้อนหลัง</h2>
        {data.isSample && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
            ข้อมูลตัวอย่าง
          </span>
        )}
      </div>
      <p className="text-sm text-slate-500">
        ข้อมูลอุบัติเหตุย้อนหลังที่ใช้ร่วมกับรายงานสดจากผู้ใช้ในการประเมินความเสี่ยง
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.id} data-testid={`hist-${c.id}`} className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className={`mt-2 text-2xl font-bold ${c.color}`}>{fmt(c.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title="ช่วงเวลาที่เกิดเหตุ (ตามชั่วโมง)">
          <VBar data={data.byHour} color="#6366f1" />
        </Card>
        <Card title="วันในสัปดาห์ที่เกิดเหตุ">
          <VBar data={data.byWeekday} color="#8b5cf6" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title="สภาพอากาศขณะเกิดเหตุ">
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.byWeather} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>
                  {data.byWeather.map((w) => (
                    <Cell key={w.name} fill={w.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {data.byWeather.map((w) => (
              <li key={w.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: w.color }} />
                  {w.name}
                </span>
                <span className="font-semibold text-slate-900">{fmt(w.value)} ครั้ง</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="10 จังหวัดที่เกิดเหตุสูงสุด">
          <ol className="space-y-2 text-sm">
            {data.topProvinces.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between">
                <span className="text-slate-600">
                  {i + 1}. {p.name}
                </span>
                <span className="font-semibold text-slate-900">{fmt(p.value)} ครั้ง</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </section>
  )
}