import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function QuickLinks() {
  const { pathname } = useLocation()
  const { session, role } = useAuth()

  if (!session || ['/', '/login', '/signup'].includes(pathname)) return null

  const link = 'rounded-full px-3 py-1.5 hover:bg-gray-100'

  return (
    <nav className="fixed bottom-3 left-1/2 z-50 flex max-w-[95vw] -translate-x-1/2 flex-wrap justify-center gap-1 rounded-3xl border bg-white/95 px-2 py-1 text-sm shadow-lg">
      <Link to="/report" className={link}>Report</Link>
      <Link to="/plumber" className={link}>For plumbers</Link>
      {role === 'plumber' && <Link to="/plumber/jobs" className={link}>My jobs</Link>}
      {role === 'admin' && <Link to="/admin" className={link}>Admin</Link>}
      {role === 'admin' && <Link to="/admin/safety" className={link}>Safety</Link>}
    </nav>
  )
}