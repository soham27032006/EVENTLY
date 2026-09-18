import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import PageHeader from '../../components/layout/PageHeader.jsx'
import './DashboardPage.css'
import './StudentRegistrations.css'

// ── helpers ──────────────────────────────────────────────────────────────────
function pad2(n) { return String(n).padStart(2, '0') }
function isoToIcs(iso) {
  const d = new Date(iso)
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth()+1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}00Z`
}
function escIcs(s) { return (s || '').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n') }
function downloadIcs(event) {
  const start = isoToIcs(event.startsAt)
  const end   = event.endsAt ? isoToIcs(event.endsAt) : start
  const now   = isoToIcs(new Date().toISOString())
  const venue = [event.venue?.name, event.venue?.address, event.venue?.city].filter(Boolean).join(', ')
  const lines = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Evently//EN','BEGIN:VEVENT',
    `UID:${event.id}@evently.app`,`DTSTAMP:${now}`,`DTSTART:${start}`,`DTEND:${end}`,
    `SUMMARY:${escIcs(event.title)}`,`LOCATION:${escIcs(venue)}`,`DESCRIPTION:${escIcs(event.summary)}`,
    'END:VEVENT','END:VCALENDAR',
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${event.slug ?? event.id}.ics`
  a.click()
  URL.revokeObjectURL(a.href)
}

function isPast(event) {
  return event.endsAt ? new Date(event.endsAt) < new Date() : new Date(event.startsAt) < new Date()
}
function resolvedStatus(reg, event) {
  if (reg.status === 'cancelled') return { label: 'Cancelled', cls: 'sr-pill--cancelled' }
  if (isPast(event)) {
    if (reg.checkedInAt) return { label: 'Attended', cls: 'sr-pill--attended' }
    return { label: 'Missed', cls: 'sr-pill--missed' }
  }
  if (reg.status === 'waitlisted') return { label: 'Waitlisted', cls: 'sr-pill--waitlisted' }
  return { label: 'Registered', cls: 'sr-pill--registered' }
}

