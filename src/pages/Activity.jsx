import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays, Ticket, TrendingUp, Clock, ArrowRight, Sparkles, Users,
  BarChart3, Heart, MapPin, ChevronDown,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useEvents } from '../context/EventsContext'
import { getEventCover, getRegCover } from '../utils/eventCover'
import { hasEventPassed } from '../utils/eventDate'

const DAY = 86_400_000

export default function Activity() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getUserRegistrations } = useRegistrations()
  const { events } = useEvents()
  const [filter, setFilter] = useState('all')
  const [liked, setLiked] = useState(() => new Set())

  const myRegs = user ? getUserRegistrations(user.email, user.role) : []
  const attended = myRegs.filter(r => r.attended).length
  const now = Date.now()
  const regPassed = (r) => hasEventPassed({ date: r.eventDate }, now)
  const comingUp = myRegs.filter(r => {
    const t = Date.parse(r.eventDate)
    return Number.isFinite(t) && !regPassed(r) && t <= now + 30 * DAY
  }).length

  const history = myRegs.filter(r => {
    if (filter === 'upcoming') return !r.attended && !regPassed(r)
    if (filter === 'past') return regPassed(r)
    if (filter === 'attended') return r.attended
    return true
  })

  const notRegisteredIds = new Set(myRegs.map(r => r.eventId))
  const suggested = events
    .filter(e => !notRegisteredIds.has(e.id) && e.status !== 'full' && e.status !== 'cancelled' && !hasEventPassed(e, now))
    .slice(0, 3)

  const toggleLike = (id) => setLiked(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  const stats = [
    { icon: Users, deco: Ticket, label: 'Total registrations', value: myRegs.length, caption: "Events you've registered for" },
    { icon: TrendingUp, deco: BarChart3, label: 'Events attended', value: attended, caption: "Events you've checked in to" },
    { icon: CalendarDays, deco: CalendarDays, label: 'Coming up', value: comingUp, caption: 'Events in the next 30 days' },
  ]

  return (
    <div className="act-page p-2xl animate-fade-up">
      <header className="act-header">
        <div>
          <h1 className="act-h1 text-text-primary">Activi<span className="act-accent">ty</span></h1>
          <p className="act-subtitle">Your campus event history and upcoming plans.</p>
        </div>
        <Link to="/events" className="act-btn-outline">
          <CalendarDays size={16} aria-hidden="true" />
          Browse events
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <div className="act-stats">
        {stats.map(({ icon: Icon, deco: Deco, label, value, caption }) => (
          <div key={label} className="act-card act-stat">
            <div className="act-stat-tile"><Icon size={22} aria-hidden="true" /></div>
            <div className="act-stat-body">
              <span className="act-stat-label">{label}</span>
              <span className="act-stat-value">{value}</span>
              <span className="act-stat-caption">{caption}</span>
            </div>
            <Deco className="act-stat-deco" size={72} aria-hidden="true" />
          </div>
        ))}
      </div>

      <section className="act-card" aria-labelledby="act-history-title">
        <div className="act-card-head">
          <h2 id="act-history-title" className="act-card-title">
            <Clock size={18} aria-hidden="true" className="act-muted-icon" />
            Registration history
          </h2>
          <div className="act-select-wrap">
            <label htmlFor="act-filter" className="act-sr-only">Filter registration history</label>
            <select id="act-filter" className="act-select" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">All events</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
              <option value="attended">Attended</option>
            </select>
            <ChevronDown size={16} aria-hidden="true" className="act-select-chevron" />
          </div>
        </div>

        {history.length === 0 ? (
          <div className="act-empty">
            <div className="act-empty-art" aria-hidden="true">
              <Sparkles size={16} className="act-spark act-spark-1" />
              <Sparkles size={12} className="act-spark act-spark-2" />
              <div className="act-empty-circle"><Ticket size={36} /></div>
            </div>
            <div>
              <p className="act-empty-title">No activity yet</p>
              <p className="act-empty-text">When you register for events, your activity will appear here.</p>
            </div>
            <button type="button" className="act-btn-primary" onClick={() => navigate('/events')}>
              Browse events
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <ul className="act-list">
            {history.map(reg => (
              <li key={reg.id} className="act-row">
                <img src={getRegCover(reg)} alt="" className="act-row-img" />
                <div className="act-row-body">
                  <p className="act-row-title">{reg.eventTitle}</p>
                  <p className="act-row-meta">{reg.eventDate} · {reg.eventLocation}</p>
                </div>
                <span className={`act-chip ${reg.attended ? 'act-chip-success' : ''}`}>
                  {reg.attended ? 'Attended' : regPassed(reg) ? 'Past' : 'Upcoming'}
                </span>
                <Link to={`/events/${reg.eventSlug}`} className="act-row-link" aria-label={`View ${reg.eventTitle}`}>
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {suggested.length > 0 && (
        <section aria-labelledby="act-suggest-title" className="act-suggest">
          <div className="act-suggest-head">
            <div>
              <h2 id="act-suggest-title" className="act-card-title">
                <Sparkles size={18} aria-hidden="true" className="act-accent" />
                You might also like
              </h2>
              <p className="act-suggest-sub">Discover popular events happening on your campus.</p>
            </div>
            <Link to="/events" className="act-link">
              See all events <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="act-grid">
            {suggested.map(event => {
              const isLiked = liked.has(event.id)
              return (
                <article key={event.id} className="act-card act-event">
                  <div className="act-event-cover">
                    <img src={getEventCover(event)} alt="" />
                    <button
                      type="button"
                      className={`act-heart ${isLiked ? 'is-liked' : ''}`}
                      aria-label={`Save ${event.title}`}
                      aria-pressed={isLiked}
                      onClick={() => toggleLike(event.id)}
                    >
                      <Heart size={16} aria-hidden="true" fill={isLiked ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="act-event-body">
                    <span className="act-chip">{event.category}</span>
                    <Link to={`/events/${event.slug}`} className="act-event-title">{event.title}</Link>
                    <p className="act-event-meta">
                      <CalendarDays size={14} aria-hidden="true" />
                      {event.date}{event.time ? ` · ${event.time}` : ''}
                    </p>
                    {event.location && (
                      <p className="act-event-meta">
                        <MapPin size={14} aria-hidden="true" />
                        {event.location}
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
