import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api.js'
import { categories } from '../../mock/events.js'
import './BrowseEvents.css'

const PAGE_SIZE = 12

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}

function EventGridCard({ event }) {
  const bg = event.coverImageUrl || null
  return (
    <Link to={`/events/${event.slug}`} className="egc">
      <div className="egc__media">
        {bg && <img src={bg} alt="" className="egc__img" />}
        <div className="egc__scrim" />
        {event.status !== 'published' && (
          <span className="egc__status-pill egc__status-pill--completed">Completed</span>
        )}
        <div className="egc__body">
          <span className="egc__badge">{event.category}</span>
          <h3 className="egc__title">{event.title}</h3>
          <p className="egc__date">{fmtDate(event.startsAt)}</p>
          {event.venue?.name && <p className="egc__venue">{event.venue.name}</p>}
        </div>
      </div>
    </Link>
  )
}

function SkeletonCard() {
  return <div className="egc egc--skeleton" />
}

export default function BrowseEvents() {
  const [allEvents, setAllEvents] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')
  const [activeCategory, setActiveCategory] = useState('All events')
  const [sort, setSort] = useState('soonest')
  const [includePast, setIncludePast] = useState(false)
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    api.events.list({ limit: 200 }).then((res) => {
      if (res.error) setError(res.error.message)
      else { setAllEvents(res.data); setError(null) }
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    if (!allEvents) return []
    let r = allEvents
    if (!includePast) r = r.filter((e) => e.status === 'published')
    if (q) {
      const lq = q.toLowerCase()
      r = r.filter((e) => e.title.toLowerCase().includes(lq) || e.summary.toLowerCase().includes(lq))
    }
    if (activeCategory !== 'All events') r = r.filter((e) => e.category === activeCategory)
    r = [...r].sort((a, b) =>
      sort === 'soonest'
        ? new Date(a.startsAt) - new Date(b.startsAt)
        : new Date(b.createdAt) - new Date(a.createdAt),
    )
    return r
  }, [allEvents, q, activeCategory, sort, includePast])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function clearFilters() { setQ(''); setActiveCategory('All events'); setSort('soonest'); setIncludePast(false); setPage(1) }

  return (
    <div className="page be">
      <div className="be-header">
        <h1 className="be-title">All events</h1>
        <p className="be-count">
          {loading ? '' : `${filtered.length} event${filtered.length !== 1 ? 's' : ''}`}
        </p>
      </div>

      {/* filter bar */}
      <div className="be-filters">
        <div className="be-search-wrap">
          <span className="be-search-icon">⌕</span>
          <input
            className="be-search"
            type="search"
            placeholder="Search events..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
            aria-label="Search events"
          />
        </div>
        <div className="be-chips">
          {['All events', ...categories.filter((c) => c !== 'All events')].map((c) => (
            <button
              key={c}
              type="button"
              className={`chip${activeCategory === c ? ' chip--active' : ''}`}
              onClick={() => { setActiveCategory(c); setPage(1) }}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="be-sort-row">
          <select className="be-sort" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
            <option value="soonest">Soonest first</option>
            <option value="recent">Recently added</option>
          </select>
          <label className="be-past-toggle">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => { setIncludePast(e.target.checked); setPage(1) }}
            />
            Include past events
          </label>
        </div>
      </div>

      {/* results */}
      {loading ? (
        <div className="be-grid">
          {[1,2,3,4,5,6].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <div className="be-state">
          <p>{error}</p>
          <button className="btn btn--ghost" onClick={load}>Try again</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="be-state">
          <p className="be-state__title">No events match your filters</p>
          <button className="btn btn--ghost" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <>
          <div className="be-grid">
            {paged.map((ev) => <EventGridCard key={ev.id} event={ev} />)}
          </div>
          {totalPages > 1 && (
            <div className="be-pagination">
              <span className="be-pagination__info">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <div className="be-pagination__controls">
                <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>←</button>
                <span>{page} / {totalPages}</span>
                <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>→</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
