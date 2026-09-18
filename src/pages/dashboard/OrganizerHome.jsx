import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../services/api.js'
import PageHeader from '../../components/layout/PageHeader.jsx'
import './DashboardPage.css'
import './OrganizerHome.css'

function StatCard({ label, value, accent }) {
  return (
    <div className="stat-card">
      <span className="stat-card__label">{label}</span>
      <span className={`stat-card__value${accent ? ' stat-card__value--accent' : ''}`}>
        {value ?? <span className="skeleton skeleton--text" />}
      </span>
    </div>
  )
}

function BarChart({ trend }) {
  if (!trend) {
    return <div className="bar-chart bar-chart--skeleton" />
  }
  const max = Math.max(...trend.map((d) => d.count), 1)
  return (
    <div className="bar-chart" aria-label="Registrations over the last 14 days">
      {trend.map((d, i) => {
        const pct = Math.round((d.count / max) * 100)
        const isToday = i === trend.length - 1
        return (
          <div key={d.date} className="bar-chart__col" title={`${d.date}: ${d.count}`}>
            <div
              className={`bar-chart__bar${isToday ? ' bar-chart__bar--today' : ''}`}
              style={{ height: `${Math.max(pct, d.count > 0 ? 4 : 0)}%` }}
            />
            {i % 7 === 0 && (
              <span className="bar-chart__label">
                {new Date(d.date + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

function fmtTime(iso) {
  const d = new Date(iso)
  const now = new Date()
  const diff = Math.round((now - d) / 60000)
  if (diff < 1) return 'just now'
  if (diff < 60) return `${diff}m ago`
  const hrs = Math.round(diff / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  return `${days}d ago`
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

export default function OrganizerHome() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user?.id) return
    api.analytics.organizer(user.id).then((res) => {
      if (res.error) setError(res.error.message)
      else setAnalytics(res.data)
    })
  }, [user?.id])

  return (
    <div className="dash-page">
      <PageHeader title="Dashboard" subtitle="Your events at a glance." />

      {error && (
        <div className="inline-error" role="alert">{error}</div>
      )}

      <div className="orgh-stats">
        <StatCard label="Total events" value={analytics?.totalEvents} />
        <StatCard label="Published" value={analytics?.publishedCount} />
        <StatCard label="Registrations" value={analytics?.totalRegistrations} accent />
        <StatCard label="Checked in" value={analytics?.checkedInCount} />
      </div>

      <div className="orgh-grid">
        <section className="orgh-chart-section">
          <div className="row--between orgh-section-head">
            <h2 className="orgh-section-title">Registrations — last 14 days</h2>
          </div>
          <BarChart trend={analytics?.registrationTrend} />
        </section>

        <div className="orgh-side">
          <section>
            <div className="row--between orgh-section-head">
              <h2 className="orgh-section-title">Upcoming events</h2>
              <Link to="/dashboard/events" className="btn btn--quiet btn--sm">View all</Link>
            </div>
            {!analytics ? (
              <div className="orgh-list">
                {[1, 2].map((i) => (
                  <div key={i} className="orgh-event-row orgh-event-row--skeleton">
                    <span className="skeleton skeleton--date" />
                    <span className="skeleton skeleton--text" />
                  </div>
                ))}
              </div>
            ) : analytics.upcoming.length === 0 ? (
              <p className="orgh-empty">No upcoming published events.</p>
            ) : (
              <div className="orgh-list">
                {analytics.upcoming.map((ev) => (
                  <div key={ev.id} className="orgh-event-row">
                    <span className="orgh-event-date">{fmtDate(ev.startsAt)}</span>
                    <span className="orgh-event-title">{ev.title}</span>
                    <span className="orgh-event-reg">{ev.registeredCount}/{ev.capacity}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="orgh-section-title orgh-section-head">Recent activity</h2>
            {!analytics ? (
              <div className="orgh-activity">
                {[1, 2, 3].map((i) => <div key={i} className="orgh-activity-row orgh-activity-row--skeleton"><span className="skeleton skeleton--text" /></div>)}
              </div>
            ) : analytics.recentActivity.length === 0 ? (
              <p className="orgh-empty">No registrations yet.</p>
            ) : (
              <div className="orgh-activity">
                {analytics.recentActivity.map((a, i) => (
                  <div key={i} className="orgh-activity-row">
                    <div className="orgh-activity-avatar">{a.name[0]}</div>
                    <div className="orgh-activity-body">
                      <span className="orgh-activity-name">{a.name}</span>
                      <span className="orgh-activity-meta">registered for {a.eventTitle}</span>
                    </div>
                    <span className="orgh-activity-time">{fmtTime(a.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
