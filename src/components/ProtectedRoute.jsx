import { Navigate, useLocation, matchPath } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Browsing events is public; registering and everything else needs a session.
const PUBLIC_PATHS = ['/events', '/events/:slug']

// Pages only one role uses go straight to that role's login. Shared pages
// ('/', '/settings', unknown paths) keep the role chooser.
const STUDENT_PATHS = ['/registrations', '/activity', '/passport', '/events/:slug/register']

function loginPathFor(pathname) {
  if (pathname === '/org' || pathname.startsWith('/org/')) return '/login/organiser'
  if (STUDENT_PATHS.some(p => matchPath(p, pathname))) return '/login/student'
  return '/login'
}

export default function ProtectedRoute({ children }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (!user && PUBLIC_PATHS.some(p => matchPath(p, pathname))) return <>{children}</>
  // The login pages send the user back to `from` after signing in.
  if (!user) return <Navigate to={loginPathFor(pathname)} replace state={{ from: pathname + search + hash }} />
  return <>{children}</>
}
