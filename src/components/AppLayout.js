import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c3.2 4.3 6 7.4 6 11a6 6 0 1 1-12 0c0-3.6 2.8-6.7 6-11z" fill="#5AB8FF" />
      <path d="M9.3 14.2a2.8 2.8 0 0 0 2.2 2.6" stroke="#07151A" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export default function AppLayout() {
  const { profile, role, signOut } = useAuth()

  const items = [
    ['/report', 'Report'],
    ['/plumber', 'For plumbers'],
    ...(role === 'plumber' ? [['/plumber/jobs', 'My jobs']] : []),
    ...(role === 'admin'
      ? [['/admin', 'Plumbers'], ['/admin/safety', 'Safety library']]
      : []),
  ]

  const links = items.map(([to, label]) => (
    <NavLink
      key={to}
      to={to}
      end
      className={({ isActive }) =>
        `whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${
          isActive
            ? 'bg-signal font-semibold text-abyss'
            : 'text-gray-700 hover:bg-gray-100'
        }`
      }
    >
      {label}
    </NavLink>
  ))

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-abyss/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <Mark />
            <span className="font-display text-lg font-bold">ResQrush</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">{links}</nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-600 sm:inline">{profile?.full_name}</span>
            <button onClick={signOut} className="btn-ghost !px-4 !py-2">
              Log out
            </button>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-5 pb-3 md:hidden">{links}</nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}