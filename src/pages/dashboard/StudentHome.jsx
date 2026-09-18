import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api.js'
import { subscribe } from '../../services/storage.js'
import { useAuth } from '../../context/AuthContext.jsx'
import PageHeader from '../../components/layout/PageHeader.jsx'
import './DashboardPage.css'
import './StudentHome.css'

// ── helpers ──────────────────────────────────────────────────────────────────
function countdown(iso) {
  const diff = new Date(iso) - new Date()
  if (diff <= 0) return 'starting now'
  const mins = Math.round(diff / 60000)
  if (mins < 120) {
    const h = Math.floor(mins / 60), m = mins % 60
    return h ? `in ${h}h ${m > 0 ? `${m}m` : ''}`.trim() : `in ${m}m`
  }
  const days = Math.ceil(diff / 86400000)
  if (days === 1) return 'tomorrow'
  if (days === 0) return 'today'
  return `in ${days} days`
}
function isSoon(iso) {
  const diff = new Date(iso) - new Date()
  return diff > 0 && diff < 2 * 60 * 60 * 1000
}
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })
}
function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
}
function regStatus(reg) {
  if (reg.checkedInAt) return 'Checked in'
  if (reg.status === 'waitlisted') return 'Waitlisted'
  return 'Registered'
}
function regStatusCls(reg) {
  if (reg.checkedInAt) return 'status-pill status--published'
  if (reg.status === 'waitlisted') return 'status-pill status--draft'
  return 'status-pill status--published'
}

// ── sub-components ────────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="sh-skeleton">
      <div className="sh-skeleton__card" />
      <div className="sh-skeleton__bottom">
        <div className="sh-skeleton__col" />
        <div className="sh-skeleton__col sh-skeleton__col--sm" />
      </div>
    </div>
  )
}

function NextEventCard({ reg, event }) {
  const soon = isSoon(event.startsAt)
  return (
    <div className={`sh-next-card${soon ? ' sh-next-card--soon' : ''}`}>
      <div className="sh-next-card__left">
        <span className="sh-next-badge">{event.category}</span>
        <h2 className="sh-next-title">{event.title}</h2>
        <div className="sh-next-meta">
          <span className="sh-next-meta-icon">📅</span>
          <span>{fmtDate(event.startsAt)} · {fmtTime(event.startsAt)}{event.endsAt ? ` – ${fmtTime(event.endsAt)}` : ''}</span>
        </div>
        {event.venue?.name && (
          <div className="sh-next-meta">
            <span className="sh-next-meta-icon">📍</span>
            <span>{event.venue.name}{event.venue.city ? `, ${event.venue.city}` : ''}</span>
          </div>
        )}
        <div className="sh-next-meta">
          <span className="sh-next-meta-icon">🎟</span>
          <code className="sh-next-code">{reg.ticketCode}</code>
        </div>
      </div>
      <div className="sh-next-card__right">
        <span className="sh-next-countdown">{countdown(event.startsAt)}</span>
        <span className={regStatusCls(reg)}>{regStatus(reg)}</span>
        <Link to={`/tickets/${reg.id}`} className="btn btn--primary sh-next-qr-btn">
          Show QR ticket
        </Link>
      </div>
    </div>
  )
}

function EmptyNextCard() {
  return (
    <div className="sh-next-card sh-next-card--empty">
      <h2 className="sh-empty-heading">Nothing on your calendar</h2>
      <p className="sh-empty-line">Register for an event to see it here.</p>
      <Link to="/events" className="btn btn--primary">Browse events</Link>
    </div>
  )
}

