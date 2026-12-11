import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import RiskZones from '../pages/RiskZones'

const zones = [
  { id: 1, name: 'แยกทดสอบ A', location_name: 'เขต X', risk_level: 'high',
    lat: 13.75, lng: 100.5, reason: '', is_active: true, updated_at: '2026-12-01 10:00' },
  { id: 2, name: 'แยกทดสอบ B', location_name: 'เขต Y', risk_level: 'low',
    lat: 13.8, lng: 100.6, reason: '', is_active: false, updated_at: '2026-12-01 11:00' },
]

describe('RiskZones', () => {
  it('แสดงรายการจุดเสี่ยงทั้งหมด', () => {
    render(<RiskZones initialZones={zones} />)
    expect(screen.getByText('แยกทดสอบ A')).toBeTruthy()
    expect(screen.getByText('แยกทดสอบ B')).toBeTruthy()
  })

  it('กดสถานะแล้วสลับเปิด/ปิดใช้งาน', () => {
    render(<RiskZones initialZones={zones} />)
    fireEvent.click(screen.getByRole('button', { name: 'เปิดใช้งาน' }))
    expect(screen.queryByRole('button', { name: 'เปิดใช้งาน' })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'ปิดใช้งาน' })).toHaveLength(2)
  })

  it('ลบจุดเสี่ยงได้', () => {
    render(<RiskZones initialZones={zones} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'ลบ' })[0])
    expect(screen.queryByText('แยกทดสอบ A')).toBeNull()
  })

  it('เพิ่มจุดเสี่ยงใหม่ได้', () => {
    render(<RiskZones initialZones={zones} />)
    fireEvent.click(screen.getByRole('button', { name: '+ เพิ่มจุดเสี่ยง' }))
    fireEvent.change(screen.getByPlaceholderText('เช่น แยกอโศก-เพชรบุรี'), {
      target: { value: 'จุดใหม่' },
    })
    fireEvent.change(screen.getByPlaceholderText('13.7563'), { target: { value: '13.7' } })
    fireEvent.change(screen.getByPlaceholderText('100.5018'), { target: { value: '100.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'บันทึก' }))
    expect(screen.getByText('จุดใหม่')).toBeTruthy()
  })
})