import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Stats from './Stats'

const reports = [
  { id: 1, status: 'pending', severity: 'high' },
  { id: 2, status: 'approved', severity: 'medium' },
  { id: 3, status: 'approved', severity: 'medium' },
  { id: 4, status: 'approved', severity: 'low' },
  { id: 5, status: 'rejected', severity: 'low' },
  { id: 6, status: 'rejected', severity: 'low' },
]

const card = (label) => screen.getByText(label).parentElement

describe('Stats', () => {
  it('แสดงหัวข้อหน้า', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByText('สถิติรายงานเหตุการณ์')).toBeInTheDocument()
  })

  it('นับจำนวนรายงานตามสถานะถูกต้อง', () => {
    render(<Stats reports={reports} />)
    expect(card('รายงานทั้งหมด')).toHaveTextContent('6')
    expect(card('รออนุมัติ')).toHaveTextContent('1')
    expect(card('อนุมัติแล้ว')).toHaveTextContent('3')
    expect(card('ปฏิเสธ')).toHaveTextContent('2')
  })

  it('นับจำนวนตามระดับความรุนแรงถูกต้อง', () => {
    render(<Stats reports={reports} />)
    expect(card('รุนแรง')).toHaveTextContent('1 รายการ')
    expect(card('ปานกลาง')).toHaveTextContent('2 รายการ')
    expect(card('เล็กน้อย')).toHaveTextContent('3 รายการ')
  })

  it('สรุปความพร้อมของข้อมูลแสดงอนุมัติแล้ว 3 จาก 6', () => {
    render(<Stats reports={reports} />)
    expect(screen.getByText(/มีรายงานที่อนุมัติแล้ว/)).toHaveTextContent(/3.*6/)
  })

  it('แสดง 0 ทั้งหมดเมื่อไม่ส่งรายงาน', () => {
    render(<Stats />)
    expect(card('รายงานทั้งหมด')).toHaveTextContent('0')
    expect(card('อนุมัติแล้ว')).toHaveTextContent('0')
    expect(card('รุนแรง')).toHaveTextContent('0 รายการ')
  })
})