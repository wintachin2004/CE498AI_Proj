import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Login from './Login'

test('แสดงช่องอีเมล รหัสผ่าน และปุ่มเข้าสู่ระบบ', () => {
  render(<Login />)
  expect(screen.getByLabelText('อีเมล')).toBeInTheDocument()
  expect(screen.getByLabelText('รหัสผ่าน')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeInTheDocument()
})

test('แสดงข้อความเตือนเมื่อยังไม่กรอกข้อมูล', async () => {
  const user = userEvent.setup()
  const onLogin = vi.fn()
  render(<Login onLogin={onLogin} />)

  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

  expect(screen.getByRole('alert')).toHaveTextContent('กรุณากรอกอีเมลและรหัสผ่าน')
  expect(onLogin).not.toHaveBeenCalled()
})

test('เรียก onLogin เมื่อกรอกครบ', async () => {
  const user = userEvent.setup()
  const onLogin = vi.fn()
  render(<Login onLogin={onLogin} />)

  await user.type(screen.getByLabelText('อีเมล'), 'admin@test.com')
  await user.type(screen.getByLabelText('รหัสผ่าน'), 'password1234')
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

  expect(onLogin).toHaveBeenCalledWith({ email: 'admin@test.com', password: 'password1234' })
})

test('แจ้งจำนวนครั้งที่เหลือเมื่อล็อกอินผิด', async () => {
  const user = userEvent.setup()
  const onLogin = vi.fn().mockResolvedValue(false)
  render(<Login onLogin={onLogin} />)

  await user.type(screen.getByLabelText('อีเมล'), 'admin@test.com')
  await user.type(screen.getByLabelText('รหัสผ่าน'), 'wrongpass123')
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('เหลือโอกาสลองอีก 2 ครั้ง')
})

test('แจ้งเตือนเมื่อรหัสผ่านสั้นกว่า 8 ตัว', async () => {
  const user = userEvent.setup()
  const onLogin = vi.fn()
  render(<Login onLogin={onLogin} />)

  await user.type(screen.getByLabelText('อีเมล'), 'admin@test.com')
  await user.type(screen.getByLabelText('รหัสผ่าน'), '1234')
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

  expect(screen.getByRole('alert')).toHaveTextContent('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
  expect(onLogin).not.toHaveBeenCalled()
})