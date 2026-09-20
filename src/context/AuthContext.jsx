import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext({
  user: null,
  login: () => {},
  logout: () => {},
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('evently-session')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (user) {
      localStorage.setItem('evently-session', JSON.stringify(user))
      localStorage.setItem('evently-saved-email', user.email)
    } else {
      localStorage.removeItem('evently-session')
    }
  }, [user])

  const login = (u) => setUser(u)
  const logout = () => {
    setUser(null)
    localStorage.removeItem('evently-session')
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
