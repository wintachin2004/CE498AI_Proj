import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Layout from './Layout'

test('แสดงเมนูรายงานเหตุและเนื้อหาข้างใน', () => {
  render(<Layout><p>เนื้อหา</p></Layout>)
  expect(screen.getByRole('button', { name: 'รายงานเหตุ' })).toBeInTheDocument()
  expect(screen.getByText('เนื้อหา')).toBeInTheDocument()
})

test('กดออกจากระบบแล้วเรียก onLogout', async () => {
  const user = userEvent.setup()
  const onLogout = vi.fn()
  render(<Layout onLogout={onLogout}><p>x</p></Layout>)

  await user.click(screen.getByRole('button', { name: 'ออกจากระบบ' }))

  expect(onLogout).toHaveBeenCalledTimes(1)
})