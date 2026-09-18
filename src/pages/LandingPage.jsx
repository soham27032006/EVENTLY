import { useEffect, useMemo, useState } from 'react'
import Hero from '../components/events/Hero.jsx'
import SearchBar from '../components/events/SearchBar.jsx'
import CategoryChips from '../components/events/CategoryChips.jsx'
import EventCard from '../components/events/EventCard.jsx'
import UpcomingRail from '../components/events/UpcomingRail.jsx'
import StatsStrip from '../components/events/StatsStrip.jsx'
import { SparkIcon } from '../components/Icons.jsx'
import { api } from '../services/api.js'
import { categories } from '../mock/events.js'
import './LandingPage.css'

export default function LandingPage() {
  const [activeCategory, setActiveCategory] = useState('All events')
  const [events, setEvents]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.events.list({ limit: 20 }).then((res) => {
      if (!res.error) setEvents(res.data)
      setLoading(false)
    })
  }, [])

  const filtered = useMemo(() => {
    if (activeCategory === 'All events') return events
    return events.filter((e) => e.category === activeCategory)
  }, [activeCategory, events])

  const featured = filtered.filter((e) => e.featured)
  const pool = featured.length ? featured : filtered
  const [large, ...rest] = pool
  const small = rest.slice(0, 2)

  return (
    <div className="page landing">
      <Hero />

      <div className="landing__search">
        <SearchBar />
      </div>

      <div className="landing__chips">
        <CategoryChips
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
        />
      </div>

      <section className="landing__discovery" aria-label="Featured events">
        <div className="landing__featured">
          <div className="row--between landing__featured-head">
            <h2 className="landing__section-eyebrow">
              <SparkIcon />
              FEATURED EVENTS
            </h2>
            <button type="button" className="btn btn--quiet btn--sm">
              View all →
            </button>
          </div>

          {loading ? (
            <div className="landing__skeleton-grid">
              {[1, 2, 3].map((i) => (
                <div key={i} className="landing__skeleton-card" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card empty-state landing__empty">
              <h3 className="empty-state__title">Nothing here yet</h3>
              <p className="empty-state__line">
                No events in this category right now — try another filter.
              </p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setActiveCategory('All events')}
              >
                Show all events
              </button>
            </div>
          ) : (
            <div className="landing__grid">
              {large && (
                <div className="landing__grid-large">
                  <EventCard event={large} variant="large" />
                </div>
              )}
              <div className="landing__grid-small">
                {small.map((e) => (
                  <EventCard key={e.id} event={e} variant="small" />
                ))}
              </div>
            </div>
          )}
        </div>

        <UpcomingRail />
      </section>

      <div className="landing__stats">
        <StatsStrip />
      </div>
    </div>
  )
}
