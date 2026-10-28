import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Badge, SearchComponent } from '@figma/astraui'
import {
  ArrowRight, CalendarDays, Users, TrendingUp,
  MapPin, Star, Camera, GraduationCap, Play, ArrowUp,
} from 'lucide-react'
import { CATEGORIES, statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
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

  return (
    <>
      <section className="relative overflow-hidden" style={{ minHeight: 560 }}>
        {/* Hero photo. Drop your own file at public/hero-campus.webp to override —
            the Unsplash URL below is only the fallback layer if that 404s.
            `background-size: cover` + centre keeps it from stretching; give it a
            file at least 1920px wide so it never has to upscale and go soft. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/hero-campus.webp')",
            backgroundSize: 'cover',
            backgroundPosition: 'center 45%',
            backgroundRepeat: 'no-repeat',
            backgroundColor: '#0b0722',
          }}
        />

        {/* Scrim: dark on the left where the type sits, clear on the right so the
            photo still reads. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to right, rgba(8,5,24,0.94) 0%, rgba(12,8,34,0.82) 38%, rgba(16,10,44,0.45) 68%, rgba(16,10,44,0.2) 100%)',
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

        {/* Left inset scales with the viewport: tight on phones, comfortable on
            desktop, so the type never hugs the sidebar edge. */}
        <div
          className="relative z-10 py-2xl"
          style={{ maxWidth: 1180, paddingLeft: 'clamp(24px, 6vw, 96px)', paddingRight: 32 }}
        >
          <div className="mb-2xl animate-slide-down">
            <div>
              <span className="text-video-title uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.5)' }}>
                Campus Event Platform
              </span>
              <h1 className="text-title text-white mt-xs flex items-center gap-md" style={{ fontWeight: 800, letterSpacing: '-0.01em' }}>
                <GraduationCap size={30} style={{ color: '#a99cff' }} />
                Evently
              </h1>
            </div>
          </div>

          <div className="max-w-2xl">
            <h2
              className="text-white animate-fade-up"
              style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', fontWeight: 700, lineHeight: 1.12 }}
            >
              Discover what's<br />happening <span style={{ color: '#a99cff' }}>on campus</span>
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
                onClick={() => {
                  // Pick a different open event each click instead of a fixed slug.
                  const pool = events.filter((e) => e.status !== 'cancelled')
                  const pick = pool[Math.floor(Math.random() * pool.length)]
                  navigate(pick ? `/events/${pick.slug}` : '/events')
                }}
                className="text-label-sm font-semibold flex items-center gap-sm rounded-corner-full transition-opacity hover:opacity-80"
                style={{
                  color: 'white', padding: '10px 20px', cursor: 'pointer',
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.22)',
                }}
              >
                <Play size={14} /> See featured
              </button>
            </div>

            {user && (
              <div
                className="inline-flex items-center gap-md px-lg py-md rounded-corner-full animate-fade-up delay-300 mt-xl"
                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
              >
                <span className="text-label-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  Welcome back, <strong style={{ color: 'white' }}>{user.name.split(' ')[0]}</strong>
                </span>
              </div>
            )}
          </div>

        </div>
      </section>

      <section
        style={{
          padding: '0 clamp(24px, 6vw, 96px)',
          marginTop: 'clamp(-28px, -2vw, -16px)',
          position: 'relative',
          zIndex: 20,
        }}
      >
        <div
          className="landing-stats grid grid-cols-4"
          style={{
            padding: '18px 8px', borderRadius: 18,
            background: 'rgba(16,12,40,0.82)', border: '1px solid var(--border-primary)',
            backdropFilter: 'blur(10px)',
          }}
        >
          {STATS.map(({ label, value, change, icon: Icon }, i) => (
            <div
              key={label}
              className={`flex items-center gap-lg animate-fade-up delay-${(i + 1) * 100}`}
              style={{
                padding: '0 18px',
                borderLeft: i === 0 ? 'none' : '1px solid var(--border-primary)',
              }}
            >
              <span
                className="flex items-center justify-center flex-shrink-0"
                style={{
                  width: 42, height: 42, borderRadius: 12,
                  background: 'rgba(130,110,255,0.14)', border: '1px solid rgba(130,110,255,0.3)',
                }}
              >
                <Icon size={19} style={{ color: '#a99cff' }} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="flex items-baseline gap-md">
                  <span className="text-text-primary" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{value}</span>
                  <span className="flex items-center" style={{ color: 'var(--success, #2ec27e)', fontSize: '0.78rem', fontWeight: 600 }}>
                    <ArrowUp size={12} />{change}
                  </span>
                </div>
                <p className="text-text-secondary" style={{ fontSize: '0.8rem' }}>{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Same horizontal inset as the hero and stats bar, so every section on the
          page starts on one vertical line instead of a centred narrower column. */}
      <section style={{ padding: 'var(--spacing-2xl, 32px) clamp(24px, 6vw, 96px)' }}>
        <div className="flex flex-col gap-lg mb-xl animate-fade-up delay-100">
          <SearchComponent
            value={search}
            type="search"
            name="search"
            aria-label="Search events"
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
          <div className="grid gap-xl" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))' }}>
            {filtered.map((event, i) => {
              const sc = statusConfig[event.status]
              const pct = Math.round((event.registered / event.capacity) * 100)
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
                    <button
                      className="absolute top-md right-md bg-white rounded-full p-xs shadow-sm hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); setPhotoModal({ event, idx: 0 }) }}
                      aria-label="View photos"
                      style={{ opacity: 1 }}
                    >
                      <Camera size={13} style={{ color: '#1f2937' }} />
                    </button>
                  </div>

                  <div className="p-xl flex flex-col gap-lg">
                    <div className="flex gap-xs flex-wrap">
                      <Badge label={sc.label} variant={sc.variant} />
                      <Badge label={event.category} variant="secondary" />
                      <PriorityBadge email={event.createdByEmail} />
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
        <div style={{ padding: 'var(--spacing-2xl, 32px) clamp(24px, 6vw, 96px)' }}>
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
        <div
          className="flex items-center justify-between"
          style={{ padding: 'var(--spacing-xl, 20px) clamp(24px, 6vw, 96px)' }}
        >
          <p className="text-video-title text-text-tertiary">© 2026 Evently · Campus Event Platform</p>
          <div className="flex items-center gap-lg">
            <Link to="/pricing" className="text-video-title text-brand-primary hover:underline">Plans for organisers</Link>
            <p className="text-video-title text-text-tertiary">Built for the web dev course final project</p>
          </div>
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
