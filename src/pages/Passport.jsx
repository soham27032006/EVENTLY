import { Link } from 'react-router-dom'
import { Badge } from '@figma/astraui'
import { Award, Printer, CalendarDays, Hourglass, TrendingUp, Clock, Hash, Ticket, ArrowRight, Trophy } from 'lucide-react'
import { awardTier } from '../utils/certificate'
import { useAuth } from '../context/AuthContext'
import { useCertificates } from '../context/CertificatesContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useEvents } from '../context/EventsContext'
import { formatCheckInTime } from '../utils/checkIn'
import { getEventCover } from '../utils/eventCover'

const hideBrokenImg = (e) => { e.currentTarget.style.visibility = 'hidden' }

// Activity Passport: built only from certificates the student imported (issued by
// organisers from real check-ins). Registrations appear only in the unverified
// "Awaiting certificate" list, which is never printed.
export default function Passport() {
  const { user } = useAuth()
  const { certificates } = useCertificates()
  const { getUserRegistrations } = useRegistrations()
  const { events } = useEvents()

  if (user?.role !== 'student') {
    return (
      <div className="p-2xl max-w-2xl mx-auto flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-secondary">The Activity Passport is for student accounts.</p>
      </div>
    )
  }

  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const isPast = (d) => {
    const t = Date.parse(d)
    return Number.isFinite(t) && t < startOfToday
  }
  const awaiting = getUserRegistrations(user.email, user.role).filter(
    r => isPast(r.eventDate) && !certificates.some(c => c.eventId === r.eventId)
  )

  // An event can have an attendance and an award certificate; count it once.
  const attended = certificates.filter((c, i) => certificates.findIndex(x => x.eventId === c.eventId) === i)

  const byCategory = Object.entries(
    attended.reduce((acc, c) => {
      const cat = c.category || 'Other'
      acc[cat] = (acc[cat] ?? 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])
  const byCheckIn = [...certificates].sort(
    (a, b) => (Date.parse(a.checkedInAt) || 0) - (Date.parse(b.checkedInAt) || 0)
  )
  const first = byCheckIn[0]
  const latest = byCheckIn[byCheckIn.length - 1]

  const coverFor = (c) => {
    const ev = (events ?? []).find(e => e.id === c.eventId)
    return getEventCover(ev ?? { category: c.category, slug: c.eventId, title: c.eventTitle })
  }

  const stats = [
    { icon: TrendingUp, label: 'Events attended', value: attended.length },
    { icon: CalendarDays, label: 'First event', value: first?.eventTitle ?? '—', sub: first?.eventDate },
    { icon: CalendarDays, label: 'Latest event', value: latest?.eventTitle ?? '—', sub: latest?.eventDate },
  ]

  return (
    <div className="pp-page p-2xl animate-fade-up">
      <div className="print-area pp-stack">
        <header className="pp-header">
          <div>
            <h1 className="act-h1 text-text-primary">Activity <span className="act-accent">Passport</span></h1>
            <p className="pp-subtitle">Events you attended, from certificates issued by organisers.</p>
            <p className="pp-user">{user.name} · {user.email}</p>
          </div>
          <button
            type="button"
            className="pp-btn-outline no-print"
            disabled={certificates.length === 0}
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" />
            Print transcript
          </button>
        </header>

        {certificates.length === 0 ? (
          <div className="pp-empty">
            <div className="pp-empty-circle" aria-hidden="true"><Award size={32} /></div>
            <div>
              <p className="pp-empty-title">No certificates yet</p>
              <p className="pp-empty-text">
                Certificates come from organisers. After you're checked in at an event, ask the organiser for your
                certificate link or QR, open it, and tap “Add to my Activity Passport”.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="pp-stats">
              {stats.map(({ icon: Icon, label, value, sub }) => (
                <div key={label} className="print-keep pp-card pp-stat">
                  <div className="pp-stat-head">
                    <span className="pp-stat-label">{label}</span>
                    <span className="pp-stat-tile"><Icon size={18} aria-hidden="true" /></span>
                  </div>
                  {typeof value === 'number' ? (
                    <p className="pp-stat-value">{value}</p>
                  ) : (
                    <div>
                      <p className="pp-stat-title">{value}</p>
                      {sub && <p className="pp-stat-sub">{sub}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="print-keep pp-card">
              <p className="pp-stat-label pp-cat-label">By category</p>
              <div className="pp-chips">
                {byCategory.map(([cat, n]) => (
                  <span key={cat} className="pp-chip-filled">{cat} · {n}</span>
                ))}
              </div>
            </div>

            <section aria-labelledby="pp-attended-title">
              <h2 id="pp-attended-title" className="pp-section-title">
                <Award size={20} aria-hidden="true" className="pp-accent-icon" />
                Attended events
              </h2>
              <ul className="pp-list">
                {certificates.map(c => (
                  <li key={c.cid} className="print-keep pp-ticket">
                    <img
                      src={coverFor(c)}
                      alt={`Cover for ${c.eventTitle}`}
                      className="pp-ticket-img no-print"
                      onError={hideBrokenImg}
                    />
                    <span className="pp-vdivider no-print" aria-hidden="true" />
                    <div className="pp-ticket-body">
                      <p className="pp-ticket-title">{c.eventTitle}</p>
                      <p className="pp-ticket-meta">
                        <CalendarDays size={14} aria-hidden="true" />
                        {c.eventDate}{c.category ? ` · ${c.category}` : ''}
                      </p>
                      <p className="pp-ticket-meta">
                        <Clock size={14} aria-hidden="true" />
                        Checked in {formatCheckInTime(c.checkedInAt)}
                      </p>
                      <p className="pp-ticket-meta pp-mono">
                        <Hash size={14} aria-hidden="true" />
                        {c.cid}
                      </p>
                      <div className="pp-chip-row">
                        {c.type === 'award' && (
                          <span className={`pp-award pp-award-${awardTier(c.awardTitle)}`}>
                            <Trophy size={12} aria-hidden="true" /> {c.awardTitle}
                          </span>
                        )}
                        {c.category && <span className="pp-chip">{c.category}</span>}
                      </div>
                    </div>
                    <Ticket className="pp-ticket-deco no-print" size={80} aria-hidden="true" />
                    <span className="pp-vdivider no-print" aria-hidden="true" />
                    <Link
                      className="pp-btn-outline pp-verify no-print"
                      to={`/verify#c=${c.payload}`}
                      aria-label={`Verify certificate for ${c.eventTitle}`}
                    >
                      Verify <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>

      {awaiting.length > 0 && (
        <section className="no-print" aria-labelledby="pp-awaiting-title">
          <h2 id="pp-awaiting-title" className="pp-section-title pp-section-title-tight">
            <Hourglass size={18} aria-hidden="true" className="pp-muted-icon" />
            Awaiting certificate
          </h2>
          <p className="pp-subtitle pp-awaiting-sub">
            Past registrations without a certificate. These aren't verified attendance.
          </p>
          <ul className="pp-list">
            {awaiting.map(r => (
              <li key={r.id} className="pp-card pp-awaiting">
                <div className="pp-ticket-body">
                  <p className="pp-ticket-title">{r.eventTitle}</p>
                  <p className="pp-ticket-meta">{r.eventDate}</p>
                  <p className="pp-ticket-meta">Ask the organiser for your certificate link</p>
                </div>
                <Badge label="Not verified" variant="default" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
