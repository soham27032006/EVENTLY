import { Navigate, useLocation, matchPath } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Browsing events is public; registering and everything else needs a session.
const PUBLIC_PATHS = ['/events', '/events/:slug']

export default function ProtectedRoute({ children }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (!user && PUBLIC_PATHS.some(p => matchPath(p, pathname))) return <>{children}</>
  // The login pages send the user back to `from` after signing in.
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />
  return <>{children}</>
}
