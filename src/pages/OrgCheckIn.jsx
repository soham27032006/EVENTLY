import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { ArrowLeft, CheckCircle2, Clock, XCircle, ShieldAlert, ScanLine, Keyboard } from 'lucide-react'
import { InputField } from '../components/fields'
import QrCameraScanner from '../components/QrCameraScanner'
import { useEvents } from '../context/EventsContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useCheckIns } from '../context/CheckInsContext'
import { resolveScan, resolveManualCode, formatCheckInTime } from '../utils/checkIn'

const METHOD_LABEL = { qr: 'QR', manual: 'Manual', legacy: 'Legacy QR' }

function Row({ label, value, mono }) {
  return (
    <div className="flex items-start justify-between gap-lg">
      <span className="text-video-title text-text-tertiary flex-shrink-0">{label}</span>
      <span className={`text-label-sm text-text-primary text-right${mono ? ' font-mono' : ''}`}>{value}</span>
    </div>
  )
}

function ResultPanel({ result, onNext }) {
  const { status, record } = result
  let icon, badge, body

  if (status === 'checked-in') {
    icon = <CheckCircle2 size={40} style={{ color: 'var(--success)' }} />
    badge = <Badge label="Checked in" variant="success" />
    body = (
      <div className="w-full bg-bg-faint rounded-corner-md p-lg flex flex-col gap-sm">
        <Row label="Attendee" value={record.name} />
        <Row label="Event" value={record.eventTitle} />
        <Row label="Ticket" value={record.ticketCode} mono />
        <Row label="Checked in" value={formatCheckInTime(record.checkedInAt)} />
        <Row label="Method" value={METHOD_LABEL[record.method] ?? record.method} />
      </div>
    )
  } else if (status === 'already') {
    icon = <Clock size={40} style={{ color: 'var(--warning)' }} />
    badge = <Badge label="Already checked in" variant="warning" />
    body = (
      <div className="w-full bg-bg-faint rounded-corner-md p-lg flex flex-col gap-sm">
        <Row label="Attendee" value={record.name} />
        <Row label="Event" value={record.eventTitle} />
        <Row label="Ticket" value={record.ticketCode} mono />
        <p className="text-label-sm text-text-secondary pt-sm">
          Checked in at {formatCheckInTime(record.checkedInAt)}
        </p>
      </div>
    )
  } else {
    const Icon = result.reason === 'tampered' ? ShieldAlert : XCircle
    icon = <Icon size={40} style={{ color: 'var(--danger)' }} />
    badge = <Badge label="Not checked in" variant="danger" />
    body = (
      <div className="flex flex-col gap-xs text-center" style={{ maxWidth: 380 }}>
        <p className="text-label text-text-primary font-semibold">{result.title}</p>
        <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6 }}>{result.message}</p>
      </div>
    )
  }

  return (
    <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col items-center gap-lg" role="status" aria-live="polite">
      <div className="animate-scale-in">{icon}</div>
      {badge}
      {body}
      <Button variant="primary" iconStart={<ScanLine size={16} />} onClick={onNext}>
        Scan next
      </Button>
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
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-primary">Event not found.</p>
        <Button variant="neutral" onClick={() => navigate('/org/events')}>Back to dashboard</Button>
      </div>
    )
  }

  return (
    <div className="p-2xl max-w-2xl mx-auto flex flex-col gap-xl animate-fade-up">
      <div className="flex items-center gap-lg">
        <button
          className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors"
          onClick={() => navigate(scopedEvent ? `/org/events/${scopedEvent.id}/manage` : '/org/events')}
        >
          <ArrowLeft size={16} />
          <span className="text-label-sm">{scopedEvent ? 'Manage event' : 'Dashboard'}</span>
        </button>
      </div>

      <div>
        <p className="text-label-sm text-text-secondary mb-xs">Check-in</p>
        <h1 className="text-title text-text-primary">{scopedEvent ? scopedEvent.title : 'Scan tickets'}</h1>
        <p className="text-label-sm text-text-tertiary mt-xs">
          {scopedEvent ? 'Scanning for this event only' : 'Any event'}
        </p>
      </div>

      {result ? <ResultPanel result={result} onNext={handleNext} /> : <QrCameraScanner onDetect={handleRaw} />}

      <form onSubmit={handleManual} className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg">
        <h2 className="text-label text-text-primary font-semibold flex items-center gap-sm">
          <Keyboard size={16} className="text-text-secondary" />
          Enter ticket code
        </h2>
        <InputField
          label="Ticket code"
          name="ticketCode"
          placeholder="EVT-XXXXXX"
          autoComplete="off"
          value={code}
          onChange={setCode}
        />
        <p className="text-video-title text-text-tertiary -mt-md">
          Manual entry only works for tickets registered on this device. For everyone else, scan their QR code.
        </p>
        <div>
          <Button variant="neutral" type="submit">Check in</Button>
        </div>
      </form>

      <p className="text-video-title text-text-tertiary text-center">Check-ins are saved on this device.</p>
    </div>
  )
}
