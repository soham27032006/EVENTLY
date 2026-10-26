import { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react'
import { useAuth } from './AuthContext'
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

  const hasCertificate = (cid) =>
    !!ownerEmail && entriesRef.current.some(e => e.ownerEmail === ownerEmail && e.cid === cid)

  const importCertificate = (payload) => {
    if (!user) return { ok: false, reason: 'signed-out' }
    if (!ownerEmail) return { ok: false, reason: 'organiser' }
    const decoded = decodeCertificate(payload)
    if (!decoded.ok) return { ok: false, reason: decoded.reason }
    const { cert } = decoded
    if (cert.email !== ownerEmail) return { ok: false, reason: 'email-mismatch', email: cert.email }
    if (hasCertificate(cert.cid)) return { ok: true, cert, already: true }
    const entry = { ownerEmail, cid: cert.cid, payload: String(payload).trim(), importedAt: new Date().toISOString() }
    entriesRef.current = [...entriesRef.current, entry]
    setEntries(prev =>
      prev.some(e => e.ownerEmail === ownerEmail && e.cid === cert.cid) ? prev : [...prev, entry]
    )
    return { ok: true, cert, already: false }
  }

  return (
    <CertificatesContext.Provider value={{ certificates, hasCertificate, importCertificate }}>
      {children}
    </CertificatesContext.Provider>
  )
}

export function useCertificates() {
  return useContext(CertificatesContext)
}
