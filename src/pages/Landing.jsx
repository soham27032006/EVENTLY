import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, Users, TrendingUp, MapPin, Star, Camera, GraduationCap,
  Play, ArrowUp, Search, Info, Sparkles, Music, Laptop, Palette, Trophy, PartyPopper,
  Utensils, Tag, Clock,
} from 'lucide-react'
import { CATEGORIES, statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { isRegistrationClosed, closedStatus } from '../utils/eventDate'
import { inlineText } from '../utils/richText'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'
import { PriorityBadge } from '../components/PlanGate'


const STATS = [
  { label: 'Events this month', value: '48', change: '12%', icon: CalendarDays },
  { label: 'Students attending', value: '1,240', change: '18%', icon: Users },
  { label: 'Attendance rate', value: '87%', change: '5%', icon: TrendingUp },
  { label: 'New this week', value: '9', change: '50%', icon: Star },
]

const FEATURES = [
  { icon: CalendarDays, title: 'Discover Events', body: 'Browse all campus events in one place — filtered by category, date, or availability.' },
  { icon: Star, title: 'Register Instantly', body: 'One-click registration with a QR ticket delivered immediately. No queues, no paper.' },
  { icon: TrendingUp, title: 'Track Attendance', body: 'See your full event history, hours logged, and feedback given — all in your dashboard.' },
]

// Same icon set as the Browse Events page so chips and card tags match.
const CATEGORY_ICONS = {
  All: Sparkles,
  Music,
  Tech: Laptop,
  Arts: Palette,
  Sports: Trophy,
  Social: PartyPopper,
  Food: Utensils,
}

const GRID_LIMIT = 6

function dateBadge(dateStr) {
  const t = Date.parse(dateStr)
  if (!Number.isFinite(t)) return { month: 'TBC', day: '–' }
  const d = new Date(t)
  return {
    month: d.toLocaleDateString('en-GB', { month: 'short' }).replace('Sept', 'Sep').toUpperCase(),
    day: d.getDate(),
  }
}

const percent = (e) => (e.capacity > 0 ? Math.round((e.registered / e.capacity) * 100) : 0)

// First open event that is still ahead (earliest first); falls back to any open event.
function pickFeatured(events) {
  const open = events.filter((e) => e.status === 'open')
  const now = Date.now()
  const upcoming = open
    .filter((e) => Number.isFinite(Date.parse(e.date)) && Date.parse(e.date) >= now)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  return upcoming[0] ?? open[0] ?? null
}

// Every event happening from today through the next 7 days (earliest first),
// for the rotating "Featured this week" slot. Falls back to the single pick.
function pickFeaturedWeek(events) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = start.getTime() + 8 * 24 * 60 * 60 * 1000
  const week = events
    .filter((e) => e.status !== 'cancelled' && e.status !== 'ended')
    .filter((e) => {
      const t = Date.parse(e.date)
      return Number.isFinite(t) && t >= start.getTime() && t < end
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  if (week.length) return week
  const one = pickFeatured(events)
  return one ? [one] : []
}

const FEATURE_ROTATE_MS = 5000

export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { events } = useEvents()
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [photoModal, setPhotoModal] = useState(null)

  const filtered = events.filter((e) => {
    const matchCat = activeCategory === 'All' || e.category === activeCategory
    const matchSearch = !search || e.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })
  const visible = filtered.slice(0, GRID_LIMIT)
  const weekEvents = pickFeaturedWeek(events)
  const [featureIndex, setFeatureIndex] = useState(0)
  const [featurePaused, setFeaturePaused] = useState(false)
  const featured = weekEvents.length ? weekEvents[featureIndex % weekEvents.length] : null

  // Auto-advance through this week's events; paused on hover/focus and for reduced motion.
  useEffect(() => {
    if (weekEvents.length < 2 || featurePaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setFeatureIndex((i) => (i + 1) % weekEvents.length), FEATURE_ROTATE_MS)
    return () => clearInterval(id)
  }, [weekEvents.length, featurePaused])

  const seeFeatured = () => {
    const el = document.getElementById('hm-featured')
    if (el) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      return
    }
    // No featured block rendered: open a random live event instead.
    const pool = events.filter((e) => e.status !== 'cancelled')
    const pick = pool[Math.floor(Math.random() * pool.length)]
    navigate(pick ? `/events/${pick.slug}` : '/events')
  }

  return (
    <>
    <div className="hm-page">
      {/* ---------- Hero ---------- */}
      <section className="hm-hero" aria-labelledby="hm-hero-title">
        <div className="hm-hero-bg" aria-hidden="true" />
        <div className="hm-hero-scrim" aria-hidden="true" />
        <div className="hm-hero-sparkles" aria-hidden="true">
          <Sparkles size={18} className="hm-spark hm-spark--1" />
          <Sparkles size={12} className="hm-spark hm-spark--2" />
          <Sparkles size={22} className="hm-spark hm-spark--3" />
          <Sparkles size={14} className="hm-spark hm-spark--4" />
        </div>

        <div className="hm-hero-inner animate-fade-up">
          <p className="hm-eyebrow">Campus Event Platform</p>
          <p className="hm-logo">
            <span className="pr-logo-mark hm-logo-mark"><GraduationCap size={22} aria-hidden="true" /></span>
            <span>Event<span className="act-accent">ly</span></span>
          </p>
          <h1 id="hm-hero-title" className="hm-h1">
            Discover what's happening <span className="act-accent">on campus</span>
          </h1>
          <p className="hm-hero-sub">
            Find events, register in seconds, and get a QR ticket straight to your phone.
            From hackathons to DJ nights — it's all here.
          </p>
          <div className="hm-hero-actions">
            <button type="button" className="hm-btn-primary" onClick={() => navigate('/events')}>
              Browse events <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="hm-btn-glass" onClick={seeFeatured}>
              <Play size={14} aria-hidden="true" /> See featured
            </button>
          </div>

          {user && (
            <div className="hm-welcome">
              <span className="hm-avatar" aria-hidden="true">
                {(user.name || '?').trim().charAt(0).toUpperCase()}
              </span>
              <span>
                Welcome back, <strong>{user.name.split(' ')[0]}</strong>
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="hm-stats-wrap" aria-label="Platform stats">
        <ul className="hm-stats">
          {STATS.map(({ label, value, change, icon: Icon }, i) => (
            <li key={label} className={`hm-stat animate-fade-up delay-${(i + 1) * 100}`}>
              <span className="hm-stat-icon" aria-hidden="true"><Icon size={20} /></span>
              <div className="hm-stat-text">
                <div className="hm-stat-row">
                  <span className="hm-stat-value">{value}</span>
                  <span className="hm-delta" aria-label={`up ${change}`}>
                    <ArrowUp size={11} aria-hidden="true" />{change}
                  </span>
                </div>
                <p className="hm-stat-label">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Featured ---------- */}
      {featured && (
        <section id="hm-featured" className="hm-section" aria-labelledby="hm-featured-title">
          <div className="hm-section-head">
            <h2 id="hm-featured-title" className="hm-h2">
              <Sparkles size={22} className="hm-h2-icon" aria-hidden="true" />
              Featured <span className="act-accent">this week</span>
            </h2>
            <Link to="/events" className="hm-link">
              See all events <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {(() => {
            const featuredClosed = isRegistrationClosed(featured)
            const sc = featuredClosed && featured.status !== 'cancelled' ? closedStatus : statusConfig[featured.status] ?? statusConfig.open
            const pct = percent(featured)
            const CatIcon = CATEGORY_ICONS[featured.category] ?? Tag
            const badge = dateBadge(featured.date)
            return (
              <article
                key={featured.id}
                className="hm-feature animate-fade-up"
                onMouseEnter={() => setFeaturePaused(true)}
                onMouseLeave={() => setFeaturePaused(false)}
                onFocus={() => setFeaturePaused(true)}
                onBlur={() => setFeaturePaused(false)}
              >
                <div className="hm-feature-cover">
                  <img src={getEventCover(featured)} alt={featured.title} />
                  <div className="be-date" aria-hidden="true">
                    <span className="be-date-month">{badge.month}</span>
                    <span className="be-date-day">{badge.day}</span>
                  </div>
                </div>
                <div className="hm-feature-body">
                  <div className="be-tags">
                    <span className={`be-status be-status--${sc.variant}`}>{sc.label}</span>
                    <span className={`be-cat be-cat--${String(featured.category).toLowerCase()}`}>
                      <CatIcon size={12} aria-hidden="true" />
                      {featured.category}
                    </span>
                    <PriorityBadge email={featured.createdByEmail} />
                  </div>
                  <h3 className="hm-feature-title">{featured.title}</h3>
                  {featured.description ? (
                    <p className="hm-feature-desc">{inlineText(featured.description)}</p>
                  ) : null}
                  <div className="be-meta">
                    <div className="be-meta-row">
                      <CalendarDays size={14} aria-hidden="true" />
                      <span>{featured.date}</span>
                    </div>
                    <div className="be-meta-row">
                      <Clock size={14} aria-hidden="true" />
                      <span>{featured.time}</span>
                    </div>
                    <div className="be-meta-row">
                      <MapPin size={14} aria-hidden="true" />
                      <span>{featured.location}</span>
                    </div>
                  </div>
                  <div>
                    <div className="be-progress-head">
                      <span>{featured.registered}/{featured.capacity} registered</span>
                      <span>{pct}%</span>
                    </div>
                    <div
                      className="be-progress"
                      role="progressbar"
                      aria-label={`${featured.title} registrations`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(pct, 100)}
                    >
                      <div className="be-progress-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </div>
                  <div className="be-actions">
                    <button
                      type="button"
                      className="be-btn-primary"
                      onClick={() => navigate(`/events/${featured.slug}`)}
                      disabled={featuredClosed}
                    >
                      {featuredClosed ? 'Registration Closed' : 'Register'}
                      {!featuredClosed && <ArrowRight size={14} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      className="be-btn-text"
                      onClick={() => navigate(`/events/${featured.slug}`)}
                    >
                      <Info size={14} aria-hidden="true" /> Details
                    </button>
                  </div>
                </div>
              </article>
            )
          })()}
          {weekEvents.length > 1 && (
            <div className="hm-feature-dots" role="group" aria-label="This week's events">
              {weekEvents.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  className={`hm-feature-dot${i === featureIndex % weekEvents.length ? ' is-active' : ''}`}
                  aria-label={`Show ${e.title}`}
                  aria-pressed={i === featureIndex % weekEvents.length}
                  onClick={() => setFeatureIndex(i)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ---------- Upcoming events ---------- */}
      <section className="hm-section" aria-labelledby="hm-upcoming-title">
        <div className="hm-section-head hm-section-head--stack">
          <div>
            <h2 id="hm-upcoming-title" className="hm-h2">
              Upcoming <span className="act-accent">events</span>
            </h2>
            <p className="act-subtitle">Search by name or pick a category to narrow things down.</p>
          </div>
          <form role="search" className="be-search hm-search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="hm-search" className="be-sr-only">Search events</label>
            <Search size={16} className="be-search-icon" aria-hidden="true" />
            <input
              id="hm-search"
              type="search"
              name="search"
              value={search}
              placeholder="Search events…"
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
        </div>

        <div className="be-chips hm-chips" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] ?? Tag
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                className={`be-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setActiveCategory(cat)}
              >
                <Icon size={14} aria-hidden="true" />
                {cat}
              </button>
            )
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="be-empty animate-fade-in">
            <CalendarDays size={28} className="be-empty-icon" aria-hidden="true" />
            <p className="be-empty-title">No events match your search.</p>
          </div>
        ) : (
          <div className="hm-grid">
            {visible.map((event, i) => {
              const isClosed = isRegistrationClosed(event)
              const sc = isClosed && event.status !== 'cancelled' ? closedStatus : statusConfig[event.status] ?? statusConfig.open
              const pct = percent(event)
              const hasPhotos = Array.isArray(event.photos) && event.photos.length > 0
              const isFull = event.status === 'full'
              const badge = dateBadge(event.date)
              const CatIcon = CATEGORY_ICONS[event.category] ?? Tag
              return (
                <article key={event.id} className={`be-card animate-fade-up delay-${Math.min(i * 100, 400)}`}>
                  <div className="be-cover">
                    <img src={getEventCover(event)} alt={event.title} />
                    <div className="be-date" aria-hidden="true">
                      <span className="be-date-month">{badge.month}</span>
                      <span className="be-date-day">{badge.day}</span>
                    </div>
                    {hasPhotos && (
                      <div className="be-cover-actions">
                        <button
                          type="button"
                          className="be-icon-btn"
                          onClick={() => setPhotoModal({ event, idx: 0 })}
                          aria-label={`View photos of ${event.title}`}
                        >
                          <Camera size={15} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="be-body">
                    <div className="be-tags">
                      <span className={`be-status be-status--${sc.variant}`}>{sc.label}</span>
                      <span className={`be-cat be-cat--${String(event.category).toLowerCase()}`}>
                        <CatIcon size={12} aria-hidden="true" />
                        {event.category}
                      </span>
                      <PriorityBadge email={event.createdByEmail} />
                    </div>

                    <div>
                      <h3 className="be-title">{event.title}</h3>
                      {event.description ? <p className="be-desc">{inlineText(event.description)}</p> : null}
                    </div>

                    <div className="be-meta">
                      <div className="be-meta-row">
                        <CalendarDays size={14} aria-hidden="true" />
                        <span>{event.date} · {event.time}</span>
                      </div>
                      <div className="be-meta-row">
                        <MapPin size={14} aria-hidden="true" />
                        <span>{event.location}</span>
                      </div>
                    </div>

                    <div>
                      <div className="be-progress-head">
                        <span>{event.registered}/{event.capacity} registered</span>
                        <span>{pct}%</span>
                      </div>
                      <div
                        className="be-progress"
                        role="progressbar"
                        aria-label={`${event.title} registrations`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.min(pct, 100)}
                      >
                        <div className="be-progress-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </div>

                    <div className="be-actions">
                      <button
                        type="button"
                        className="be-btn-primary"
                        disabled={isFull || isClosed}
                        onClick={() => navigate(`/events/${event.slug}`)}
                      >
                        {isClosed ? 'Registration Closed' : isFull ? 'Event Full' : 'Register'}
                        {!isFull && !isClosed && <ArrowRight size={14} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        className="be-btn-text"
                        onClick={() => navigate(`/events/${event.slug}`)}
                      >
                        <Info size={14} aria-hidden="true" />
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {filtered.length > GRID_LIMIT && (
          <div className="hm-more">
            <Link to="/events" className="hm-btn-outline">
              View all {filtered.length} events <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {/* ---------- Why Evently ---------- */}
      <section className="hm-section" aria-labelledby="hm-why-title">
        <div className="hm-section-head">
          <h2 id="hm-why-title" className="hm-h2">
            Why <span className="act-accent">Evently?</span>
          </h2>
        </div>
        <div className="hm-features">
          {FEATURES.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className={`hm-feature-card animate-fade-up delay-${(i + 1) * 100}`}>
              <span className="hm-feature-icon" aria-hidden="true"><Icon size={22} /></span>
              <h3 className="hm-feature-card-title">{title}</h3>
              <p className="hm-feature-card-text">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="hm-section" aria-labelledby="hm-cta-title">
        <div className="hm-cta">
          <div>
            <h2 id="hm-cta-title" className="hm-cta-title">Ready to make campus life unforgettable?</h2>
            <p className="hm-cta-text">Grab a spot at your next event, or run your own with an organiser plan.</p>
          </div>
          <div className="hm-cta-actions">
            <button type="button" className="hm-btn-light" onClick={() => navigate('/events')}>
              Browse events <ArrowRight size={16} aria-hidden="true" />
            </button>
            <Link to="/pricing" className="hm-btn-glass">Plans for organisers</Link>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="hm-footer">
        <p>© 2026 Evently · Campus Event Platform</p>
        <div className="hm-footer-links">
          <Link to="/pricing" className="hm-footer-link">Plans for organisers</Link>
          <p>Built for the web dev course final project</p>
        </div>
      </footer>
    </div>

    {/* Outside .hm-page so the section layout rules never reach the fixed modal. */}
    {photoModal && (
      <PhotoModal
        photos={photoModal.event.photos}
        initialIndex={photoModal.idx}
        title={photoModal.event.title}
        onClose={() => setPhotoModal(null)}
      />
    )}
    </>
  )
}
