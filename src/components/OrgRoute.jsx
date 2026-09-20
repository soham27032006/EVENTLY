import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function OrgRoute({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'organiser') return <Navigate to="/" replace />
  return <>{children}</>
}
