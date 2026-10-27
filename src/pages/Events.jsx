import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Badge, SearchComponent, SelectField } from '@figma/astraui'
import { ArrowRight, CalendarDays, MapPin, Camera } from 'lucide-react'
import { CATEGORIES, statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'
import { PriorityBadge } from '../components/PlanGate'

const SORT_OPTIONS = [
  { value: 'date', label: 'Date (earliest)' },
  { value: 'capacity', label: 'Most spots left' },
  { value: 'name', label: 'Name A–Z' },
]

export default function Events() {
  const navigate = useNavigate()
  const { events } = useEvents()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('date')
  const [photoModal, setPhotoModal] = useState(null)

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
      return 0
    })

  return (
    <div className="p-2xl">
      <div className="mb-xl animate-fade-up">
        <h1 className="text-title text-text-primary">Browse Events</h1>
        <p className="text-label-sm text-text-secondary mt-xs">
          {events.length} events happening on campus
        </p>
      </div>

      <div className="flex flex-col gap-lg mb-xl animate-fade-up delay-100">
        <div className="events-toolbar flex gap-xl items-end">
          <div className="flex-1">
            <SearchComponent
              value={search}
              type="search"
              name="search"
              aria-label="Search events"
              placeholder="Search events…"
              onChange={setSearch}
              onSearch={setSearch}
            />
          </div>
          <div className="events-sort">
            <SelectField
              label="Sort by"
              options={SORT_OPTIONS}
              value={sort}
              onChange={setSort}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-sm">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)} className="focus:outline-none">
              <Badge label={cat} variant={category === cat ? 'brand' : 'default'} />
            </button>
          ))}
        </div>
      </div>

      <p className="text-label-sm text-text-secondary mb-lg animate-fade-in">
        {filtered.length} event{filtered.length !== 1 ? 's' : ''} found
      </p>

      {filtered.length === 0 ? (
        <div className="bg-surface-bg rounded-corner-lg p-2xl text-center animate-fade-in">
          <CalendarDays size={28} className="text-text-tertiary mx-auto mb-lg" />
          <p className="text-label text-text-secondary">No events match your search.</p>
          <Button
            variant="subtle"
            size="small"
            className="mt-lg"
            onClick={() => { setSearch(''); setCategory('All') }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-xl" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))' }}>
          {filtered.map((event, i) => {
            const sc = statusConfig[event.status] ?? statusConfig.open
            const pct = event.capacity > 0 ? Math.round((event.registered / event.capacity) * 100) : 0
            const hasPhotos = Array.isArray(event.photos) && event.photos.length > 0
            return (
              <article
                key={event.id}
                className={`bg-surface-bg rounded-corner-lg overflow-hidden border border-border-primary card-lift animate-fade-up delay-${Math.min(i * 100, 400)}`}
              >
                <div className="relative overflow-hidden" style={{ aspectRatio: '16/9' }}>
                  <img
                    src={getEventCover(event)}
                    alt={event.title}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  {hasPhotos && (
                    <button
                      className="absolute top-md right-md bg-white rounded-full p-xs shadow-sm hover:scale-105 transition-transform"
                      onClick={() => setPhotoModal({ event, idx: 0 })}
                      aria-label="View photos"
                    >
                      <Camera size={13} style={{ color: '#1f2937' }} />
                    </button>
                  )}
                </div>

                <div className="p-xl flex flex-col gap-lg">
                  <div className="flex gap-xs flex-wrap">
                    <Badge label={sc.label} variant={sc.variant} />
                    <Badge label={event.category} variant="secondary" />
                    <PriorityBadge email={event.createdByEmail} />
                  </div>

                  <div>
                    <h3 className="text-label text-text-primary font-semibold">{event.title}</h3>
                    {event.description ? <p className="text-label-sm text-text-secondary mt-xs">{event.description}</p> : null}
                  </div>

                  <div className="flex flex-col gap-xs">
                    <div className="flex items-center gap-xs text-video-title text-text-secondary">
                      <CalendarDays size={12} />
                      <span>{event.date} · {event.time}</span>
                    </div>
                    <div className="flex items-center gap-xs text-video-title text-text-secondary">
                      <MapPin size={12} />
                      <span>{event.location}</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-xs">
                      <span className="text-video-title text-text-tertiary">
                        {event.registered}/{event.capacity} registered
                      </span>
                      <span className="text-video-title text-text-tertiary">{pct}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-bg-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-primary"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-lg">
                    <Button
                      variant={event.status === 'full' ? 'neutral' : 'primary'}
                      size="small"
                      disabled={event.status === 'full'}
                      iconEnd={event.status !== 'full' ? <ArrowRight size={14} /> : undefined}
                      onClick={() => navigate(`/events/${event.slug}`)}
                    >
                      {event.status === 'full' ? 'Event Full' : 'Register'}
                    </Button>
                    <Button
                      variant="subtle"
                      size="small"
                      onClick={() => navigate(`/events/${event.slug}`)}
                    >
                      Details
                    </Button>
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
