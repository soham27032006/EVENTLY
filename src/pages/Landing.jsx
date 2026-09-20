import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Badge, SearchComponent, AvatarGroup } from '@figma/astraui'
import {
  ArrowRight, CalendarDays, Users, TrendingUp, Sparkles,
  MapPin, ChevronRight, Star, Camera,
} from 'lucide-react'
import { CATEGORIES, statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'

const HERO_IMAGE = 'https://images.unsplash.com/photo-1763924121223-9152f8ebccb6?w=1600&q=90'

const STATS = [
  { label: 'Events this month', value: '48', icon: CalendarDays },
  { label: 'Students attending', value: '1,240', icon: Users },
  { label: 'Attendance rate', value: '87%', icon: TrendingUp },
  { label: 'New this week', value: '9', icon: Sparkles },
]

export default function Landing() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { events } = useEvents()
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [photoModal, setPhotoModal] = useState(null)

  const filtered = events.filter((e) => {
    const matchCat = activeCategory === 'All' || e.category === activeCategory
    const matchSearch = !search || e.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <>
      <section className="relative overflow-hidden" style={{ minHeight: 560 }}>
        <img
          src={HERO_IMAGE}
          alt="University students"
          className="absolute inset-0 w-full h-full object-cover animate-scale-in"
        />

        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to right, rgba(10,6,30,0.92) 0%, rgba(18,12,50,0.72) 40%, rgba(30,20,70,0.35) 70%, rgba(0,0,0,0.15) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0"
          style={{ height: 120, background: 'linear-gradient(to top, rgba(10,6,30,0.6) 0%, transparent 100%)' }}
        />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="orb-1 absolute rounded-full"
            style={{
              width: 420, height: 420, top: '-80px', left: '28%',
              background: 'radial-gradient(circle, rgba(99,88,255,0.18) 0%, transparent 65%)',
            }}
          />
          <div
            className="orb-2 absolute rounded-full"
            style={{
              width: 280, height: 280, bottom: '-40px', left: '8%',
              background: 'radial-gradient(circle, rgba(120,90,255,0.14) 0%, transparent 70%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-2xl py-2xl">
          <div className="flex items-center justify-between mb-2xl animate-slide-down">
            <div>
              <span className="text-video-title uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.5)' }}>
                Campus Event Platform
              </span>
              <h1 className="text-title text-white mt-xs">Evently</h1>
            </div>
            <div className="flex items-center gap-lg">
              <AvatarGroup
                avatars={[
                  { src: 'https://i.pravatar.cc/40?img=1', alt: 'Student' },
                  { src: 'https://i.pravatar.cc/40?img=2', alt: 'Student' },
                  { src: 'https://i.pravatar.cc/40?img=5', alt: 'Student' },
                  { src: 'https://i.pravatar.cc/40?img=6', alt: 'Student' },
                ]}
                maxVisible={3}
                spacing="overlap"
                size="sm"
                showOverflow
              />
              <span className="text-label-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>
                1,240 attending
              </span>
              {user && (
                <Button variant="subtle" size="small" onClick={() => { logout(); navigate('/login') }}>
                  Sign out
                </Button>
              )}
            </div>
          </div>

          <div className="mb-2xl max-w-2xl">
            <h2
              className="text-white animate-fade-up"
              style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', fontWeight: 700, lineHeight: 1.12 }}
            >
              Discover what's<br />happening on campus
            </h2>
            <p
              className="text-label mt-lg animate-fade-up delay-100"
              style={{ color: 'rgba(255,255,255,0.68)', maxWidth: 500 }}
            >
              Find events, register in seconds, and get a QR ticket straight to your phone.
              From hackathons to DJ nights — it's all here.
            </p>
            <div className="flex items-center gap-lg mt-xl animate-fade-up delay-200">
              <Button variant="primary" onClick={() => navigate('/events')} iconEnd={<ArrowRight size={16} />}>
                Browse events
              </Button>
              <button
                onClick={() => navigate('/events/build-night-hackathon')}
                className="text-label-sm font-semibold flex items-center gap-xs transition-opacity hover:opacity-80"
                style={{ color: 'rgba(255,255,255,0.82)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                See featured <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {user && (
            <div
              className="inline-flex items-center gap-md px-lg py-md rounded-corner-full animate-fade-up delay-300"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <span className="text-label-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                Welcome back, <strong style={{ color: 'white' }}>{user.name.split(' ')[0]}</strong>
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="bg-surface-bg border-b border-border-secondary">
        <div className="max-w-5xl mx-auto px-2xl py-xl grid grid-cols-4 gap-xl">
          {STATS.map(({ label, value, icon: Icon }, i) => (
            <div key={label} className={`flex items-center gap-lg animate-fade-up delay-${(i + 1) * 100}`}>
              <div className="bg-brand-tertiary rounded-corner-md p-md">
                <Icon size={18} className="text-brand-primary" />
              </div>
              <div>
                <p className="text-title text-text-primary">{value}</p>
                <p className="text-video-title text-text-secondary">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-2xl py-2xl">
        <div className="flex items-center justify-between mb-xl">
          <h2 className="text-heading text-text-primary animate-fade-up">Upcoming Events</h2>
          <Button variant="subtle" size="small" onClick={() => navigate('/events')} iconEnd={<ChevronRight size={16} />}>
            View all
          </Button>
        </div>

        <div className="flex flex-col gap-lg mb-xl animate-fade-up delay-100">
          <SearchComponent
            value={search}
            placeholder="Search events…"
            onChange={setSearch}
            onSearch={setSearch}
          />
          <div className="flex flex-wrap gap-sm">
            {CATEGORIES.map((cat) => (
              <button key={cat} onClick={() => setActiveCategory(cat)} className="focus:outline-none">
                <Badge label={cat} variant={activeCategory === cat ? 'brand' : 'default'} />
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-surface-bg rounded-corner-lg p-2xl text-center animate-fade-in">
            <CalendarDays size={28} className="text-text-tertiary mx-auto mb-lg" />
            <p className="text-label-sm text-text-secondary">No events match your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-xl">
            {filtered.map((event, i) => {
              const sc = statusConfig[event.status]
              const pct = Math.round((event.registered / event.capacity) * 100)
              return (
                <article
                  key={event.id}
                  className={`bg-surface-bg rounded-corner-lg overflow-hidden border border-border-primary card-lift animate-fade-up delay-${Math.min(i * 100, 400)}`}
                >
                  <div className="relative overflow-hidden" style={{ height: 180 }}>
                    <img
                      src={getEventCover(event)}
                      alt={event.title}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <button
                      className="absolute top-md right-md bg-white rounded-full p-xs shadow-sm hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); setPhotoModal({ event, idx: 0 }) }}
                      aria-label="View photos"
                      style={{ opacity: 1 }}
                    >
                      <Camera size={13} className="text-text-secondary" />
                    </button>
                  </div>

                  <div className="p-xl flex flex-col gap-lg">
                    <div className="flex gap-xs flex-wrap">
                      <Badge label={sc.label} variant={sc.variant} />
                      <Badge label={event.category} variant="secondary" />
                    </div>

                    <div>
                      <h3 className="text-label text-text-primary font-semibold">{event.title}</h3>
                      <p className="text-label-sm text-text-secondary mt-xs">{event.description}</p>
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
                        <span className="text-video-title text-text-tertiary">{event.registered} / {event.capacity} registered</span>
                        <span className="text-video-title text-text-tertiary">{pct}%</span>
                      </div>
                      <div className="h-1 rounded-full bg-bg-subtle overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <Button
                      variant={event.status === 'full' ? 'neutral' : 'primary'}
                      size="small"
                      disabled={event.status === 'full'}
                      iconEnd={event.status !== 'full' ? <ArrowRight size={14} /> : undefined}
                      onClick={() => navigate(`/events/${event.slug}`)}
                    >
                      {event.status === 'full' ? 'Event Full' : 'View & Register'}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="bg-surface-bg border-t border-border-secondary">
        <div className="max-w-5xl mx-auto px-2xl py-2xl">
          <h2 className="text-heading text-text-primary mb-xl animate-fade-up">Why Evently?</h2>
          <div className="grid grid-cols-3 gap-xl">
            {[
              { icon: CalendarDays, title: 'Discover Events', body: 'Browse all campus events in one place — filtered by category, date, or availability.' },
              { icon: Star, title: 'Register Instantly', body: 'One-click registration with a QR ticket delivered immediately. No queues, no paper.' },
              { icon: TrendingUp, title: 'Track Attendance', body: 'See your full event history, hours logged, and feedback given — all in your dashboard.' },
            ].map(({ icon: Icon, title, body }, i) => (
              <div key={title} className={`flex flex-col gap-lg animate-fade-up delay-${(i + 1) * 100}`}>
                <div className="bg-brand-tertiary rounded-corner-md p-lg w-fit">
                  <Icon size={22} className="text-brand-primary" />
                </div>
                <div>
                  <h3 className="text-label text-text-primary font-semibold">{title}</h3>
                  <p className="text-label-sm text-text-secondary mt-xs">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border-secondary bg-brand-tertiary">
        <div className="max-w-5xl mx-auto px-2xl py-xl flex items-center justify-between">
          <p className="text-video-title text-text-tertiary">© 2026 Evently · Campus Event Platform</p>
          <p className="text-video-title text-text-tertiary">Built for the web dev course final project</p>
        </div>
      </footer>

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
