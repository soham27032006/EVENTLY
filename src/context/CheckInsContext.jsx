import { createContext, useContext, useState, useEffect, useRef } from 'react'

// Check-ins recorded by the organiser's scanning device. Record shape:
// { ticketCode, registrationId, eventId, eventTitle, eventDate, name, email,
//   checkedInAt (ISO string), method: 'qr' | 'manual' | 'legacy' }
// Later features read this: certificates via isCheckedIn(), the student activity
// passport via getCheckInsForEmail(). Data stays on the scanning device until a
// backend exists.
const CheckInsContext = createContext({
  checkIns: [],
  addCheckIn: () => ({ added: false, existing: null }),
  getCheckIn: () => null,
  isCheckedIn: () => false,
  getCheckInsForEvent: () => [],
  getCheckInsForEmail: () => [],
})

const keyOf = (eventId, ticketCode) => `${eventId}::${ticketCode}`

export function CheckInsProvider({ children }) {
  const [checkIns, setCheckIns] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('evently-checkins'))
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })
  // Mirror of state so two rapid scans in the same render can't both add.
  const checkInsRef = useRef(checkIns)
  checkInsRef.current = checkIns

  useEffect(() => {
    try {
      localStorage.setItem('evently-checkins', JSON.stringify(checkIns))
    } catch {
      console.warn('Could not persist check-ins: storage full.')
    }
  }, [checkIns])

  const getCheckIn = (eventId, ticketCode) =>
    checkInsRef.current.find(c => keyOf(c.eventId, c.ticketCode) === keyOf(eventId, ticketCode)) ?? null

  const addCheckIn = (record) => {
    const existing = getCheckIn(record.eventId, record.ticketCode)
    if (existing) return { added: false, existing }
    checkInsRef.current = [record, ...checkInsRef.current]
    setCheckIns(prev =>
      prev.some(c => keyOf(c.eventId, c.ticketCode) === keyOf(record.eventId, record.ticketCode))
        ? prev
        : [record, ...prev]
    )
    return { added: true, record }
  }

  const isCheckedIn = (eventId, ticketCode) => getCheckIn(eventId, ticketCode) !== null

  const getCheckInsForEvent = (eventId) => checkIns.filter(c => c.eventId === eventId)

  const getCheckInsForEmail = (email) => {
    const target = String(email ?? '').toLowerCase()
    return checkIns.filter(c => String(c.email ?? '').toLowerCase() === target)
  }

  return (
    <CheckInsContext.Provider value={{ checkIns, addCheckIn, getCheckIn, isCheckedIn, getCheckInsForEvent, getCheckInsForEmail }}>
      {children}
    </CheckInsContext.Provider>
  )
}

export function useCheckIns() {
  return useContext(CheckInsContext)
}
