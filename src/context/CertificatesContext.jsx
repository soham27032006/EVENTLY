import { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react'
import { useAuth } from './AuthContext'
import { useRegistrations } from './RegistrationsContext'
import { decodeCertificate } from '../utils/certificate'

// Certificates a student imported on their own device (from a verify link or QR).
// Stored in 'evently-certificates' as { ownerEmail, cid, payload, importedAt (ISO) }.
// The raw payload is kept and re-validated on every load, so only payloads that
// pass decodeCertificate and belong to ownerEmail ever reach the Passport.
const CertificatesContext = createContext({
  certificates: [],
  hasCertificate: () => false,
  importCertificate: () => ({ ok: false, reason: 'signed-out' }),
})

const isValidEntry = (e) => {
  const d = decodeCertificate(e?.payload)
  return d.ok && d.cert.cid === e.cid && d.cert.email === String(e.ownerEmail ?? '').toLowerCase()
}

export function CertificatesProvider({ children }) {
  const { user } = useAuth()
  const [entries, setEntries] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('evently-certificates'))
      return Array.isArray(stored) ? stored.filter(isValidEntry) : []
    } catch {
      return []
    }
  })
  // Mirror of state so a double click can't import twice.
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  useEffect(() => {
    try {
      localStorage.setItem('evently-certificates', JSON.stringify(entries))
    } catch {
      console.warn('Could not persist certificates: storage full.')
    }
  }, [entries])

  // Scoped by role and email so another account on this browser sees nothing.
  const ownerEmail = user?.role === 'student' ? String(user.email ?? '').trim().toLowerCase() : null

  const certificates = useMemo(
    () =>
      ownerEmail
        ? entries
            .filter(e => e.ownerEmail === ownerEmail)
            .map(e => ({ ...decodeCertificate(e.payload).cert, payload: e.payload, importedAt: e.importedAt }))
            .sort((a, b) => a.checkedInAt - b.checkedInAt)
        : [],
    [entries, ownerEmail],
  )

  // An imported certificate is the attendee's proof of attendance: mark their
  // registration for that event attended (also backfills earlier imports).
  const { registrations, markAttended } = useRegistrations()
  useEffect(() => {
    registrations
      .filter(r => !r.attended && r.userRole === 'student' && r.userEmail === ownerEmail &&
        certificates.some(c => c.eventId === r.eventId))
      .forEach(r => markAttended(r.id))
  }, [registrations, certificates, ownerEmail])

  const hasCertificate = (cid) =>
    !!ownerEmail && entriesRef.current.some(e => e.ownerEmail === ownerEmail && e.cid === cid)

  // replace: used by the issuer sync so a re-issued award (same cid, new
  // payload) updates the passport entry instead of being skipped.
  const importCertificate = (payload, { replace = false } = {}) => {
    if (!user) return { ok: false, reason: 'signed-out' }
    if (!ownerEmail) return { ok: false, reason: 'organiser' }
    const decoded = decodeCertificate(payload)
    if (!decoded.ok) return { ok: false, reason: decoded.reason }
    const { cert } = decoded
    if (cert.email !== ownerEmail) return { ok: false, reason: 'email-mismatch', email: cert.email }
    const text = String(payload).trim()
    if (hasCertificate(cert.cid)) {
      const mine = (e) => e.ownerEmail === ownerEmail && e.cid === cert.cid
      if (replace && cert.type === 'award' && entriesRef.current.some(e => mine(e) && e.payload !== text)) {
        const swap = (list) => list.map(e => (mine(e) ? { ...e, payload: text } : e))
        entriesRef.current = swap(entriesRef.current)
        setEntries(swap)
      }
      return { ok: true, cert, already: true }
    }
    const entry = { ownerEmail, cid: cert.cid, payload: text, importedAt: new Date().toISOString() }
    entriesRef.current = [...entriesRef.current, entry]
    setEntries(prev =>
      prev.some(e => e.ownerEmail === ownerEmail && e.cid === cert.cid) ? prev : [...prev, entry]
    )
    return { ok: true, cert, already: false }
  }

  // ponytail: certificates issued by an organiser in this same browser show up
  // automatically (also live from another tab). importCertificate still checks
  // the payload and the email match. Other devices need a backend.
  useEffect(() => {
    if (!ownerEmail) return
    const sync = () => {
      try {
        const issued = JSON.parse(localStorage.getItem('evently-issued-certificates'))
        if (Array.isArray(issued)) issued.forEach(e => importCertificate(e?.payload, { replace: true }))
      } catch { /* ignore malformed storage */ }
    }
    sync()
    const onStorage = (e) => { if (e.key === 'evently-issued-certificates') sync() }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [ownerEmail])

  return (
    <CertificatesContext.Provider value={{ certificates, hasCertificate, importCertificate }}>
      {children}
    </CertificatesContext.Provider>
  )
}

export function useCertificates() {
  return useContext(CertificatesContext)
}
