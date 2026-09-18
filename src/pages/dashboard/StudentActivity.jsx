import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api.js'
import { subscribe } from '../../services/storage.js'
import { useAuth } from '../../context/AuthContext.jsx'
import PageHeader from '../../components/layout/PageHeader.jsx'
import './DashboardPage.css'
import './StudentActivity.css'

// ── window filtering ─────────────────────────────────────────────────────────
function windowStart(period) {
  const now = new Date()
  if (period === 'year') {
    return new Date(now.getFullYear(), 0, 1).toISOString()
  }
  if (period === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  }
  return null // all time
}
function filterHistory(history, period) {
  const start = windowStart(period)
  if (!start) return history
  return history.filter((h) => h.startsAt >= start)
}
function computeStats(filtered) {
  const attended = filtered.filter((h) => h.attended)
  const eventsAttended = attended.length
  const hoursLogged = attended.reduce((s, h) => s + h.hours, 0)
  const categoriesCount = new Set(attended.map((h) => h.category)).size
  const missed = filtered.filter((h) => !h.attended).length
  return { eventsAttended, hoursLogged, categoriesCount, missed }
}

// ── sub-components ────────────────────────────────────────────────────────────
function SkeletonMasthead() {
  return (
    <div className="sa-skeleton">
      <div className="sa-skeleton-mast" />
      <div className="sa-skeleton-row" /><div className="sa-skeleton-row" /><div className="sa-skeleton-row" />
    </div>
  )
}

const PERIODS = [
  { key: 'all', label: 'All time' },
  { key: 'year', label: 'This year' },
  { key: 'month', label: 'This month' },
]

export default function StudentActivity() {
  const { user } = useAuth()
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(false)
  const [allHistory, setAllHistory] = useState([])
  const [period, setPeriod]     = useState('all')
  const [allStats, setAllStats] = useState(null)
  const [feedbackMap, setFeedbackMap] = useState({}) // registrationId → bool
  // slugMap: eventId → slug (needed for feedback links)
  const [slugMap, setSlugMap]   = useState({})

  function load() {
    if (!user?.id) return
    api.analytics.studentActivity(user.id).then((res) => {
      if (res.error) { setError(true); setLoading(false); return }
      const hist = res.data.history
      setAllHistory(hist)
      setAllStats({ eventsAttended: res.data.eventsAttended, hoursLogged: res.data.hoursLogged, categoriesCount: res.data.categoriesCount })
      // load feedback state per registration
      Promise.all(hist.map((h) => api.feedback.getByRegistration(h.registrationId))).then((fbRes) => {
        const map = {}
        hist.forEach((h, i) => { map[h.registrationId] = !fbRes[i].error })
        setFeedbackMap(map)
      })
      // load slugs for event links
      const eventIds = [...new Set(hist.map((h) => h.eventId))]
      Promise.all(eventIds.map((id) => api.events.get(id))).then((evRes) => {
        const sm = {}
        evRes.forEach((r) => { if (!r.error) sm[r.data.id] = r.data.slug })
        setSlugMap(sm)
      })
      setLoading(false)
    })
  }
  useEffect(() => { load() }, [user?.id])

  if (loading) return (
    <div className="dash-page">
      <PageHeader title="My Activity" />
      <SkeletonMasthead />
    </div>
  )
  if (error) return (
    <div className="dash-page">
      <PageHeader title="My Activity" />
      <div className="sh-error">Something went wrong. <button className="btn btn--ghost btn--sm" onClick={() => { setError(false); setLoading(true); load() }}>Try again</button></div>
    </div>
  )

  const filtered = filterHistory(allHistory, period)
  const stats = computeStats(filtered)
  const noData = stats.eventsAttended === 0 && stats.hoursLogged === 0

  return (
    <div className="dash-page sa">
      <PageHeader title="My Activity" />

      {/* masthead */}
      <div className="sa-masthead">
        <div className="sa-masthead__left">
          <p className="sa-eyebrow">YOUR SEMESTER SO FAR</p>
          {noData ? (
            <div className="sa-no-data">
              <p className="sa-headline">NO EVENTS YET.</p>
              <Link to="/events" className="btn btn--primary">Browse events</Link>
            </div>
          ) : (
            <div className="sa-headline-group">
              <p className="sa-headline">
                <span className="sa-headline__lime">{stats.hoursLogged}</span>{' '}
                <span className="sa-headline__word">HOURS.</span>
              </p>
              <p className="sa-headline">
                <span className="sa-headline__lime">{stats.eventsAttended}</span>{' '}
                <span className="sa-headline__word">EVENTS.</span>
              </p>
            </div>
          )}
        </div>
        <div className="sa-masthead__right">
          <div className="sa-segmented" role="group" aria-label="Time period">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`sa-seg-btn${period === p.key ? ' sa-seg-btn--active' : ''}`}
                aria-pressed={period === p.key}
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* quiet summary line */}
      {!noData && (
        <p className="sa-summary">
          Across {stats.categoriesCount} {stats.categoriesCount === 1 ? 'category' : 'categories'}
          {stats.missed > 0 ? ` · ${stats.missed} event${stats.missed > 1 ? 's' : ''} missed` : ''}
        </p>
      )}

      {/* attendance history */}
      <div className="sa-history-section">
        <p className="sa-history-label">ATTENDANCE HISTORY</p>
        {filtered.length === 0 ? (
          <div className="sa-history-empty">
            <p>Nothing in this period.</p>
            <button type="button" className="sa-all-time-link" onClick={() => setPeriod('all')}>Show all time</button>
          </div>
        ) : (
          <ul className="sa-history-list" aria-label="Attendance history">
            {filtered.map((h) => (
              <li key={h.registrationId} className={`sa-history-row${!h.attended ? ' sa-history-row--missed' : ''}`}>
                <div className="sh-date-block">
                  <span className="sh-date-day">{new Date(h.startsAt).getDate()}</span>
                  <span className="sh-date-mon">{new Date(h.startsAt).toLocaleDateString('en', { month: 'short' })}</span>
                </div>
                <div className="sa-row-info">
                  <span className="sa-row-title">{h.title}</span>
                  <span className="sa-row-meta">{h.venueName ? `${h.venueName} · ` : ''}{h.category}</span>
                </div>
                <code className="sa-row-hours">{h.attended ? `${h.hours}h` : '0h'}</code>
                <span className={`sa-status-pill${h.attended ? ' sa-status-pill--attended' : ' sa-status-pill--missed'}`}>
                  {h.attended ? 'Attended' : 'Missed'}
                </span>
                {slugMap[h.eventId] && (
                  feedbackMap[h.registrationId]
                    ? <Link to={`/events/${slugMap[h.eventId]}/feedback`} className="sa-fb-link">Your feedback →</Link>
                    : <Link to={`/events/${slugMap[h.eventId]}/feedback`} className="sa-fb-link sa-fb-link--cta">Share feedback</Link>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* doodle */}
        <div className="sa-doodle" aria-hidden="true">
          <svg viewBox="0 0 120 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <text x="2" y="16" fontFamily="'Caveat', cursive, Georgia, serif" fontSize="14" fill="var(--ink-3)" transform="rotate(-1, 60, 16)">keep going</text>
            <path d="M88 18 Q100 14 112 22 L108 20 M112 22 L109 26" stroke="var(--ink-3)" strokeWidth="1.2" strokeLinecap="round" fill="none"/>
          </svg>
        </div>
      </div>
    </div>
  )
}
