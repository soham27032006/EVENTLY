import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { api } from '../../../services/api.js'
import { subscribe } from '../../../services/storage.js'
import './WorkspaceOverview.css'

function fmt(val) { return val == null ? '—' : val }

function StatCard({ label, value, accent }) {
  return (
    <div className="ov-stat">
      <span className="ov-stat__label">{label}</span>
      <span className={`ov-stat__value${accent ? ' ov-stat__value--accent' : ''}`}>{fmt(value)}</span>
    </div>
  )
}

function BarChart({ data, label }) {
  const max = Math.max(...data.map((d) => d.count), 1)
  const hasData = data.some((d) => d.count > 0)
  if (!hasData) return <p className="ov-empty">No check-ins yet</p>
  return (
    <div className="ov-chart" aria-label={label}>
      {data.filter((d) => d.count > 0 || data.indexOf(d) % 3 === 0).map((d, i) => (
        <div key={i} className="ov-chart__col" title={`${d.hour}:00 — ${d.count}`}>
          <div className="ov-chart__bar" style={{ height: `${Math.round((d.count / max) * 100)}%` }} />
          {i % 6 === 0 && <span className="ov-chart__label">{d.hour}h</span>}
        </div>
      ))}
    </div>
  )
}

function StackedBar({ registered, waitlisted, cancelled }) {
  const total = registered + waitlisted + cancelled
  if (total === 0) return <p className="ov-empty">No registrations yet</p>
  const rPct = Math.round((registered / total) * 100)
  const wPct = Math.round((waitlisted / total) * 100)
  const cPct = 100 - rPct - wPct
  return (
    <div>
      <div className="ov-stack-bar">
        {registered > 0 && <div className="ov-stack__seg ov-stack__seg--confirmed" style={{ width: `${rPct}%` }} />}
        {waitlisted > 0 && <div className="ov-stack__seg ov-stack__seg--waitlisted" style={{ width: `${wPct}%` }} />}
        {cancelled > 0  && <div className="ov-stack__seg ov-stack__seg--cancelled"  style={{ width: `${cPct}%` }} />}
      </div>
      <div className="ov-stack-legend">
        <span className="ov-legend-item ov-legend-item--confirmed">Confirmed {registered}</span>
        <span className="ov-legend-item ov-legend-item--waitlisted">Waitlisted {waitlisted}</span>
        <span className="ov-legend-item ov-legend-item--cancelled">Cancelled {cancelled}</span>
      </div>
    </div>
  )
}

export default function WorkspaceOverview() {
  const { id } = useParams()
  const { event } = useOutletContext()
  const [analytics, setAnalytics] = useState(null)

  function load() {
    api.analytics.event(id).then((res) => {
      if (!res.error) setAnalytics(res.data)
    })
  }

  useEffect(() => {
    load()
    return subscribe(() => load())
  }, [id])

  const cap = analytics?.capacity ?? event?.capacity ?? 0
  const reg = analytics?.registeredCount ?? 0
  const ci  = analytics?.checkedInCount ?? 0
  const pct = cap > 0 ? Math.round((reg / cap) * 100) : 0
  const ciFull = pct >= 100
  const ciAmber = pct >= 90 && !ciFull
  const rate = analytics?.checkInRate ?? 0

  return (
    <div className="ov">
      {/* stat row */}
      <div className="ov-stats">
        <StatCard label="Registered" value={analytics ? reg : null} />
        <StatCard label="Checked in" value={analytics ? ci : null} accent />
        <StatCard label="Capacity" value={analytics ? cap : null} />
        <StatCard label="Check-in rate" value={analytics ? `${rate}%` : null} />
      </div>

      {/* capacity meter */}
      <div className="ov-card">
        <h3 className="ov-card-title">Capacity</h3>
        <div className="ov-cap-track">
          <div
            className={`ov-cap-fill${ciFull ? ' ov-cap-fill--full' : ciAmber ? ' ov-cap-fill--amber' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="ov-cap-label">
          {ciFull ? 'Full' : `${reg} of ${cap} spots filled`}
        </p>
        {!ciFull && cap > 0 && (
          <p className="ov-cap-remaining">{cap - reg} remaining</p>
        )}
      </div>

      <div className="ov-row-2">
        {/* check-ins by hour */}
        <div className="ov-card">
          <h3 className="ov-card-title">Check-ins by hour</h3>
          {analytics
            ? <BarChart data={analytics.byHour} label="Check-ins per hour" />
            : <div className="ov-chart ov-chart--skeleton" />
          }
        </div>

        {/* registration breakdown */}
        <div className="ov-card">
          <h3 className="ov-card-title">Registration status</h3>
          {analytics
            ? <StackedBar
                registered={analytics.registeredCount}
                waitlisted={analytics.waitlistedCount}
                cancelled={analytics.cancelledCount}
              />
            : <div className="skeleton" style={{ height: 20, width: '100%', borderRadius: 4 }} />
          }
        </div>
      </div>

      {/* quick actions */}
      <div className="ov-actions">
        <Link to={`/dashboard/events/${id}/check-in`} className="btn btn--primary">
          Open check-in
        </Link>
        <Link to={`/dashboard/events/${id}/attendees`} className="btn btn--ghost">
          View attendees
        </Link>
      </div>
    </div>
  )
}
