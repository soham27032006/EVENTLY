import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { encodeCertificate, decodeCertificate, certificateId, awardCertificateId } from '../utils/certificate'

// Award records add type: 'award' (+ awardTitle, awardNote, designId). Records
// without `type` are attendance certificates. Custom designs uploaded by the
// organiser live in 'evently-certificate-designs' as
// { id, eventId, name, dataUrl, uploadedAt } and are referenced by id.
const DESIGNS_KEY = 'evently-certificate-designs'
const DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/
const isAward = (c) => c?.type === 'award'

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
  getAwardCertificate: () => null,
  issueAward: () => ({ ok: false, reason: 'not-checked-in' }),
  certificateDesigns: [],
  getDesign: () => null,
  getDesignsForEvent: () => [],
  addCertificateDesign: () => ({ ok: false, reason: 'storage-full' }),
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
            const award = d.ok && d.cert.type === 'award'
            return d.ok && d.cert.cid === e.cid && isAward(e) === award &&
              (award ? awardCertificateId : certificateId)(e.eventId, e.ticketCode) === e.cid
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
    issuedRef.current.find(c => !isAward(c) && keyOf(c.eventId, c.ticketCode) === keyOf(eventId, ticketCode)) ?? null

  const getAwardCertificate = (eventId, ticketCode) =>
    issuedRef.current.find(c => isAward(c) && keyOf(c.eventId, c.ticketCode) === keyOf(eventId, ticketCode)) ?? null

  // Re-issuing an award replaces the previous one (same cid, new payload); the
  // student's passport picks up the new payload through the storage sync.
  const issueAward = (eventId, ticketCode, { category = '', issuerName = '', awardTitle = '', awardNote = '', designId = '' } = {}) => {
    const ci = getCheckIn(eventId, ticketCode)
    if (!ci) return { ok: false, reason: 'not-checked-in' }
    if (!String(awardTitle).trim()) return { ok: false, reason: 'no-title' }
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
      awardTitle,
      awardNote,
      designId,
    })
    const decoded = decodeCertificate(payload)
    if (!decoded.ok) return { ok: false, reason: 'incomplete-record' }
    const record = {
      cid: decoded.cert.cid, eventId: ci.eventId, ticketCode: ci.ticketCode, payload, issuedAt: new Date().toISOString(),
      type: 'award', awardTitle: decoded.cert.awardTitle, awardNote: decoded.cert.awardNote, designId: decoded.cert.designId,
    }
    const same = (c) => isAward(c) && keyOf(c.eventId, c.ticketCode) === keyOf(record.eventId, record.ticketCode)
    issuedRef.current = [record, ...issuedRef.current.filter(c => !same(c))]
    setIssuedCertificates(prev => [record, ...prev.filter(c => !same(c))])
    return { ok: true, record }
  }

  const [certificateDesigns, setCertificateDesigns] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(DESIGNS_KEY))
      return Array.isArray(stored) ? stored.filter(d => d && typeof d.id === 'string' && DATA_URL_RE.test(d.dataUrl ?? '')) : []
    } catch {
      return []
    }
  })
  const designsRef = useRef(certificateDesigns)
  designsRef.current = certificateDesigns

  // Falls back to storage so a design uploaded in another tab still shows.
  const getDesign = (id) => {
    if (!id) return null
    const hit = designsRef.current.find(d => d.id === id)
    if (hit) return hit
    try {
      const stored = JSON.parse(localStorage.getItem(DESIGNS_KEY))
      const d = Array.isArray(stored) ? stored.find(x => x?.id === id) : null
      return d && DATA_URL_RE.test(d.dataUrl ?? '') ? d : null
    } catch {
      return null
    }
  }
  const getDesignsForEvent = (eventId) => certificateDesigns.filter(d => d.eventId === eventId)

  // Written synchronously so a full localStorage is reported to the organiser.
  const addCertificateDesign = (eventId, name, dataUrl) => {
    if (!DATA_URL_RE.test(String(dataUrl ?? ''))) return { ok: false, reason: 'bad-type' }
    const design = {
      id: `dsg-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      eventId, name: String(name ?? '').slice(0, 60), dataUrl, uploadedAt: new Date().toISOString(),
    }
    const next = [design, ...designsRef.current]
    try {
      localStorage.setItem(DESIGNS_KEY, JSON.stringify(next))
    } catch {
      return { ok: false, reason: 'storage-full' }
    }
    designsRef.current = next
    setCertificateDesigns(next)
    return { ok: true, design }
  }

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
      prev.some(c => !isAward(c) && keyOf(c.eventId, c.ticketCode) === keyOf(record.eventId, record.ticketCode))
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
        getAwardCertificate, issueAward, certificateDesigns, getDesign, getDesignsForEvent, addCertificateDesign,
      }}
    >
      {children}
    </CheckInsContext.Provider>
  )
}

export function useCheckIns() {
  return useContext(CheckInsContext)
}
