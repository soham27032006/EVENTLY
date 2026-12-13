import { useParams, useNavigate } from 'react-router-dom'
import { Button, Badge, Avatar } from '@figma/astraui'
import { CalendarDays, MapPin, Users, ArrowLeft, Camera, ArrowRight, Tag, Clock, Ticket, Lock, QrCode } from 'lucide-react'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { hasEventPassed, isRegistrationClosed, closedStatus } from '../utils/eventDate'
import { useEvents } from '../context/EventsContext'
import PhotoModal from '../components/PhotoModal'
import { PriorityBadge } from '../components/PlanGate'
import { useState, useEffect } from 'react'
import { richText } from '../utils/richText'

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

  const ended = hasEventPassed(event)
  // Registration closes at the start time, before the event day has ended.
  const closed = ended || isRegistrationClosed(event)
  const sc = closed && event.status !== 'cancelled' ? closedStatus : statusConfig[event.status]
  const pct = Math.round((event.registered / event.capacity) * 100)
  const spotsLeft = event.capacity - event.registered

  return (
    <>
      <div className="ed-page p-2xl">
        {/* Ambient glow taken from the event's own cover, behind the page. */}
        <div className="ed-ambient" aria-hidden="true">
          <img src={slides[0]} alt="" />
        </div>

        <div>
          <button className="ed-back" onClick={() => navigate('/events')}>
            <ArrowLeft size={16} />
            <span>All events</span>
          </button>
        </div>

        <div className="detail-layout ed-layout">
          <div className="ed-main">
            <div className="ed-hero animate-fade-up">
              {slides.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={i === 0 ? event.title : `${event.title} photo ${i}`}
                  className="ed-hero-img"
                  style={{ opacity: i === slide ? 1 : 0 }}
                />
              ))}
              <div className="ed-hero-overlay">
                <div className="ed-hero-badges">
                  <Badge label={sc.label} variant={sc.variant} />
                  <Badge label={event.category} variant="secondary" />
                  <PriorityBadge email={event.createdByEmail} />
                </div>
                <h1 className="ed-title">{event.title}</h1>
                <ul className="ed-facts">
                  <li><CalendarDays size={15} /><span>{event.date}</span></li>
                  <li><Clock size={15} /><span>{event.time}</span></li>
                  <li><MapPin size={15} /><span>{event.location}</span></li>
                </ul>
              </div>

              {event.photos.length > 0 && (
                <button className="ed-photos-pill" onClick={() => setPhotoModal(0)}>
                  <Camera size={14} />
                  <span>{event.photos.length} photos</span>
                </button>
              )}
            </div>

            {event.photos.length > 0 && (
              <div className="ed-thumbs animate-fade-up delay-100">
                {event.photos.map((photo, i) => (
                  <button key={i} onClick={() => setPhotoModal(i)} className="ed-thumb">
                    <img src={photo} alt={`Photo ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}

            <section className="ed-card animate-fade-up delay-200">
              <h2 className="ed-card-title">About <span className="act-accent">this event</span></h2>
              <div className="ed-prose">
                {richText(event.longDescription)}
              </div>
            </section>

            <section className="ed-card animate-fade-up delay-300">
              <h2 className="ed-card-title">
                <Tag size={18} className="ed-card-icon" />
                Tags
              </h2>
              <div className="ed-tags">
                {event.tags.map((tag) => (
                  <span key={tag} className="ed-tag">#{tag}</span>
                ))}
              </div>
            </section>
          </div>

          <aside className="ed-side">
            <div className="ed-reg animate-fade-up delay-100">
              <div className="ed-reg-head">
                <div>
                  <p className="ed-reg-eyebrow">Entry</p>
                  <p className="ed-reg-price">{event.price}</p>
                </div>
                <span className="ed-reg-ticket" aria-hidden="true"><Ticket size={22} /></span>
              </div>

              <div className="ed-spots">
                <div className="ed-spots-row">
                  <span className="ed-spots-left">
                    <Users size={15} />
                    {spotsLeft > 0 ? `${spotsLeft} spots left` : 'No spots left'}
                  </span>
                  <span className="ed-spots-count">{event.registered} / {event.capacity} registered</span>
                </div>
                <div className="ed-bar">
                  <div className="ed-bar-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
              </div>

              <ul className="ed-reg-facts">
                <li>
                  <span className="ed-reg-tile"><CalendarDays size={16} /></span>
                  <div>
                    <p className="ed-reg-fact">{event.date}</p>
                    <p className="ed-reg-sub">{event.time}</p>
                  </div>
                </li>
                <li>
                  <span className="ed-reg-tile"><MapPin size={16} /></span>
                  <div>
                    <p className="ed-reg-fact">{event.location}</p>
                    <p className="ed-reg-sub">On campus</p>
                  </div>
                </li>
              </ul>

              <div className="ed-org">
                <span role="img" aria-label={event.organizer || 'Organiser'}>
                  <Avatar type="initial" initials={organiserInitials(event.organizer)} size="small" shape="circle" />
                </span>
                <div>
                  <p className="ed-reg-sub">Organised by</p>
                  <p className="ed-reg-fact">{event.organizer}</p>
                </div>
              </div>

              {ended ? (
                <button className="ed-cta is-closed" disabled><Lock size={16} />Event has ended</button>
              ) : closed ? (
                <button className="ed-cta is-closed" disabled><Lock size={16} />Registration Closed</button>
              ) : event.status === 'full' ? (
                <button className="ed-cta is-closed" disabled><Lock size={16} />Event is Full</button>
              ) : (
                <button className="ed-cta" onClick={() => navigate(`/events/${event.slug}/register`)}>
                  Register — {event.price}
                  <ArrowRight size={16} />
                </button>
              )}
              <p className={`ed-reg-note${closed ? ' is-closed' : ''}`}>
                {!closed && <QrCode size={14} />}
                {ended
                  ? 'This event has ended, so registration is closed.'
                  : closed
                    ? 'This event has started, so registration is closed.'
                    : "You'll receive a QR ticket instantly on registration"}
              </p>
            </div>
          </aside>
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
