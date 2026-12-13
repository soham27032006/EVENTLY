import { createContext, useContext, useState, useEffect } from 'react'
import { EVENTS } from '../data/events'
import { isRegistrationClosed } from '../utils/eventDate'

const EventsContext = createContext({
  events: EVENTS,
  orgEvents: [],
  addEvent: () => EVENTS[0],
  updateEvent: () => {},
  deleteEvent: () => {},
  getEventsByOrganiser: () => [],
})

export function EventsProvider({ children }) {
  const [orgEvents, setOrgEvents] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('evently-org-events'))
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('evently-org-events', JSON.stringify(orgEvents))
    } catch {
      // Quota hit (usually a huge base64 cover). Save the events without their
      // inline covers rather than losing the events themselves.
      try {
        localStorage.setItem(
          'evently-org-events',
          JSON.stringify(orgEvents.map(e => ({ ...e, coverPhoto: '', photos: [] }))),
        )
      } catch {
        console.warn('Could not persist org events: storage full.')
      }
    }
  }, [orgEvents])

  // Pick up events created in another tab without a reload.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== 'evently-org-events') return
      try {
        const next = JSON.parse(e.newValue)
        if (Array.isArray(next)) setOrgEvents(next)
      } catch { /* ignore malformed value */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const events = [...EVENTS, ...orgEvents]

  const addEvent = (data) => {
    // Caller may pass its own id (the create form derives the slug from it), so
    // keep it — generating a second id here made the redirect 404.
    const newEvent = {
      ...data,
      id: data.id ?? `org-${Date.now()}`,
    }
    setOrgEvents(prev => [...prev, newEvent])
    return newEvent
  }

  const updateEvent = (id, updates) => {
    setOrgEvents(prev =>
      prev.map(e => (e.id === id ? { ...e, ...updates } : e))
    )
  }

  const deleteEvent = (id) => {
    setOrgEvents(prev => prev.filter(e => e.id !== id))
  }

  const incrementRegistered = (id) => {
    setOrgEvents(prev =>
      prev.map(e => {
        if (e.id !== id || isRegistrationClosed(e)) return e
        const registered = (e.registered ?? 0) + 1
        // Reaching capacity closes registration everywhere that gates on status === 'full'.
        return { ...e, registered, ...(registered >= e.capacity && e.status !== 'cancelled' ? { status: 'full' } : {}) }
      })
    )
  }

  const getEventsByOrganiser = (email) =>
    orgEvents.filter(e => e.createdByEmail === email)

  return (
    <EventsContext.Provider value={{ events, orgEvents, addEvent, updateEvent, deleteEvent, incrementRegistered, getEventsByOrganiser }}>
      {children}
    </EventsContext.Provider>
  )
}

export function useEvents() {
  return useContext(EventsContext)
}
