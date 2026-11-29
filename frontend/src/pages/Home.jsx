export default function Home({ onGoLogin }) {
  return (
    <div className="min-h-screen p-8">
      <header className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-base md:text-lg font-bold max-w-xl leading-snug">
          การพัฒนาระบบแผนที่และเว็บประเมินความเสี่ยงอุบัติเหตุด้วย AI
          และแจ้งเตือนแบบเรียลไทม์
        </h1>
        <button
          onClick={onGoLogin}
          className="bg-[#0b2239] text-white rounded-lg px-4 py-2 shrink-0"
        >
          เข้าสู่ระบบแอดมิน
        </button>
      </header>
      <p className="text-slate-600">พื้นที่สำหรับแผนที่จุดเสี่ยง (ทำต่อภายหลัง)</p>
    </div>
  )
}