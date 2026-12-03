import { useEffect, useState } from 'react'

const MAX_ATTEMPTS = 3
const COOLDOWN_SECONDS = 15
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

function JigsawKeyGraphic() {
  return (
    <svg
      viewBox="0 0 280 210"
      fill="none"
      aria-hidden="true"
      className="w-52 sm:w-60 h-auto text-sky-200/80 drop-shadow-sm"
    >
      <path
        d="M18 178L76 132C82 127 89 131 89 139C89 146 98 150 104 145L156 103C162 98 169 102 169 110C169 117 178 121 184 116L258 56"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="9 7"
        className="text-cyan-200/45"
      />
      <path
        d="M84 54C56.3858 54 34 76.3858 34 104C34 131.614 56.3858 154 84 154C97.8 154 110.2 148.4 119.2 139.4C114.4 134.6 114.4 126.8 119.2 122C124 117.2 131.8 117.2 136.6 122C141.4 115.8 144 108.2 144 100C144 72.3858 121.614 54 84 54Z"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-sky-400/15"
      />
      <circle
        cx="79"
        cy="104"
        r="16"
        stroke="currentColor"
        strokeWidth="6"
        className="fill-sky-950/35"
      />
      <path
        d="M144 104H176C180.8 99.2 188.6 99.2 193.4 104H232V124H216V138H198V124H184V138H166V118H144"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-cyan-300/15"
      />
    </svg>
  )
}

function MailSmallIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="w-9 h-7 text-sky-700/95 shrink-0"
    >
      <rect
        x="2.5"
        y="4"
        width="15"
        height="12"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M3.5 5.5L10 10.5L16.5 5.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function KeySmallIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="w-9 h-7 text-sky-700/85 shrink-0"
    >
      <circle
        cx="6.8"
        cy="11.2"
        r="3.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M10.1 9.5L17 4.5M14.5 6.3L16.3 8.1M12.5 7.8L14 9.3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function AdminUserBadgeIcon() {
  return (
    <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-sky-100 border border-sky-200/90 text-sky-700 shrink-0">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="w-8 h-8">
        <circle cx="12" cy="8.5" r="3.6" stroke="currentColor" strokeWidth="1.9" />
        <path
          d="M5.5 19C6.8 16.3 9.2 14.8 12 14.8C14.8 14.8 17.2 16.3 18.5 19"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

export default function Login({ onLogin, onBackHome }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (cooldownLeft <= 0) return
    const timer = setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownLeft])

  const handleKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || cooldownLeft > 0) return

    const cleanEmail = email.trim()
    if (!cleanEmail || !password) {
      setError('กรุณากรอกอีเมลและรหัสผ่าน')
      return
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('กรุณากรอกอีเมลให้ถูกต้อง')
      return
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`)
      return
    }

    setError('')
    setIsSubmitting(true)
    try {
      const result = await onLogin?.({ email: cleanEmail, password })
      if (result === false) {
        const nextAttempts = failedAttempts + 1
        setFailedAttempts(nextAttempts)
        if (nextAttempts >= MAX_ATTEMPTS) {
          setCooldownLeft(COOLDOWN_SECONDS)
          setFailedAttempts(0)
          setError(`กรอกผิดเกินกำหนด กรุณารอ ${COOLDOWN_SECONDS} วินาทีแล้วลองใหม่`)
        } else {
          setError(
            `อีเมลหรือรหัสผ่านไม่ถูกต้อง (เหลือโอกาสลองอีก ${MAX_ATTEMPTS - nextAttempts} ครั้ง)`
          )
        }
        return
      }
      setFailedAttempts(0)
    } catch (err) {
      setError(err?.message || 'ไม่สามารถเข้าสู่ระบบได้ในขณะนี้')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isLocked = isSubmitting || cooldownLeft > 0

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-sky-100/100">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#081f3d] via-[#0e3a73] to-[#0284c7] text-white flex flex-col justify-between p-10 md:p-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-400/20" />
        <div className="pointer-events-none absolute -left-24 bottom-10 h-64 w-64 rounded-full bg-cyan-300/15" />
        <div className="pointer-events-none absolute right-14 -bottom-24 h-56 w-56 rounded-full bg-blue-950/40" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full bg-white/16 px-4 py-2 text-lg font-semibold tracking-wide text-sky-200">
            ระบบผู้ดูแลระบบ · AI Road Risk
          </span>
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-lg font-medium text-white hover:bg-white/20 transition"
            >
              กลับหน้าหลัก
            </button>
          )}
        </div>

        <div className="relative z-10 my-auto py-8 max-w-md space-y-5">
          <JigsawKeyGraphic />
          <h1 className="text-2xl md:text-3xl font-bold leading-snug">
            การพัฒนาระบบแผนที่และเว็บประเมินความเสี่ยงอุบัติเหตุด้วย AI
            และแจ้งเตือนแบบเรียลไทม์
          </h1>
          <p className="text-lg md:text-xl text-sky-100/90 leading-relaxed">
            ศูนย์กลางสำหรับผู้ดูแลระบบในการตรวจสอบรายงานอุบัติเหตุ
            วิเคราะห์สถิติย้อนหลัง และบริหารจัดการจุดเสี่ยงบนเส้นทาง
          </p>
        </div>

        <div className="relative z-10 h-2" />
      </div>

      <div className="relative flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
        <svg
          viewBox="0 0 420 260"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto w-full max-w-md text-sky-300/45"
        >
          <path
            d="M16 226L118 148C125 143 133 148 133 156C133 164 143 168 150 162L244 88C251 83 259 88 259 96C259 104 269 108 276 102L404 2"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 7"
          />
        </svg>

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ width: '100%', maxWidth: '640px' }}
           className="relative z-10 rounded-2xl bg-white p-8 sm:p-10 shadow-sm border border-sky-100 space-y-6"
        >
          <div className="space-y-2.5">
            <AdminUserBadgeIcon />
            <div className="space-y-1">
              <span className="text-lg font-semibold uppercase tracking-wider text-sky-800">
                Admin Sign In
              </span>
              <h2 className="text-2xl font-bold text-slate-700">
                เข้าสู่ระบบผู้ดูแลระบบ
              </h2>
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block mb-3 text-lg font-medium text-slate-800"
            >
              อีเมล
            </label>
            <div className="flex items-center gap-5 rounded-lg border border-sky-200/80 bg-sky-50/60 px-3 py-5 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 transition">
              <MailSmallIcon />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyUp={handleKeyEvent}
                disabled={isLocked}
                autoComplete="username"
                placeholder="admin@gmail.com"
                className="w-full bg-transparent text-lg text-slate-900 placeholder:text-slate-400 disabled:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block mb-1.5 text-lg font-medium text-slate-800"
            >
              รหัสผ่าน
            </label>
            <div className="flex items-center gap-5 rounded-lg border border-sky-300/90 bg-sky-50/60 px-4 py-5 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 transition">
              <KeySmallIcon />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={handleKeyEvent}
                disabled={isLocked}
                autoComplete="current-password"
                placeholder="••••••••••••••"
                className="w-full bg-transparent text-lg text-slate-900 placeholder:text-slate-400 disabled:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLocked}
                className="shrink-0 text-xs font-medium text-sky-700 hover:text-sky-900 disabled:text-slate-400 px-1 py-0.5"
              >
                {showPassword ? 'ซ่อน' : 'แสดง'}
              </button>
            </div>
          </div>

          {capsLockOn && (
            <p
              role="status"
              className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-1.5 text-amber-800 text-lg"
            >
              เปิด Caps Lock อยู่
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-red-700 text-sm"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLocked}
            className="w-full bg-gradient-to-r from-[#0c2d57] to-[#0284c7] text-white text-lg font-semibold rounded-lg py-3.5 shadow-sm hover:opacity-100 disabled:opacity-70 transition"
          >
            {cooldownLeft > 0
              ? `รอ ${cooldownLeft} วินาที`
              : isSubmitting
                ? 'กำลังเข้าสู่ระบบ...'
                : 'เข้าสู่ระบบ'}
          </button>

          <p className="pt-4 text-center text-lg text-slate-500">
            สำหรับผู้ดูแลระบบที่ได้รับสิทธิ์เท่านั้น
          </p>
        </form>
      </div>
    </div>
  )
}