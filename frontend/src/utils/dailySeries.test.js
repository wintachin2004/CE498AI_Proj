import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { buildDailySeries } from './dailySeries'

const r = (date) => ({ date })

describe('buildDailySeries', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-10T05:00:00Z')) // 12:00 ไทย
  })
  afterEach(() => vi.useRealTimers())

  it('วันนี้: แท่งเดียว ค่า 0 ถ้าไม่มีรายงาน', () => {
    expect(buildDailySeries([], 'today')).toEqual([{ label: '10 ธ.ค.', value: 0 }])
  })

  it('7 วัน: ครบ 7 แท่ง เติม 0 ให้วันที่ว่าง', () => {
    const out = buildDailySeries([r('2026-12-10')], '7d')
    expect(out).toHaveLength(7)
    expect(out[0].label).toBe('4 ธ.ค.')
    expect(out[6]).toEqual({ label: '10 ธ.ค.', value: 1 })
    expect(out.slice(0, 6).every((d) => d.value === 0)).toBe(true)
  })

  it('ทั้งหมด ช่วงสั้น: รายวัน', () => {
    const out = buildDailySeries([r('2026-11-26'), r('2026-11-27'), r('2026-11-27')], 'all')
    expect(out).toEqual([
      { label: '26 พ.ย.', value: 1 },
      { label: '27 พ.ย.', value: 2 },
    ])
  })

  it('ทั้งหมด ช่วงยาว: รวมเป็นรายเดือนพร้อมปี', () => {
    const out = buildDailySeries([r('2025-10-18'), r('2026-11-27')], 'all')
    expect(out).toHaveLength(14)
    expect(out[0]).toEqual({ label: 'ต.ค. 2025', value: 1 })
    expect(out[13]).toEqual({ label: 'พ.ย. 2026', value: 1 })
  })

  it('ทั้งหมด ไม่มีข้อมูล: คืนอาร์เรย์ว่าง', () => {
    expect(buildDailySeries([], 'all')).toEqual([])
  })
})