function RowMenu({ reg, event, onCancel, hasFeedback }) {
  const [open, setOpen] = useState(false)
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const past = isPast(event)
  const canCancel = !past && reg.status !== 'cancelled' && !reg.checkedInAt
  const isCompleted = event.status === 'completed' && reg.status !== 'cancelled'

  useEffect(() => {
    if (!open) return
    function handle(e) {
      if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false)
    }
    function esc(e) { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus() } }
    document.addEventListener('mousedown', handle)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', handle); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div className="sr-menu-wrap">
      <button
        ref={btnRef}
        type="button"
        className="sr-menu-btn"
        aria-label="Row actions"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >⋮</button>
      {open && (
        <div ref={menuRef} className="sr-menu" role="menu">
          <Link to={`/tickets/${reg.id}`} className="sr-menu-item" role="menuitem" onClick={() => setOpen(false)}>View ticket</Link>
          <button type="button" className="sr-menu-item" role="menuitem" onClick={() => { downloadIcs(event); setOpen(false) }}>Add to calendar</button>
          {isCompleted && (
            hasFeedback
              ? <Link to={`/events/${event.slug}/feedback`} className="sr-menu-item" role="menuitem" onClick={() => setOpen(false)}>View your feedback</Link>
              : <Link to={`/events/${event.slug}/feedback`} className="sr-menu-item sr-menu-item--feedback" role="menuitem" onClick={() => setOpen(false)}>Share feedback</Link>
          )}
          {canCancel && (
            <button type="button" className="sr-menu-item sr-menu-item--danger" role="menuitem" onClick={() => { setOpen(false); onCancel(reg, event) }}>
              Cancel registration
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function SkeletonRows() {
  return (
    <div className="sr-skeleton">
      {[1,2,3].map((i) => <div key={i} className="sr-skeleton-row" />)}
    </div>
  )
}

export default function StudentRegistrations() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(false)
  const [rows, setRows]       = useState([])     // { reg, event, hasFeedback }
  const [tab, setTab]         = useState('upcoming')
  const [cancelTarget, setCancelTarget] = useState(null) // { reg, event }
  const [cancelling, setCancelling]     = useState(false)

  function load() {
    if (!user?.id) return
    api.registrations.listByUser(user.id).then((res) => {
      if (res.error) { setError(true); setLoading(false); return }
      const regs = res.data || []
      const ids = [...new Set(regs.map((r) => r.eventId))]
      Promise.all(ids.map((id) => api.events.get(id))).then((evRes) => {
        const map = {}
        evRes.forEach((r) => { if (!r.error) map[r.data.id] = r.data })
        const eligible = regs.filter((r) => map[r.eventId])
        Promise.all(eligible.map((r) => api.feedback.getByRegistration(r.id))).then((fbResults) => {
          const all = eligible.map((r, i) => ({ reg: r, event: map[r.eventId], hasFeedback: !fbResults[i].error }))
          setRows(all)
          setLoading(false)
        })
      })
    }).catch(() => { setError(true); setLoading(false) })
  }
  useEffect(() => { load() }, [user?.id])

  async function handleCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    const res = await api.registrations.cancel(cancelTarget.reg.id)
    setCancelling(false)
    setCancelTarget(null)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else { toast({ message: 'Registration cancelled.' }); load() }
  }

  if (loading) return (
    <div className="dash-page">
      <PageHeader title="My Registrations" />
      <SkeletonRows />
    </div>
  )
  if (error) return (
    <div className="dash-page">
      <PageHeader title="My Registrations" />
      <div className="sh-error">Something went wrong. <button className="btn btn--ghost btn--sm" onClick={() => { setError(false); setLoading(true); load() }}>Try again</button></div>
    </div>
  )

  const upcoming = rows
    .filter(({ reg, event }) => reg.status !== 'cancelled' && !isPast(event))
    .sort((a, b) => new Date(a.event.startsAt) - new Date(b.event.startsAt))
  const past = rows
    .filter(({ reg, event }) => reg.status === 'cancelled' || isPast(event))
    .sort((a, b) => new Date(b.event.startsAt) - new Date(a.event.startsAt))

  const active = tab === 'upcoming' ? upcoming : past

  return (
    <div className="dash-page sr">
      <PageHeader
        title="My Registrations"
        subtitle={`${rows.length} total`}
        action={<Link to="/events" className="btn btn--ghost btn--sm">Browse events</Link>}
      />

      {/* toggle */}
      <div className="sr-toggle" role="group" aria-label="Filter registrations">
        <button
          type="button"
          className={`chip${tab === 'upcoming' ? ' chip--active' : ''}`}
          aria-pressed={tab === 'upcoming'}
          onClick={() => setTab('upcoming')}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          className={`chip${tab === 'past' ? ' chip--active' : ''}`}
          aria-pressed={tab === 'past'}
          onClick={() => setTab('past')}
        >
          Past ({past.length})
        </button>
      </div>

      {/* rows */}
      {active.length === 0 ? (
        tab === 'upcoming' ? (
          <div className="sr-empty">
            <h2 className="sr-empty-heading">No upcoming events</h2>
            <p className="sr-empty-line">Events you register for will appear here.</p>
            <Link to="/events" className="btn btn--primary">Browse events</Link>
          </div>
        ) : (
          <div className="sr-empty sr-empty--quiet">
            <p className="sr-empty-line">Nothing here yet.</p>
          </div>
        )
      ) : (
        <div className="sr-list">
          {active.map(({ reg, event, hasFeedback }) => {
            const status = resolvedStatus(reg, event)
            const dim = tab === 'past'
            return (
              <div key={reg.id} className={`sr-row${dim ? ' sr-row--dim' : ''}`}>
                {/* date block */}
                <div className="sr-date-block">
                  <span className="sr-date-day">{new Date(event.startsAt).getDate()}</span>
                  <span className="sr-date-mon">{new Date(event.startsAt).toLocaleDateString('en', { month: 'short' })}</span>
                </div>

                {/* main info */}
                <div className="sr-row-info">
                  <span className="sr-row-title">{event.title}</span>
                  <span className="sr-row-meta">
                    {event.venue?.name ?? ''}
                    {event.venue?.name && ' · '}
                    {new Date(event.startsAt).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}
                    {' · '}{event.category}
                  </span>
                </div>

                {/* code */}
                <div className="sr-code-col">
                  <span className="sr-code-label">Code</span>
                  <code className="sr-code">{reg.ticketCode}</code>
                </div>

                {/* links */}
                <div className="sr-links">
                  <Link to={`/events/${event.slug}`} className="sr-quiet-link">View event</Link>
                  <Link to={`/tickets/${reg.id}`} className="sr-quiet-link">View ticket</Link>
                </div>

                {/* status pill */}
                <span className={`sr-pill ${status.cls}`}>{status.label}</span>

                {/* actions menu */}
                <RowMenu reg={reg} event={event} hasFeedback={hasFeedback} onCancel={(r, e) => setCancelTarget({ reg: r, event: e })} />
              </div>
            )
          })}
        </div>
      )}

      {/* cancel dialog */}
      {cancelTarget && (
        <div className="dialog-overlay" role="dialog" aria-modal="true">
          <div className="dialog">
            <h2 className="dialog__title">Cancel registration?</h2>
            <p className="dialog__body">
              Cancel your registration for <strong>{cancelTarget.event.title}</strong>? This cannot be undone.
            </p>
            <div className="dialog__actions">
              <button className="btn btn--ghost" onClick={() => setCancelTarget(null)} disabled={cancelling}>Keep</button>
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
