import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/AppLayout'
import Home from './pages/Home'
import Auth from './pages/Auth'
import Report from './pages/Report'
import RequestDetail from './pages/RequestDetail'
import PlumberDashboard from './pages/PlumberDashboard'
import PlumberJobs from './pages/PlumberJobs'
import Admin from './pages/Admin'
import AdminSafety from './pages/AdminSafety'

function HomeRoute() {
  const navigate = useNavigate()
  const { session } = useAuth()

  return (
    <Home
      signedIn={!!session}
      onReport={() => navigate(session ? '/report' : '/signup')}
      onLogin={() => navigate('/login')}
      onSignup={() => navigate('/signup')}
    />
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/login" element={<Auth key="login" initialMode="login" />} />
          <Route path="/signup" element={<Auth key="signup" initialMode="signup" />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/report" element={<Report />} />
            <Route path="/request/:id" element={<RequestDetail />} />
            <Route path="/plumber" element={<PlumberDashboard />} />
            <Route path="/plumber/jobs" element={<PlumberJobs />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/safety"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminSafety />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}