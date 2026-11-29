import { useState } from 'react'
import Home from './pages/Home'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

export default function App() {
  const [page, setPage] = useState('home')

  if (page === 'login') return <Login onLogin={() => setPage('dashboard')} />
  if (page === 'dashboard') return <Dashboard onLogout={() => setPage('home')} />
  return <Home onGoLogin={() => setPage('login')} />
}