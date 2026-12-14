import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, XCircle, ShieldAlert, ScanLine, Keyboard, Ticket, History, CalendarX2, Smartphone } from 'lucide-react'
import QrCameraScanner from '../components/QrCameraScanner'
import { useEvents } from '../context/EventsContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useCheckIns } from '../context/CheckInsContext'
import { resolveScan, resolveManualCode, formatCheckInTime } from '../utils/checkIn'

const METHOD_LABEL = { qr: 'QR', manual: 'Manual', legacy: 'Legacy QR' }

function Row({ label, value, mono }) {
  return (
    <div className="sc-row">
      <span className="sc-row-label">{label}</span>
      <span className={`sc-row-value${mono ? ' font-mono' : ''}`}>{value}</span>
    </div>
  )
}

function ResultPanel({ result, onNext }) {
  const { status, record } = result
  let tone, Icon, label, title, body

  if (status === 'checked-in') {
    tone = 'success'
    Icon = CheckCircle2
    label = 'Checked in'
    title = record.name
    body = (
      <div className="sc-rows">
        <Row label="Event" value={record.eventTitle} />
        <Row label="Ticket" value={record.ticketCode} mono />
        <Row label="Checked in" value={formatCheckInTime(record.checkedInAt)} />
        <Row label="Method" value={METHOD_LABEL[record.method] ?? record.method} />
      </div>
    )
  } else if (status === 'already') {
    tone = 'warning'
    Icon = Clock
    label = 'Already checked in'
    title = record.name
    body = (
      <div className="sc-rows">
        <Row label="Event" value={record.eventTitle} />
        <Row label="Ticket" value={record.ticketCode} mono />
        <Row label="Checked in at" value={formatCheckInTime(record.checkedInAt)} />
      </div>
    )
  } else {
    tone = 'danger'
    Icon = result.reason === 'tampered' ? ShieldAlert : XCircle
    label = 'Not checked in'
    title = result.title
    body = <p className="sc-result-msg">{result.message}</p>
  }

  return (
    <div className={`sc-card sc-result sc-result-${tone}`} role="status" aria-live="polite">
      <div className="sc-result-head">
        <div className="sc-result-icon animate-scale-in"><Icon size={30} /></div>
        <div className="min-w-0">
          <span className="sc-result-pill">{label}</span>
          <p className="sc-result-title">{title}</p>
        </div>
      </div>
      {body}
      <button type="button" className="om-btn-primary sc-btn-block" onClick={onNext}>
        <ScanLine size={16} />
        Scan next
      </button>
    </div>
  )
}

export default function OrgCheckIn() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { events } = useEvents()
  // All registrations on this device (not user-filtered): used for legacy QRs
  // and manual entry, which can only resolve tickets known locally.
  const { registrations } = useRegistrations()
  const { checkIns, addCheckIn, getCheckIn } = useCheckIns()
  const [result, setResult] = useState(null)
  const [code, setCode] = useState('')

  const scopedEvent = id ? events.find(e => e.id === id) ?? null : null

  const handleResolved = (res) => {
    let final = res
    if (res.status === 'checked-in') {
      const outcome = addCheckIn(res.record)
      if (outcome.added) {
        try { navigator.vibrate?.(80) } catch { /* haptics unsupported */ }
      } else {
        final = { status: 'already', record: outcome.existing }
      }
    }
    setResult(final)
    return final
  }

  const handleRaw = (raw) =>
    handleResolved(resolveScan(raw, {
      scopedEvent,
      registrations,
      findCheckIn: getCheckIn,
      findEvent: (eid) => events.find(e => e.id === eid),
    }))

  const handleManual = (ev) => {
    ev.preventDefault()
    handleResolved(resolveManualCode(code, { scopedEvent, registrations, checkIns, findCheckIn: getCheckIn }))
  }

  const handleNext = () => {
    setResult(null)
    setCode('')
  }

  // Dev-only hook to feed a payload without a camera. import.meta.env.DEV is
  // false in `vite build`, so this is stripped from production bundles.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    window.__eventlyScan = (raw) => handleRaw(raw)
    return () => { delete window.__eventlyScan }
  })

  if (id && !scopedEvent) {
    return (
      <div className="sc-page p-2xl animate-fade-up">
        <div className="sc-card sc-empty">
          <div className="sc-tile"><CalendarX2 size={26} /></div>
          <p className="sc-empty-title">Event not found.</p>
          <button type="button" className="om-btn-outline" onClick={() => navigate('/org/events')}>Back to dashboard</button>
        </div>
      </div>
    )
  }

  const scopedCheckIns = scopedEvent ? checkIns.filter(c => c.eventId === scopedEvent.id) : checkIns
  const recent = scopedCheckIns.slice(0, 5)

  return (
    <div className="sc-page p-2xl animate-fade-up">
      <div>
        <button
          type="button"
          className="om-back"
          onClick={() => navigate(scopedEvent ? `/org/events/${scopedEvent.id}/manage` : '/org/events')}
        >
          <ArrowLeft size={16} />
          <span>{scopedEvent ? 'Manage event' : 'Dashboard'}</span>
        </button>
      </div>

      <div className="sc-header">
        <p className="om-eyebrow">Check-in</p>
        <h1 className="act-h1 text-text-primary sc-title">
          {scopedEvent ? scopedEvent.title : <>Scan <span className="act-accent">tickets</span></>}
        </h1>
        <p className="act-subtitle">
          {scopedEvent ? 'Scanning for this event only' : 'Any event'}
        </p>
      </div>

      <div className="sc-grid">
        <div className="sc-col">
          {result ? <ResultPanel result={result} onNext={handleNext} /> : <QrCameraScanner onDetect={handleRaw} />}
        </div>

        <div className="sc-col">
          <form onSubmit={handleManual} className="sc-card">
            <h2 className="sc-card-title">
              <span className="sc-tile sc-tile-sm"><Keyboard size={16} /></span>
              Enter ticket code
            </h2>
            <label className="sc-field">
              <span className="sc-field-label">Ticket code</span>
              <span className="sc-input-wrap">
                <Ticket size={16} className="sc-input-icon" aria-hidden="true" />
                <input
                  className="sc-input"
                  name="ticketCode"
                  placeholder="EVT-XXXXXX"
                  autoComplete="off"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                />
              </span>
            </label>
            <p className="sc-hint">
              Manual entry only works for tickets registered on this device. For everyone else, scan their QR code.
            </p>
            <button type="submit" className="om-btn-primary sc-btn-block">
              <CheckCircle2 size={16} />
              Check in
            </button>
          </form>

          <div className="sc-card">
            <div className="sc-card-head">
              <h2 className="sc-card-title">
                <span className="sc-tile sc-tile-sm"><History size={16} /></span>
                Recent check-ins
              </h2>
              <span className="om-count">{scopedCheckIns.length}</span>
            </div>
            {recent.length === 0 ? (
              <p className="sc-hint">No one checked in yet. Scanned attendees will appear here.</p>
            ) : (
              <ul className="sc-recent">
                {recent.map(c => (
                  <li key={`${c.eventId}::${c.ticketCode}`} className="sc-recent-item">
                    <span className="sc-recent-dot" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="sc-recent-name">{c.name}</p>
                      <p className="sc-recent-meta">
                        <span className="font-mono">{c.ticketCode}</span>
                        {!scopedEvent && <> · {c.eventTitle}</>}
                      </p>
                    </div>
                    <span className="sc-recent-time">{formatCheckInTime(c.checkedInAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <p className="sc-footer"><Smartphone size={14} aria-hidden="true" /> Check-ins are saved on this device.</p>
    </div>
  )
}
