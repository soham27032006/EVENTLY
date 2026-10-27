import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  // The login pages send the user back to `from` after signing in.
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />
  return <>{children}</>
}
