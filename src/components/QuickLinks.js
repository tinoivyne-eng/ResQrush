import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function QuickLinks() {
  const { pathname } = useLocation()
  const { session, role } = useAuth()

  if (!session || ['/', '/login', '/signup'].includes(pathname)) return null

  const item = (to, label) => (
    <Link
      key={to}
      to={to}
      className={`rounded-full px-3.5 py-1.5 transition ${
        pathname === to ? 'bg-signal font-semibold text-abyss' : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      {label}
    </Link>
  )

  return (
    <nav className="fixed bottom-3 left-1/2 z-50 flex max-w-[95vw] -translate-x-1/2 flex-wrap justify-center gap-1 rounded-3xl border border-gray-300/70 bg-white/80 px-2 py-1.5 text-sm shadow-lg backdrop-blur-md">
      {item('/report', 'Report')}
      {item('/plumber', 'For plumbers')}
      {role === 'plumber' && item('/plumber/jobs', 'My jobs')}
      {role === 'admin' && item('/admin', 'Admin')}
      {role === 'admin' && item('/admin/safety', 'Safety')}
    </nav>
  )
}