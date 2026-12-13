import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, MapPin, Camera, Search, Bookmark, Info,
  LayoutGrid, List, Sparkles, ChevronDown, Music, Laptop, Palette, Trophy, PartyPopper, Utensils, Tag,
} from 'lucide-react'
import { CATEGORIES, statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { isRegistrationClosed, closedStatus } from '../utils/eventDate'
import { inlineText } from '../utils/richText'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'
import { PriorityBadge } from '../components/PlanGate'

const SORT_OPTIONS = [
  { value: 'date', label: 'Date (earliest)' },
  { value: 'date-desc', label: 'Date (latest)' },
  { value: 'popular', label: 'Most popular' },
  { value: 'capacity', label: 'Most spots left' },
  { value: 'name', label: 'Name A–Z' },
]

const CATEGORY_ICONS = {
  All: Sparkles,
  Music,
  Tech: Laptop,
  Arts: Palette,
  Sports: Trophy,
  Social: PartyPopper,
  Food: Utensils,
}

// Unparseable dates ("TBC") sort last in either direction.
const dateValue = (e) => {
  const t = Date.parse(e.date)
  return Number.isFinite(t) ? t : null
}

function dateBadge(dateStr) {
  const t = Date.parse(dateStr)
  if (!Number.isFinite(t)) return { month: 'TBC', day: '–' }
  const d = new Date(t)
  return {
    month: d.toLocaleDateString('en-GB', { month: 'short' }).replace('Sept', 'Sep').toUpperCase(),
    day: d.getDate(),
  }
}

export default function Events() {
  const navigate = useNavigate()
  const { events } = useEvents()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('date')
  const [view, setView] = useState('grid')
  const [saved, setSaved] = useState(() => new Set())
  const [photoModal, setPhotoModal] = useState(null)

  const toggleSaved = (id) => {
    setSaved((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filtered = events
    .filter((e) => {
      const matchCat = category === 'All' || e.category === category
      const matchSearch =
        !search ||
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.description.toLowerCase().includes(search.toLowerCase())
      return matchCat && matchSearch
    })
    .sort((a, b) => {
      if (sort === 'capacity') return (b.capacity - b.registered) - (a.capacity - a.registered)
      if (sort === 'name') return a.title.localeCompare(b.title)
      if (sort === 'popular') {
        const ra = a.capacity > 0 ? a.registered / a.capacity : 0
        const rb = b.capacity > 0 ? b.registered / b.capacity : 0
        return rb - ra
      }
      const da = dateValue(a)
      const db = dateValue(b)
      if (da === null && db === null) return 0
      if (da === null) return 1
      if (db === null) return -1
      return sort === 'date-desc' ? db - da : da - db
    })

  const clearFilters = () => { setSearch(''); setCategory('All') }

  return (
    <div className="be-page p-2xl animate-fade-up">
      <div className="be-scribble" aria-hidden="true">
        <span>Events</span>
        <span>People</span>
        <span>Ideas</span>
        <span>Impact</span>
        <svg viewBox="0 0 90 14" width="90" height="14" fill="none">
          <path d="M2 10 C 25 2, 55 2, 88 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      <header className="be-header">
        <p className="be-eyebrow">EXPLORE · LEARN · PARTICIPATE · CONNECT</p>
        <h1 className="act-h1 be-h1 text-text-primary">Browse <span className="act-accent">Events</span></h1>
        <div className="be-header-row">
          <p className="act-subtitle be-subtitle">
            Discover exciting events happening on campus. Join, learn, and make unforgettable memories.
          </p>
        </div>
      </header>

      <div className="be-filter-row">
      <div className="be-chips" role="group" aria-label="Filter by category">
        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] ?? Tag
          const active = category === cat
          return (
            <button
              key={cat}
              type="button"
              className={`be-chip${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setCategory(cat)}
            >
              <Icon size={14} aria-hidden="true" />
              {cat}
            </button>
          )
        })}
      </div>
          <div className="be-hero-controls">
            <form role="search" className="be-search" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="be-search" className="be-sr-only">Search events</label>
              <Search size={16} className="be-search-icon" aria-hidden="true" />
              <input
                id="be-search"
                type="search"
                name="search"
                value={search}
                placeholder="Search events, clubs, or keywords..."
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <div className="be-sort">
              <label htmlFor="be-sort" className="be-sort-label">Sort by</label>
              <div className="be-select-wrap">
                <CalendarDays size={15} className="be-select-icon" aria-hidden="true" />
                <select id="be-sort" className="be-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown size={16} className="be-select-chevron" aria-hidden="true" />
              </div>
            </div>
          </div>
      </div>

      <div className="be-toolbar">
        <p className="be-count" aria-live="polite">
          {filtered.length} event{filtered.length !== 1 ? 's' : ''} found
        </p>
        <div className="be-view-toggle" role="group" aria-label="View">
          <button
            type="button"
            className={view === 'grid' ? 'is-active' : ''}
            aria-pressed={view === 'grid'}
            aria-label="Grid view"
            onClick={() => setView('grid')}
          >
            <LayoutGrid size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={view === 'list' ? 'is-active' : ''}
            aria-pressed={view === 'list'}
            aria-label="List view"
            onClick={() => setView('list')}
          >
            <List size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="be-empty animate-fade-in">
          <Search size={28} className="be-empty-icon" aria-hidden="true" />
          <p className="be-empty-title">No events match your filters</p>
          <button type="button" className="be-btn-outline" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <div className={view === 'list' ? 'be-list' : 'be-grid'}>
          {filtered.map((event, i) => {
            const isClosed = isRegistrationClosed(event)
            const sc = isClosed && event.status !== 'cancelled' ? closedStatus : statusConfig[event.status] ?? statusConfig.open
            const pct = event.capacity > 0 ? Math.round((event.registered / event.capacity) * 100) : 0
            const hasPhotos = Array.isArray(event.photos) && event.photos.length > 0
            const isFull = event.status === 'full'
            const isSaved = saved.has(event.id)
            const badge = dateBadge(event.date)
            const CatIcon = CATEGORY_ICONS[event.category] ?? Tag
            return (
              <article
                key={event.id}
                className={`be-card animate-fade-up delay-${Math.min(i * 100, 400)}`}
              >
                <div className="be-cover">
                  <img src={getEventCover(event)} alt={event.title} />
                  <div className="be-date" aria-hidden="true">
                    <span className="be-date-month">{badge.month}</span>
                    <span className="be-date-day">{badge.day}</span>
                  </div>
                  <div className="be-cover-actions">
                    {hasPhotos && (
                      <button
                        type="button"
                        className="be-icon-btn"
                        onClick={() => setPhotoModal({ event, idx: 0 })}
                        aria-label="View photos"
                      >
                        <Camera size={15} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className={`be-icon-btn${isSaved ? ' is-saved' : ''}`}
                      aria-pressed={isSaved}
                      aria-label={`Bookmark ${event.title}`}
                      onClick={() => toggleSaved(event.id)}
                    >
                      <Bookmark size={15} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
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

      {photoModal && (
        <PhotoModal
          photos={photoModal.event.photos}
          initialIndex={photoModal.idx}
          title={photoModal.event.title}
          onClose={() => setPhotoModal(null)}
        />
      )}
    </div>
  )
}
