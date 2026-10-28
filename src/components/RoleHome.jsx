import { lazy } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Loaded on demand; the Suspense boundary inside Layout covers it.
const Landing = lazy(() => import('../pages/Landing'))

// Organisers' home is their dashboard. Redirecting (instead of rendering it at
// '/') keeps one dashboard URL, so "Back to dashboard" and post-delete
// navigate('/') calls land there and "My Events" is the active nav item.
export default function RoleHome() {
  const { user } = useAuth()
  if (user?.role === 'organiser') return <Navigate to="/org/events" replace />
  return <Landing />
}
