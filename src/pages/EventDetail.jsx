import { useParams, useNavigate } from 'react-router-dom'
import { Button, Badge, Avatar } from '@figma/astraui'
import { CalendarDays, MapPin, Users, ArrowLeft, Camera, ArrowRight, Tag } from 'lucide-react'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { hasEventPassed } from '../utils/eventDate'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'
import { PriorityBadge } from '../components/PlanGate'
import { useState, useEffect } from 'react'

// "Campus Music Society" → "CM", "Robotics" → "R", missing → "?"
const organiserInitials = (name) =>
  (name ?? '').trim().split(/\s+/).filter(w => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'

export default function EventDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { events } = useEvents()
  const [photoModal, setPhotoModal] = useState(null)
  const [slide, setSlide] = useState(0)
  const event = events.find((e) => e.slug === slug)

  // Cover first, then the gallery shots, de-duped so a photo that is also the
  // cover does not show twice in the rotation.
  const slides = event
    ? [...new Set([getEventCover(event), ...(event.photos ?? [])])]
    : []

  useEffect(() => {
    if (slides.length < 2) return
    const t = setInterval(() => setSlide((i) => (i + 1) % slides.length), 4000)
    return () => clearInterval(t)
  }, [slides.length])

  if (!event) {
    return (
      <div className="p-2xl flex flex-col items-center justify-center gap-xl h-full">
        <p className="text-heading text-text-secondary">Event not found</p>
        <Button variant="primary" onClick={() => navigate('/events')}>Back to events</Button>
      </div>
    )
  }

  const sc = statusConfig[event.status]
  const pct = Math.round((event.registered / event.capacity) * 100)
  const spotsLeft = event.capacity - event.registered
  const ended = hasEventPassed(event)

  return (
    <>
      <div className="p-2xl">
        <button
          className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors mb-xl"
          onClick={() => navigate('/events')}
        >
          <ArrowLeft size={16} />
          <span className="text-label-sm">All events</span>
        </button>

        <div className="detail-layout grid gap-2xl">
          <div className="flex flex-col gap-xl">
            <div className="relative rounded-corner-lg overflow-hidden animate-fade-up" style={{ aspectRatio: '16/9' }}>
              {slides.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={i === 0 ? event.title : `${event.title} photo ${i}`}
                  style={{
                    position: 'absolute', inset: 0, width: '100%', height: '100%',
                    objectFit: 'cover', display: 'block',
                    opacity: i === slide ? 1 : 0,
                    transition: 'opacity 0.8s ease',
                  }}
                />
              ))}
              <div
                className="absolute inset-0 flex flex-col justify-end p-xl"
                style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 55%)' }}
              >
                <div className="flex gap-xs mb-sm">
                  <Badge label={sc.label} variant={sc.variant} />
                  <Badge label={event.category} variant="secondary" />
                  <PriorityBadge email={event.createdByEmail} />
                </div>
                <h1 className="text-white" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2 }}>
                  {event.title}
                </h1>
              </div>

              {event.photos.length > 0 && (
                <button
                  className="absolute top-xl right-xl bg-surface-bg rounded-full px-lg py-sm flex items-center gap-sm shadow hover:scale-105 transition-transform"
                  onClick={() => setPhotoModal(0)}
                >
                  <Camera size={14} className="text-text-secondary" />
                  <span className="text-label-sm text-text-secondary">{event.photos.length} photos</span>
                </button>
              )}
            </div>

            {event.photos.length > 0 && (
              <div className="flex flex-wrap gap-md animate-fade-up delay-100">
                {event.photos.map((photo, i) => (
                  <button
                    key={i}
                    onClick={() => setPhotoModal(i)}
                    className="rounded-corner-md overflow-hidden border-2 transition-all hover:scale-105"
                    style={{
                      width: 100, height: 68, flexShrink: 0,
                      borderColor: 'var(--border-primary)',
                    }}
                  >
                    <img src={photo} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="bg-surface-bg rounded-corner-lg p-xl animate-fade-up delay-200">
              <h2 className="text-label text-text-primary font-semibold mb-lg">About this event</h2>
              <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.7 }}>
                {event.longDescription}
              </p>
            </div>

            <div className="bg-surface-bg rounded-corner-lg p-xl animate-fade-up delay-300">
              <div className="flex items-center gap-md mb-lg">
                <Tag size={16} className="text-text-tertiary" />
                <h2 className="text-label text-text-primary font-semibold">Tags</h2>
              </div>
              <div className="flex flex-wrap gap-sm">
                {event.tags.map((tag) => (
                  <Badge key={tag} label={tag} variant="secondary" />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-xl">
            <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-xl border border-border-primary animate-fade-up delay-100 sticky top-2xl">
              <div className="flex flex-col gap-lg">
                <div className="flex items-start gap-md">
                  <CalendarDays size={16} className="text-brand-primary mt-xs" />
                  <div>
                    <p className="text-label-sm text-text-primary font-semibold">{event.date}</p>
                    <p className="text-video-title text-text-secondary mt-xs">{event.time}</p>
                  </div>
                </div>
                <div className="flex items-start gap-md">
                  <MapPin size={16} className="text-brand-primary mt-xs" />
                  <div>
                    <p className="text-label-sm text-text-primary font-semibold">{event.location}</p>
                    <p className="text-video-title text-text-secondary mt-xs">On campus</p>
                  </div>
                </div>
                <div className="flex items-start gap-md">
                  <Users size={16} className="text-brand-primary mt-xs" />
                  <div>
                    <p className="text-label-sm text-text-primary font-semibold">
                      {spotsLeft > 0 ? `${spotsLeft} spots left` : 'No spots left'}
                    </p>
                    <p className="text-video-title text-text-secondary mt-xs">
                      {event.registered} / {event.capacity} registered
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="h-1.5 rounded-full bg-bg-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-primary transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-md pt-xs border-t border-border-secondary">
                <span role="img" aria-label={event.organizer || 'Organiser'}>
                  <Avatar type="initial" initials={organiserInitials(event.organizer)} size="small" shape="circle" />
                </span>
                <div>
                  <p className="text-video-title text-text-tertiary">Organised by</p>
                  <p className="text-label-sm text-text-primary">{event.organizer}</p>
                </div>
              </div>

              {ended ? (
                <Button variant="neutral" disabled>Event has ended</Button>
              ) : event.status === 'full' ? (
                <Button variant="neutral" disabled>Event is Full</Button>
              ) : (
                <Button
                  variant="primary"
                  iconEnd={<ArrowRight size={16} />}
                  onClick={() => navigate(`/events/${event.slug}/register`)}
                >
                  Register — {event.price}
                </Button>
              )}
              <p className="text-video-title text-text-tertiary text-center">
                {ended
                  ? 'This event has ended, so registration is closed.'
                  : "You'll receive a QR ticket instantly on registration"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {photoModal !== null && (
        <PhotoModal
          photos={event.photos}
          initialIndex={photoModal}
          title={event.title}
          onClose={() => setPhotoModal(null)}
        />
      )}
    </>
  )
}
