import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext({
  user: null,
  login: () => {},
  logout: () => {},
})

// Pages read user.name / user.email / user.role as strings, so anything else
// in storage (e.g. {} or 42) is treated as signed out instead of crashing.
const isValidSession = (u) =>
  !!u && typeof u === 'object' &&
  typeof u.name === 'string' && typeof u.email === 'string' &&
  (u.role === 'student' || u.role === 'organiser')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      // ponytail: session is per tab (sessionStorage) so one browser can run an
      // organiser tab and a student tab side by side while sharing event data in
      // localStorage. Real cross-device sharing needs a backend.
      const stored = JSON.parse(sessionStorage.getItem('evently-session'))
      return isValidSession(stored) ? stored : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (user) {
      sessionStorage.setItem('evently-session', JSON.stringify(user))
      localStorage.setItem('evently-saved-email', user.email)
    } else {
      sessionStorage.removeItem('evently-session')
    }
  }, [user])

  const login = (u) => setUser(u)
  const logout = () => {
    setUser(null)
    sessionStorage.removeItem('evently-session')
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

export function getSavedEmail() {
  try { return localStorage.getItem('evently-saved-email') ?? '' } catch { return '' }
}
