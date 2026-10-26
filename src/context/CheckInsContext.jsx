import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { encodeCertificate, decodeCertificate, certificateId } from '../utils/certificate'

// Check-ins recorded by the organiser's scanning device. Record shape:
// { ticketCode, registrationId, eventId, eventTitle, eventDate, name, email,
//   checkedInAt (ISO string), method: 'qr' | 'manual' | 'legacy' }
// Certificates are issued here from these records (issueCertificate refuses
// anyone not checked in) and kept in 'evently-issued-certificates' as
// { cid, eventId, ticketCode, payload, issuedAt (ISO) }. See docs/certificates.md.
// The student's passport reads certificates they imported, not these check-ins.
// Data stays on the scanning device until a backend exists.
const CheckInsContext = createContext({
  checkIns: [],
  addCheckIn: () => ({ added: false, existing: null }),
  getCheckIn: () => null,
  isCheckedIn: () => false,
  getCheckInsForEvent: () => [],
  getCheckInsForEmail: () => [],
  issuedCertificates: [],
  getIssuedCertificate: () => null,
  issueCertificate: () => ({ ok: false, reason: 'not-checked-in' }),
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

  const [issuedCertificates, setIssuedCertificates] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('evently-issued-certificates'))
      // Keep only entries whose keys agree with their payload, so a lookup by
      // eventId+ticketCode can never return another attendee's certificate.
      return Array.isArray(stored)
        ? stored.filter(e => {
            const d = decodeCertificate(e?.payload)
            return d.ok && d.cert.cid === e.cid && certificateId(e.eventId, e.ticketCode) === e.cid
          })
        : []
    } catch {
      return []
    }
  })
  // Same mirror trick so "Issue to all" in one handler can't duplicate.
  const issuedRef = useRef(issuedCertificates)
  issuedRef.current = issuedCertificates

  useEffect(() => {
    try {
      localStorage.setItem('evently-checkins', JSON.stringify(checkIns))
    } catch {
      console.warn('Could not persist check-ins: storage full.')
    }
  }, [checkIns])

  useEffect(() => {
    try {
      localStorage.setItem('evently-issued-certificates', JSON.stringify(issuedCertificates))
    } catch {
      console.warn('Could not persist issued certificates: storage full.')
    }
  }, [issuedCertificates])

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

  const getIssuedCertificate = (eventId, ticketCode) =>
    issuedRef.current.find(c => keyOf(c.eventId, c.ticketCode) === keyOf(eventId, ticketCode)) ?? null

  // Re-issuing returns the stored certificate (same cid, same payload, same QR).
  const issueCertificate = (eventId, ticketCode, { category = '', issuerName = '' } = {}) => {
    const existing = getIssuedCertificate(eventId, ticketCode)
    if (existing) return { ok: true, record: existing, created: false }
    const ci = getCheckIn(eventId, ticketCode)
    if (!ci) return { ok: false, reason: 'not-checked-in' }
    const payload = encodeCertificate({
      eventId: ci.eventId,
      eventTitle: ci.eventTitle,
      eventDate: ci.eventDate,
      category,
      name: ci.name,
      email: ci.email,
      ticketCode: ci.ticketCode,
      checkedInAt: ci.checkedInAt,
      issuerName,
    })
    // A check-in missing name/email can't make a valid certificate.
    const decoded = decodeCertificate(payload)
    if (!decoded.ok) return { ok: false, reason: 'incomplete-record' }
    const record = { cid: decoded.cert.cid, eventId: ci.eventId, ticketCode: ci.ticketCode, payload, issuedAt: new Date().toISOString() }
    issuedRef.current = [record, ...issuedRef.current]
    setIssuedCertificates(prev =>
      prev.some(c => keyOf(c.eventId, c.ticketCode) === keyOf(record.eventId, record.ticketCode))
        ? prev
        : [record, ...prev]
    )
    return { ok: true, record, created: true }
  }

  return (
    <CheckInsContext.Provider
      value={{
        checkIns, addCheckIn, getCheckIn, isCheckedIn, getCheckInsForEvent, getCheckInsForEmail,
        issuedCertificates, getIssuedCertificate, issueCertificate,
      }}
    >
      {children}
    </CheckInsContext.Provider>
  )
}

export function useCheckIns() {
  return useContext(CheckInsContext)
}
