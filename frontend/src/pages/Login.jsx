import { useState } from 'react'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('กรุณากรอกอีเมลและรหัสผ่าน')
      return
    }
    setError('')
    onLogin?.({ email: email.trim(), password })
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="bg-[#0b2239] text-white flex flex-col justify-center p-12">
        <h1 className="text-2xl font-bold leading-snug">
          การพัฒนาระบบแผนที่และเว็บประเมินความเสี่ยงอุบัติเหตุด้วย AI
          และแจ้งเตือนแบบเรียลไทม์
        </h1>
      </div>

      <div className="flex items-center justify-center p-8">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold">เข้าสู่ระบบผู้ดูแลระบบ</h2>

          <div>
            <label htmlFor="email" className="block mb-1 text-sm">อีเมล</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="password" className="block mb-1 text-sm">รหัสผ่าน</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {error && (
            <p role="alert" className="text-red-600 text-sm">{error}</p>
          )}

          <button
            type="submit"
            className="w-full bg-[#0b2239] text-white rounded-lg py-2 hover:opacity-90"
          >
            เข้าสู่ระบบ
          </button>
        </form>
      </div>
    </div>
  )
}