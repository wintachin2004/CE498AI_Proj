import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UserManagement from './UserManagement'

const row = (name) => within(screen.getByText(name).closest('tr'))

describe('UserManagement', () => {
  afterEach(() => vi.restoreAllMocks())

  it('แสดงผู้ใช้ครบ 3 คน', () => {
    render(<UserManagement />)
    expect(screen.getByText('Test001')).toBeInTheDocument()
    expect(screen.getByText('Test002')).toBeInTheDocument()
    expect(screen.getByText('Test003')).toBeInTheDocument()
  })

  it('ค้นหาแล้วเหลือเฉพาะคนที่ตรง', async () => {
    const user = userEvent.setup()
    render(<UserManagement />)
    await user.type(screen.getByPlaceholderText('ค้นหาชื่อหรืออีเมล'), 'test002')
    expect(screen.getByText('Test002')).toBeInTheDocument()
    expect(screen.queryByText('Test001')).not.toBeInTheDocument()
  })

  it('กดระงับและยืนยันแล้วสถานะเปลี่ยน', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<UserManagement />)
    await user.click(row('Test001').getByRole('button', { name: 'ระงับบัญชี' }))
    expect(row('Test001').getByText('ถูกระงับ')).toBeInTheDocument()
  })

  it('กดยกเลิกแล้วสถานะไม่เปลี่ยน', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<UserManagement />)
    await user.click(row('Test001').getByRole('button', { name: 'ระงับบัญชี' }))
    expect(row('Test001').getByText('ใช้งานอยู่')).toBeInTheDocument()
  })

  it('ปลดระงับแล้วกลับมาใช้งานได้', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<UserManagement />)
    await user.click(row('Test003').getByRole('button', { name: 'ปลดระงับ' }))
    expect(row('Test003').getByText('ใช้งานอยู่')).toBeInTheDocument()
  })
})
