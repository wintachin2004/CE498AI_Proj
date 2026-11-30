const MENU = [{ key: 'reports', label: 'รายงานเหตุ' }]

export default function Layout({ children, onLogout, active = 'reports' }) {
  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-60 bg-[#0b2239] text-white flex flex-col p-4">
        <p className="text-sm font-bold leading-snug mb-6">
          การพัฒนาระบบแผนที่และเว็บประเมินความเสี่ยงอุบัติเหตุด้วย AI
          และแจ้งเตือนแบบเรียลไทม์
        </p>
        <nav className="flex-1 space-y-1">
          {MENU.map((m) => (
            <button
              key={m.key}
              aria-current={active === m.key ? 'page' : undefined}
              className={`w-full text-left rounded-lg px-3 py-2 ${
                active === m.key ? 'bg-white/15 font-semibold' : 'text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <button
          onClick={onLogout}
          className="border border-white/40 rounded-lg px-3 py-2 text-left hover:bg-white/10"
        >
          ออกจากระบบ
        </button>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}