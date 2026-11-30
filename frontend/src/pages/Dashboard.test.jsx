import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dashboard from './Dashboard'

const fakeReports = [
  { id: 1, name: 'รถชนท้าย', date: '2026-11-27', time: '09:30', severity: 'medium', lat: 0, lng: 0, status: 'pending' },
  { id: 2, name: 'น้ำท่วมขัง', date: '2026-11-27', time: '10:00', severity: 'low', lat: 0, lng: 0, status: 'approved' },
]

test('แสดงรายการรายงานเหตุในตาราง', () => {
  render(<Dashboard initialReports={fakeReports} />)
  expect(screen.getByText('รถชนท้าย')).toBeInTheDocument()
  expect(screen.getByText('น้ำท่วมขัง')).toBeInTheDocument()
})

test('กดอนุมัติแล้วสถานะเปลี่ยนเป็นอนุมัติแล้ว', async () => {
  const user = userEvent.setup()
  render(<Dashboard initialReports={fakeReports} />)

  const row = screen.getByText('รถชนท้าย').closest('tr')
  await user.click(within(row).getByRole('button', { name: 'อนุมัติ' }))

  expect(within(row).getByText('อนุมัติแล้ว')).toBeInTheDocument()
  expect(within(row).queryByRole('button', { name: 'อนุมัติ' })).not.toBeInTheDocument()
})

test('กดปฏิเสธแล้วสถานะเปลี่ยนเป็นปฏิเสธ', async () => {
  const user = userEvent.setup()
  render(<Dashboard initialReports={fakeReports} />)

  const row = screen.getByText('รถชนท้าย').closest('tr')
  await user.click(within(row).getByRole('button', { name: 'ปฏิเสธ' }))

  expect(within(row).getByText('ปฏิเสธ')).toBeInTheDocument()
})

test('กดปุ่มกรองรออนุมัติแล้วเห็นเฉพาะรายงานที่รออนุมัติ', async () => {
  const user = userEvent.setup()
  render(<Dashboard initialReports={fakeReports} />)

  await user.click(screen.getByRole('button', { name: 'รออนุมัติ' }))

  expect(screen.getByText('รถชนท้าย')).toBeInTheDocument()
  expect(screen.queryByText('น้ำท่วมขัง')).not.toBeInTheDocument()
})