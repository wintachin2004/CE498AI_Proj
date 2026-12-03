import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

test('เริ่มที่หน้า Home แล้วไปหน้า Login ได้', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบแอดมิน' }))

  expect(
    screen.getByRole('heading', { name: 'เข้าสู่ระบบผู้ดูแลระบบ' })
  ).toBeInTheDocument()
})

test('เข้าสู่ระบบแล้วไปหน้า Dashboard และออกจากระบบกลับ Home ได้', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบแอดมิน' }))
  await user.type(screen.getByLabelText('อีเมล'), 'admin@test.com')
  await user.type(screen.getByLabelText('รหัสผ่าน'), 'password1234')
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

  expect(
    screen.getByRole('heading', { name: 'แดชบอร์ดผู้ดูแลระบบ' })
  ).toBeInTheDocument()

  await user.click(screen.getAllByRole('button', { name: 'ออกจากระบบ' })[0])

  expect(
    screen.getByRole('button', { name: 'เข้าสู่ระบบแอดมิน' })
  ).toBeInTheDocument()
})