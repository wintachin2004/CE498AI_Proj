import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Stats from './Stats'

const reports = [
  { id: 1, status: 'pending', severity: 'high', date: '2020-01-01', time: '08:00', location_name: 'แยก A' },
  { id: 2, status: 'approved', severity: 'medium', date: '2020-01-01', time: '09:30', location_name: 'แยก A' },
  { id: 3, status: 'approved', severity: 'medium', date: '2020-01-02', time: '18:00', location_name: 'แยก B' },
  { id: 4, status: 'approved', severity: 'low', date: '2020-01-02', time: '18:45', location_name: 'แยก B' },
  { id: 5, status: 'rejected', severity: 'low', date: '2020-01-03', time: '22:10', location_name: 'แยก A' },
  { id: 6, status: 'rejected', severity: 'low', date: '2020-01-03', time: '23:00', location_name: 'แยก C' },
]

const cardText = (id) => screen.getByTestId(`card-${id}`)

describe('Stats', () => {
  it('แสดงหัวข้อหน้า', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByText('สถิติรายงานเหตุการณ์')).toBeInTheDocument()
  })

  it('นับจำนวนรายงานตามสถานะถูกต้อง', () => {
    render(<Stats reports={reports} />)
    expect(cardText('total')).toHaveTextContent('6')
    expect(cardText('pending')).toHaveTextContent('1')
    expect(cardText('approved')).toHaveTextContent('3')
    expect(cardText('rejected')).toHaveTextContent('2')
  })

  it('นับจำนวนตามระดับความรุนแรงถูกต้อง', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByTestId('sev-high')).toHaveTextContent('0 รายการ')
    expect(screen.getByTestId('sev-medium')).toHaveTextContent('2 รายการ')
    expect(screen.getByTestId('sev-low')).toHaveTextContent('1 รายการ')
  })

  it('จัดอันดับจุดที่มีรายงานมากสุด', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByText(/1\. แยก B/)).toBeInTheDocument()
    expect(screen.getByText(/2\. แยก A/)).toBeInTheDocument()
  })

  it('แสดง % ความพร้อมของข้อมูล (3 จาก 6 = 50%)', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByText('อนุมัติแล้ว 50%')).toBeInTheDocument()
  })

  it('กดกรอง "วันนี้" แล้วข้อมูลเก่าหายไป', async () => {
    const user = userEvent.setup()
    render(<Stats reports={reports} />)
    await user.click(screen.getByRole('button', { name: 'วันนี้' }))
    expect(cardText('total')).toHaveTextContent('0')
    expect(screen.getAllByText('ยังไม่มีข้อมูลในช่วงเวลานี้').length).toBeGreaterThan(0)
  })

  it('แสดง 0 ทั้งหมดเมื่อไม่ส่งรายงาน', () => {
    render(<Stats />)
    expect(cardText('total')).toHaveTextContent('0')
    expect(cardText('approved')).toHaveTextContent('0')
    expect(screen.getByText('อนุมัติแล้ว 0%')).toBeInTheDocument()
  })
})