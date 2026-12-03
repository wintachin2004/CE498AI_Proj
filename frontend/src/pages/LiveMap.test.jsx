import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import LiveMap from './LiveMap'

// Leaflet ทำงานใน jsdom ไม่ได้ จึง mock react-leaflet เป็น div ธรรมดา
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  CircleMarker: ({ children }) => <div data-testid="marker">{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
}))

const makeReport = (overrides = {}) => ({
  id: 1,
  name: 'อุบัติเหตุทดสอบ',
  status: 'approved',
  lat: 13.75,
  lng: 100.5,
  severity: 'high',
  date: '2026-12-01',
  time: '10:00',
  location_name: 'ถนนทดสอบ',
  ...overrides,
})

describe('LiveMap', () => {
  it('แสดงหัวข้อและแผนที่', () => {
    render(<LiveMap reports={[makeReport()]} />)
    expect(screen.getByText('แผนที่เหตุการณ์')).toBeInTheDocument()
    expect(screen.getByTestId('map')).toBeInTheDocument()
  })

  it('แสดงเฉพาะรายงานที่อนุมัติแล้ว', () => {
    const reports = [
      makeReport({ id: 1 }),
      makeReport({ id: 2 }),
      makeReport({ id: 3, status: 'pending' }),
    ]
    render(<LiveMap reports={reports} />)
    expect(screen.getAllByTestId('marker')).toHaveLength(2)
    expect(screen.getByText(/2 รายการ/)).toBeInTheDocument()
  })

  it('ไม่แสดงรายงานที่ไม่มีพิกัด', () => {
    const reports = [
      makeReport({ id: 1 }),
      makeReport({ id: 2, lat: undefined }),
      makeReport({ id: 3, lng: '100.5' }), 
    ]
    render(<LiveMap reports={reports} />)
    expect(screen.getAllByTestId('marker')).toHaveLength(1)
    expect(screen.getByText(/1 รายการ/)).toBeInTheDocument()
  })

  it('แสดง 0 รายการเมื่อไม่มีรายงานที่อนุมัติ', () => {
    render(<LiveMap reports={[makeReport({ status: 'pending' })]} />)
    expect(screen.queryAllByTestId('marker')).toHaveLength(0)
    expect(screen.getByText(/0 รายการ/)).toBeInTheDocument()
  })

  it('แสดงรายละเอียดใน popup', () => {
    render(<LiveMap reports={[makeReport()]} />)
    expect(screen.getByText('อุบัติเหตุทดสอบ')).toBeInTheDocument()
    expect(screen.getByText(/ถนนทดสอบ/)).toBeInTheDocument()
  })
})