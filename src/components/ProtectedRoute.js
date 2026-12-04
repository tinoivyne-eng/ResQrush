import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { session, role, loading } = useAuth()

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-gray-600">Loading…</div>
  }
  if (!session) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/" replace />

  return children
}