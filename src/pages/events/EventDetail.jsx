import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import './EventDetail.css'

function fmtDateRange(s, e) {
  const start = new Date(s)
  const end   = e ? new Date(e) : null
  const dateStr = start.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const timeStr = start.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
  const endStr  = end ? ` – ${end.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}` : ''
  return `${dateStr} · ${timeStr}${endStr}`
}
function durLabel(s, e) {
  if (!e) return null
  const mins = Math.round((new Date(e) - new Date(s)) / 60000)
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60), m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}
function regDeadlineLabel(iso) {
  const d = new Date(iso)
  const now = new Date()
  if (d < now) return { label: `Registration closed on ${d.toLocaleDateString('en', { month: 'short', day: 'numeric' })}`, closed: true }
  const days = Math.ceil((d - now) / 86400000)
  return { label: `Registration closes in ${days} day${days !== 1 ? 's' : ''}`, closed: false }
}

function CapacityMeter({ registered, capacity }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0
  const full   = pct >= 100
  const amber  = pct >= 90 && !full
  return (
    <div>
      <div
        className="ed-cap-track"
        role="progressbar"
        aria-valuenow={registered}
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-label={`${registered} of ${capacity} spots filled`}
      >
        <div className={`ed-cap-fill${full ? ' ed-cap-fill--full' : amber ? ' ed-cap-fill--amber' : ''}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="ed-cap-label">{full ? 'Full' : `${registered} of ${capacity} spots filled`}</p>
    </div>
  )
}

function ActionCard({ event, myReg, isFull }) {
  const { isLoggedIn, role } = useAuth()
  const deadline = regDeadlineLabel(event.registrationClosesAt)
  const open = !deadline.closed && event.status === 'published'

  if (event.status === 'cancelled') {
    return <div className="ed-notice ed-notice--danger">This event was cancelled.</div>
  }
  if (event.status === 'completed') {
    return (
      <div className="ed-notice ed-notice--grey">
        This event has ended.
        {myReg && myReg.checkedInAt && (
          <Link to={`/tickets/${myReg.id}`} className="btn btn--ghost btn--sm" style={{ marginTop: 8 }}>View ticket</Link>
        )}
      </div>
    )
  }
  if (role === 'organizer') {
    return <Link to={`/dashboard/events/${event.id}`} className="btn btn--ghost">Manage event</Link>
  }
  if (myReg) {
    return (
      <div className="ed-already-reg">
        <span className="status-pill status--published">Registered</span>
        <Link to={`/tickets/${myReg.id}`} className="btn btn--ghost btn--sm">View ticket →</Link>
      </div>
    )
  }
  if (!open) {
    return (
      <div>
        <button className="btn btn--primary" disabled style={{ width: '100%' }}>Registration closed</button>
        <p className="ed-deadline">{deadline.label}</p>
      </div>
    )
  }
  if (isFull) {
    return (
      <div>
        <Link to={`/events/${event.slug}/register`} className="btn btn--primary" style={{ display: 'block', textAlign: 'center' }}>
          Join waitlist
        </Link>
        <p className="ed-helper">A spot may open up if someone cancels.</p>
      </div>
    )
  }
  return (
    <div>
      <Link
        to={isLoggedIn ? `/events/${event.slug}/register` : `/login?return=/events/${event.slug}/register`}
        className="btn btn--primary"
        style={{ display: 'block', textAlign: 'center' }}
      >
        Register
      </Link>
      {!deadline.closed && <p className="ed-deadline">{deadline.label}</p>}
    </div>
  )
}

export default function EventDetail() {
  const { slug } = useParams()
  const { user, isLoggedIn } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const heroRef = useRef(null)
  const [showStickyBar, setShowStickyBar] = useState(false)

  const [event, setEvent]   = useState(null)
  const [myReg, setMyReg]   = useState(null)
  const [more, setMore]     = useState([])
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    api.events.get(slug).then((res) => {
      if (res.error) { setNotFound(true); return }
      setEvent(res.data)
      api.events.list({ limit: 20 }).then((r) => {
        if (!r.error) setMore(r.data.filter((e) => e.id !== res.data.id).slice(0, 3))
      })
    })
  }, [slug])

  useEffect(() => {
    if (!isLoggedIn || !event) { setMyReg(null); return }
    api.registrations.listByUser(user.id).then((res) => {
      if (!res.error) {
        const found = res.data.find((r) => r.eventId === event.id && r.status !== 'cancelled')
        setMyReg(found || null)
      }
    })
  }, [isLoggedIn, user?.id, event?.id])

  // sticky bar on mobile
  useEffect(() => {
    if (!heroRef.current) return
    const obs = new IntersectionObserver(([e]) => setShowStickyBar(!e.isIntersecting), { threshold: 0 })
    obs.observe(heroRef.current)
    return () => obs.disconnect()
  }, [event])

  function copyLink() {
    navigator.clipboard.writeText(window.location.href)
      .then(() => toast({ message: 'Link copied to clipboard.' }))
  }

  function addToCalendar() {
    if (!event) return
    downloadIcs(event)
  }

  if (notFound) {
    return (
      <div className="page ed-notfound">
        <h2>Event not found</h2>
        <Link to="/events" className="btn btn--ghost">← Browse events</Link>
      </div>
    )
  }
  if (!event) {
    return (
      <div className="page">
        <div className="ed-skeleton-hero" />
        <div className="ed-skeleton-body" />
      </div>
    )
  }

  const isFull = event.registeredCount >= event.capacity
  const deadline = regDeadlineLabel(event.registrationClosesAt)

  return (
    <div className="page ed">
      {/* full-width hero */}
      <div className="ed-hero" ref={heroRef}>
        {event.coverImageUrl && <img src={event.coverImageUrl} alt="" className="ed-hero__img" />}
        <div className="ed-hero__scrim" />
        {event.status !== 'published' && (
          <span className="ed-hero__status">{event.status}</span>
        )}
        <div className="ed-hero__body">
          <span className="ed-hero__badge">{event.category}</span>
          <h1 className="ed-hero__title">{event.title}</h1>
        </div>
      </div>

      {/* two-column body */}
      <div className="ed-layout">
        {/* left */}
        <div className="ed-main">
          {/* meta list */}
          <div className="ed-meta-list">
            <div className="ed-meta-row"><span className="ed-meta-icon">📅</span><span>{fmtDateRange(event.startsAt, event.endsAt)}</span></div>
            {durLabel(event.startsAt, event.endsAt) && (
              <div className="ed-meta-row"><span className="ed-meta-icon">⏱</span><span>{durLabel(event.startsAt, event.endsAt)}</span></div>
            )}
            {event.venue?.name && (
              <div className="ed-meta-row">
                <span className="ed-meta-icon">📍</span>
                <span>{event.venue.name}{event.venue.address ? `, ${event.venue.address}` : ''}{event.venue.city ? `, ${event.venue.city}` : ''}</span>
              </div>
            )}
          </div>

          {/* about */}
          <div className="ed-about">
            <h2 className="ed-about__heading">About this event</h2>
            <p className="ed-about__summary">{event.summary}</p>
            {event.description && (
              <div className="ed-about__description">
                {event.description.split('\n').map((p, i) => p ? <p key={i}>{p}</p> : <br key={i} />)}
              </div>
            )}
          </div>

          {/* share row */}
          <div className="ed-share">
            <button type="button" className="btn btn--ghost btn--sm" onClick={copyLink}>Copy link</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={addToCalendar}>Add to calendar</button>
          </div>
        </div>

        {/* right — sticky card */}
        <aside className="ed-aside">
          <div className="ed-aside-card">
            <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
            <p className={`ed-deadline${deadline.closed ? ' ed-deadline--amber' : ''}`}>{deadline.label}</p>
            <p className="ed-free">Free</p>
            <div className="ed-action-wrap">
              <ActionCard event={event} myReg={myReg} isFull={isFull} />
            </div>
          </div>
        </aside>
      </div>

      {/* sticky mobile bar */}
      {showStickyBar && event.status === 'published' && !myReg && (
        <div className="ed-sticky-bar">
          <span className="ed-sticky-cap">{event.registeredCount}/{event.capacity} registered</span>
          <ActionCard event={event} myReg={myReg} isFull={isFull} />
        </div>
      )}

      {/* more events */}
      {more.length > 0 && (
        <section className="ed-more">
          <h2 className="ed-more__heading">More events</h2>
          <div className="ed-more__grid">
            {more.map((ev) => (
              <Link key={ev.id} to={`/events/${ev.slug}`} className="egc">
                <div className="egc__media">
                  {ev.coverImageUrl && <img src={ev.coverImageUrl} alt="" className="egc__img" />}
                  <div className="egc__scrim" />
                  <div className="egc__body">
                    <span className="egc__badge">{ev.category}</span>
                    <h3 className="egc__title">{ev.title}</h3>
                    <p className="egc__date">{new Date(ev.startsAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function pad2(n) { return String(n).padStart(2, '0') }
function isoToIcs(iso) {
  const d = new Date(iso)
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth()+1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
}
function escIcs(s) { return (s || '').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n') }

function downloadIcs(event) {
  const uid = `${event.id}@evently.app`
  const now  = isoToIcs(new Date().toISOString())
  const start = isoToIcs(event.startsAt)
  const end   = event.endsAt ? isoToIcs(event.endsAt) : start
  const venue = [event.venue?.name, event.venue?.address, event.venue?.city].filter(Boolean).join(', ')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Evently//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escIcs(event.title)}`,
    `LOCATION:${escIcs(venue)}`,
    `DESCRIPTION:${escIcs(event.summary)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${event.slug ?? event.id}.ics`
  a.click()
  URL.revokeObjectURL(a.href)
}