// ── main ──────────────────────────────────────────────────────────────────────
export default function StudentHome() {
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] ?? 'there'
  const liveRef = useRef(null)

  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(false)
  const [upcomingRegs, setUpcomingRegs] = useState([])
  const [eventMap, setEventMap]     = useState({})
  const [activity, setActivity]     = useState(null)

  function load() {
    if (!user?.id) return
    Promise.all([
      api.registrations.listByUser(user.id),
      api.analytics.studentActivity(user.id),
    ]).then(([regRes, actRes]) => {
      if (regRes.error) { setError(true); setLoading(false); return }
      const now = new Date()
      const upcoming = (regRes.data || [])
        .filter((r) => r.status !== 'cancelled')
        .filter((r) => true) // enrich with event to filter
      // fetch events
      const ids = [...new Set(upcoming.map((r) => r.eventId))]
      Promise.all(ids.map((id) => api.events.get(id))).then((evRes) => {
        const map = {}
        evRes.forEach((r) => { if (!r.error) map[r.data.id] = r.data })
        const filtered = upcoming
          .filter((r) => {
            const ev = map[r.eventId]
            return ev && (!ev.endsAt ? new Date(ev.startsAt) >= now : new Date(ev.endsAt) >= now)
          })
          .sort((a, b) => new Date(map[a.eventId]?.startsAt) - new Date(map[b.eventId]?.startsAt))
        setUpcomingRegs(filtered)
        setEventMap(map)
        if (!actRes.error) setActivity(actRes.data)
        setLoading(false)
      })
    }).catch(() => { setError(true); setLoading(false) })
  }

  useEffect(() => { load() }, [user?.id])

  // live update when ticket scanned in another tab
  useEffect(() => {
    return subscribe(() => {
      api.registrations.listByUser(user?.id).then((res) => {
        if (res.error) return
        const now = new Date()
        const upcoming = (res.data || []).filter((r) => r.status !== 'cancelled')
        const ids = [...new Set(upcoming.map((r) => r.eventId))]
        Promise.all(ids.map((id) => api.events.get(id))).then((evRes) => {
          const map = { ...eventMap }
          evRes.forEach((r) => { if (!r.error) map[r.data.id] = r.data })
          const filtered = upcoming
            .filter((r) => {
              const ev = map[r.eventId]
              return ev && (!ev.endsAt ? new Date(ev.startsAt) >= now : new Date(ev.endsAt) >= now)
            })
            .sort((a, b) => new Date(map[a.eventId]?.startsAt) - new Date(map[b.eventId]?.startsAt))
          setUpcomingRegs(filtered)
          setEventMap(map)
          if (liveRef.current) liveRef.current.textContent = 'Ticket status updated.'
        })
      })
    })
  }, [user?.id])

  if (loading) return (
    <div className="dash-page">
      <PageHeader title={`Welcome back, ${firstName}`} subtitle="Loading…" />
      <Skeleton />
    </div>
  )
  if (error) return (
    <div className="dash-page">
      <PageHeader title={`Welcome back, ${firstName}`} />
      <div className="sh-error">Something went wrong. <button className="btn btn--ghost btn--sm" onClick={() => { setError(false); setLoading(true); load() }}>Try again</button></div>
    </div>
  )

  const nextReg = upcomingRegs[0] ?? null
  const nextEvent = nextReg ? eventMap[nextReg.eventId] : null
  const restRegs = upcomingRegs.slice(1, 4) // up to 3 more
  const upcomingCount = upcomingRegs.length

  const subtitle = upcomingCount === 0
    ? 'Nothing coming up yet.'
    : upcomingCount === 1
    ? 'You have 1 upcoming event.'
    : `You have ${upcomingCount} upcoming events.`

  return (
    <div className="dash-page sh">
      <span ref={liveRef} aria-live="polite" className="sr-only" />

      <PageHeader title={`Welcome back, ${firstName}`} subtitle={subtitle} />

      {/* doodle accent */}
      <div className="sh-doodle" aria-hidden="true">
        <svg viewBox="0 0 140 28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <text x="2" y="16" fontFamily="'Caveat', cursive, Georgia, serif" fontSize="15" fill="var(--ink-3)" transform="rotate(-2, 70, 14)">see you there</text>
          <path d="M4 22 Q70 26 136 22" stroke="var(--ink-3)" strokeWidth="1.2" strokeLinecap="round" fill="none"/>
        </svg>
      </div>

      {/* next event */}
      {nextEvent ? <NextEventCard reg={nextReg} event={nextEvent} /> : <EmptyNextCard />}

      {/* two columns */}
      <div className="sh-bottom">
        {/* upcoming list */}
        <div className="sh-upcoming-col">
          <div className="sh-section-head">
            <h2 className="sh-section-title">Upcoming {restRegs.length > 0 && <span className="sh-count">({restRegs.length})</span>}</h2>
            <Link to="/dashboard/registrations" className="sh-view-all">View all →</Link>
          </div>
          {restRegs.length === 0 ? (
            <p className="sh-col-empty">No other upcoming events.</p>
          ) : (
            <div className="sh-upcoming-list">
              {restRegs.map((reg) => {
                const ev = eventMap[reg.eventId]
                if (!ev) return null
                return (
                  <div key={reg.id} className="sh-upcoming-row">
                    <div className="sh-date-block">
                      <span className="sh-date-day">{new Date(ev.startsAt).getDate()}</span>
                      <span className="sh-date-mon">{new Date(ev.startsAt).toLocaleDateString('en', { month: 'short' })}</span>
                    </div>
                    <div className="sh-upcoming-info">
                      <span className="sh-upcoming-title">{ev.title}</span>
                      <span className="sh-upcoming-meta">{ev.venue?.name ?? ''} · {ev.category}</span>
                    </div>
                    <Link to={`/tickets/${reg.id}`} className="sh-quiet-link">View ticket →</Link>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* activity panel */}
        <div className="sh-activity-col">
          <div className="sh-activity-card">
            <h2 className="sh-section-title">Your activity</h2>
            <div className="sh-activity-figures">
              <div className="sh-activity-figure">
                <span className="sh-activity-num sh-activity-num--lime">
                  {activity?.eventsAttended > 0 ? activity.eventsAttended : '—'}
                </span>
                <span className="sh-activity-label">Events attended</span>
              </div>
              <div className="sh-activity-figure">
                <span className="sh-activity-num">
                  {activity?.hoursLogged > 0 ? activity.hoursLogged : '—'}
                </span>
                <span className="sh-activity-label">Hours logged</span>
              </div>
            </div>
            <Link to="/dashboard/activity" className="sh-view-all">See all activity →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
