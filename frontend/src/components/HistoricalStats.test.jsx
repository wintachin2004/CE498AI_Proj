import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import HistoricalStats from './HistoricalStats'

const data = {
  isSample: false,
  injured: 50,
  deaths: 5,
  provinceCount: 3,
  byHour: [{ label: '08', value: 7 }, { label: '09', value: 3 }],
  byWeekday: [{ label: 'จ.', value: 10 }],
  byWeather: [{ name: 'ฝนตก', value: 10, color: '#0ea5e9' }],
  topProvinces: [
    { name: 'จังหวัด ก', value: 6 },
    { name: 'จังหวัด ข', value: 4 },
  ],
}

describe('HistoricalStats', () => {
  it('แสดงหัวข้อและป้ายข้อมูลตัวอย่างเมื่อใช้ข้อมูล sample', () => {
    render(<HistoricalStats />)
    expect(screen.getByText('สถิติอุบัติเหตุย้อนหลัง')).toBeInTheDocument()
    expect(screen.getByText('ข้อมูลตัวอย่าง')).toBeInTheDocument()
  })

  it('ไม่แสดงป้ายตัวอย่างเมื่อเป็นข้อมูลจริง', () => {
    render(<HistoricalStats data={data} />)
    expect(screen.queryByText('ข้อมูลตัวอย่าง')).not.toBeInTheDocument()
  })

  it('คำนวณยอดรวมจากข้อมูลรายชั่วโมง และแสดงผู้บาดเจ็บ/เสียชีวิต/จังหวัด', () => {
    render(<HistoricalStats data={data} />)
    expect(screen.getByTestId('hist-total')).toHaveTextContent('10')
    expect(screen.getByTestId('hist-injured')).toHaveTextContent('50')
    expect(screen.getByTestId('hist-deaths')).toHaveTextContent('5')
    expect(screen.getByTestId('hist-provinces')).toHaveTextContent('3')
  })

  it('แสดงอันดับจังหวัดตามลำดับ', () => {
    render(<HistoricalStats data={data} />)
    expect(screen.getByText(/1\. จังหวัด ก/)).toBeInTheDocument()
    expect(screen.getByText(/2\. จังหวัด ข/)).toBeInTheDocument()
  })
})