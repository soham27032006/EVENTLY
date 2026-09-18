import { createContext, useContext, useState, useEffect } from 'react'
import { getSession, setSession, clearSession } from '../services/session.js'
import { users } from '../mock/users.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  useEffect(() => {
    const session = getSession()
    if (session) {
      const found = users.find((u) => u.id === session.userId)
      if (found) setUser(found)
    }
  }, [])

  function login(userId) {
    const found = users.find((u) => u.id === userId)
    if (!found) return
    setSession({ userId: found.id, role: found.role })
    setUser(found)
  }

  function logout() {
    clearSession()
    setUser(null)
  }

  // switchRole is a demo affordance — swaps to the first user of the opposite role
  // without a real login flow; never ship this in production
  function switchRole() {
    if (!user) return
    const targetRole = user.role === 'student' ? 'organizer' : 'student'
    const target = users.find((u) => u.role === targetRole)
    if (target) {
      setSession({ userId: target.id, role: target.role })
      setUser(target)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isLoggedIn: !!user,
        login,
        logout,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
