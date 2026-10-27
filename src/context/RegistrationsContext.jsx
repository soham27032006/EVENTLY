import { createContext, useContext, useState, useEffect } from 'react'

const RegistrationsContext = createContext({
  registrations: [],
  addRegistration: () => {},
  getUserRegistrations: () => [],
  markAttended: () => {},
})

export function RegistrationsProvider({ children }) {
  const [registrations, setRegistrations] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('evently-registrations'))
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('evently-registrations', JSON.stringify(registrations))
  }, [registrations])

  const addRegistration = (reg) => {
    const newReg = {
      ...reg,
      id: `reg-${Date.now()}`,
      registeredAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    }
    setRegistrations(prev => [newReg, ...prev])
    return newReg
  }

  const getUserRegistrations = (email, role) =>
    registrations.filter(r => r.userEmail === email && r.userRole === role)

  const markAttended = (id) => {
    setRegistrations(prev => prev.map(r => r.id === id ? { ...r, attended: true } : r))
  }

  return (
    <RegistrationsContext.Provider value={{ registrations, addRegistration, getUserRegistrations, markAttended }}>
      {children}
    </RegistrationsContext.Provider>
  )
}

export function useRegistrations() {
  return useContext(RegistrationsContext)
}
