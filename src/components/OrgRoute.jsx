import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function OrgRoute({ children }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (!user) return <Navigate to="/login/organiser" replace state={{ from: pathname + search + hash }} />
  if (user.role !== 'organiser') return <Navigate to="/" replace />
  return <>{children}</>
}
