import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../services/api.js'
import { subscribe } from '../services/storage.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import './TicketPage.css'

function ticketStatus(reg, event) {
  if (reg.status === 'cancelled') return { label: 'Cancelled', cls: 'tp-pill--cancelled' }
  if (reg.status === 'waitlisted') return { label: 'Waitlisted', cls: 'tp-pill--waitlisted' }
  if (event?.status === 'completed' && reg.checkedInAt) return { label: 'Attended', cls: 'tp-pill--attended' }
  if (reg.checkedInAt) return { label: 'Checked in', cls: 'tp-pill--checkedin' }
  return { label: 'Registered', cls: 'tp-pill--registered' }
}

function fmtDateTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
function fmtTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
}

function pad2(n) { return String(n).padStart(2, '0') }
function isoToIcs(iso) {
  const d = new Date(iso)
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth()+1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
}
function escIcs(s) { return (s || '').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n') }

function downloadIcs(event) {
  const start = isoToIcs(event.startsAt)
  const end   = event.endsAt ? isoToIcs(event.endsAt) : start
  const now   = isoToIcs(new Date().toISOString())
  const venue = [event.venue?.name, event.venue?.address, event.venue?.city].filter(Boolean).join(', ')
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Evently//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@evently.app`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escIcs(event.title)}`,
    `LOCATION:${escIcs(venue)}`,
    `DESCRIPTION:${escIcs(event.summary)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${event.slug ?? event.id}.ics`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function TicketPage() {
  const { registrationId } = useParams()
  const { user, isLoggedIn, role } = useAuth()
  const { toast } = useToast()
  const [reg, setReg]         = useState(null)
  const [event, setEvent]     = useState(null)
  const [hasFeedback, setHasFeedback] = useState(false)
  const [notFound, setNotFound]       = useState(false)
  const [cancelDialog, setCancelDialog]   = useState(false)
  const [cancelling, setCancelling]       = useState(false)
  const prevCheckedIn = useRef(null)
  const liveRef = useRef(null)

  function load() {
    api.registrations.get(registrationId).then((res) => {
      if (res.error) { setNotFound(true); return }
      const r = res.data
      // access guard
      if (isLoggedIn) {
        if (role !== 'organizer' && r.userId !== user?.id) { setNotFound(true); return }
      } else {
        setNotFound(true); return
      }
      setReg(r)
      api.events.get(r.eventId).then((er) => { if (!er.error) setEvent(er.data) })
      api.feedback.getByRegistration(r.id).then((fr) => { setHasFeedback(!fr.error) })
    })
  }

  useEffect(() => { load() }, [registrationId, user?.id])

  // live update via storage subscription
  useEffect(() => {
    return subscribe(() => { load() })
  }, [registrationId])

  // announce check-in live change
  useEffect(() => {
    if (!reg) return
    if (prevCheckedIn.current === null) { prevCheckedIn.current = reg.checkedInAt; return }
    if (!prevCheckedIn.current && reg.checkedInAt) {
      if (liveRef.current) liveRef.current.textContent = `Checked in at ${fmtTime(reg.checkedInAt)}`
    }
    prevCheckedIn.current = reg.checkedInAt
  }, [reg?.checkedInAt])

  async function handleCancel() {
    setCancelling(true)
    const res = await api.registrations.cancel(registrationId)
    setCancelling(false)
    setCancelDialog(false)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else { toast({ message: 'Registration cancelled.' }); load() }
  }

  function copyCode() {
    navigator.clipboard.writeText(reg.ticketCode)
      .then(() => toast({ message: 'Ticket code copied.' }))
  }

  if (notFound) {
    return (
      <div className="page tp-state">
        <h2>Ticket not found</h2>
        <p>This ticket doesn't exist or you don't have permission to view it.</p>
        <Link to="/events" className="btn btn--ghost">Browse events</Link>
      </div>
    )
  }
  if (!reg || !event) {
    return <div className="page tp-state"><p style={{ color: 'var(--ink-3)' }}>Loading ticket…</p></div>
  }

  const status = ticketStatus(reg, event)
  const isCheckedIn = !!reg.checkedInAt
  const isEnded = event.status === 'completed' || event.status === 'cancelled'
  const canCancel = reg.status !== 'cancelled' && !isCheckedIn && !isEnded

  return (
    <div className="page tp">
      {/* aria-live for screen readers */}
      <span ref={liveRef} aria-live="polite" className="sr-only" />

      <div className="tp-card">
        {/* header band */}
        <div className={`tp-header${isCheckedIn ? ' tp-header--checkedin' : ''}`}>
          <p className="tp-organizer">{event.venue?.name || 'Evently'}</p>
          <h1 className="tp-event-title">{event.title}</h1>
        </div>

        {/* status pill */}
        <div className="tp-status-row">
          <span className={`tp-pill ${status.cls}`}>{status.label}</span>
          {isCheckedIn && (
            <span className="tp-checkin-stamp">Checked in at {fmtTime(reg.checkedInAt)}</span>
          )}
        </div>

        {/* QR block — swaps for feedback CTA when event is completed */}
        {isEnded ? (
          <div className="tp-qr-wrap">
            {hasFeedback ? (
              <Link to={`/events/${event.slug}/feedback`} className="tp-feedback-link">
                View your feedback →
              </Link>
            ) : (
              <Link to={`/events/${event.slug}/feedback`} className="btn btn--primary">
                Share feedback
              </Link>
            )}
          </div>
        ) : (
          <div className="tp-qr-wrap">
            <div className="tp-qr-box">
              <QRCodeSVG
                value={reg.qrPayload}
                size={220}
                aria-label={`QR code for ticket ${reg.ticketCode}`}
              />
            </div>
            {!isCheckedIn && (
              <p className="tp-brightness">Turn up your screen brightness at the gate.</p>
            )}
          </div>
        )}

        {/* ticket code */}
        <div className="tp-code-row">
          <code className="tp-code">{reg.ticketCode}</code>
          <button type="button" className="btn btn--ghost btn--sm" onClick={copyCode} aria-label="Copy ticket code">
            Copy
          </button>
        </div>

        {/* dashed divider */}
        <div className="tp-divider" aria-hidden="true">
          <div className="tp-divider__notch tp-divider__notch--left" />
          <div className="tp-divider__line" />
          <div className="tp-divider__notch tp-divider__notch--right" />
        </div>

        {/* detail rows */}
        <div className="tp-details">
          <div className="tp-detail-row">
            <span className="tp-detail-icon">👤</span>
            <span>{reg.attendee.fullName}</span>
          </div>
          <div className="tp-detail-row">
            <span className="tp-detail-icon">📅</span>
            <span>{fmtDateTime(event.startsAt)}</span>
          </div>
          <div className="tp-detail-row">
            <span className="tp-detail-icon">📍</span>
            <span>
              {event.venue?.name}
              {event.venue?.address ? `, ${event.venue.address}` : ''}
              {event.venue?.city ? `, ${event.venue.city}` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* actions */}
      <div className="tp-actions">
        <button type="button" className="btn btn--ghost" onClick={() => downloadIcs(event)}>
          Add to calendar
        </button>
      </div>

      {canCancel && (
        <div className="tp-cancel-wrap">
          <button
            type="button"
            className="tp-cancel-btn"
            onClick={() => setCancelDialog(true)}
          >
            Cancel registration
          </button>
        </div>
      )}

      {/* cancel confirm dialog */}
      {cancelDialog && (
        <div className="dialog-overlay" role="dialog" aria-modal="true">
          <div className="dialog">
            <h2 className="dialog__title">Cancel registration?</h2>
            <p className="dialog__body">
              Cancel your registration for <strong>{event.title}</strong>? This cannot be undone.
            </p>
            <div className="dialog__actions">
              <button className="btn btn--ghost" onClick={() => setCancelDialog(false)} disabled={cancelling}>Keep</button>
              <button className="btn btn--danger" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? 'Cancelling…' : 'Cancel registration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
