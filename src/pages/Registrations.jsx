import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { CalendarDays, MapPin, Ticket, ArrowRight, QrCode, BookOpen } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useEvents } from '../context/EventsContext'
import { getRegCover } from '../utils/eventCover'
import QRTicketModal from '../components/QRTicketModal'

export default function Registrations() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getUserRegistrations } = useRegistrations()
  const { events } = useEvents()
  const [qrTarget, setQrTarget] = useState(null)

  const myRegs = user ? getUserRegistrations(user.email, user.role) : []
  const upcoming = myRegs.filter(r => !r.attended)
  const attended = myRegs.filter(r => r.attended)

  const getFullEvent = (reg) =>
    events.find(e => e.id === reg.eventId) ?? {
      id: reg.eventId,
      slug: reg.eventSlug,
      title: reg.eventTitle,
      date: reg.eventDate,
      time: reg.eventTime,
      location: reg.eventLocation,
      coverPhoto: reg.eventCoverPhoto,
      category: reg.eventCategory,
      status: reg.eventStatus,
      description: '',
      longDescription: '',
      photos: [reg.eventCoverPhoto],
      capacity: 0,
      registered: 0,
      price: 'Free',
      organizer: '',
      tags: [],
    }

  const RegCard = ({ reg, i }) => {
    const event = getFullEvent(reg)
    return (
      <div
        className="bg-surface-bg rounded-corner-lg border border-border-primary overflow-hidden flex animate-fade-up"
        style={{ animationDelay: `${i * 80}ms` }}
      >
        <div className="flex-shrink-0 relative overflow-hidden" style={{ width: 160, minHeight: 120 }}>
          <img src={getRegCover(reg)} alt={reg.eventTitle} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>

        <div className="flex-1 p-xl flex flex-col justify-between gap-md">
          <div>
            <div className="flex items-start justify-between gap-xl">
              <div>
                <div className="flex gap-xs mb-sm flex-wrap">
                  <Badge label={reg.attended ? 'Attended' : 'Upcoming'} variant={reg.attended ? 'success' : 'brand'} />
                  <Badge label={reg.eventCategory} variant="default" />
                </div>
                <h3 className="text-label text-text-primary font-semibold">{reg.eventTitle}</h3>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-video-title text-text-tertiary">Registered {reg.registeredAt}</p>
                <p className="text-video-title text-text-tertiary font-mono mt-xs">{reg.ticketCode}</p>
              </div>
            </div>
            <div className="flex flex-col gap-xs mt-sm">
              <div className="flex items-center gap-xs text-video-title text-text-secondary">
                <CalendarDays size={12} /> <span>{reg.eventDate} · {reg.eventTime}</span>
              </div>
              <div className="flex items-center gap-xs text-video-title text-text-secondary">
                <MapPin size={12} /> <span>{reg.eventLocation}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-md">
            <Button
              variant="neutral"
              size="small"
              iconStart={<QrCode size={14} />}
              onClick={() => setQrTarget(reg)}
            >
              View QR ticket
            </Button>
            <Button
              variant="subtle"
              size="small"
              iconEnd={<ArrowRight size={14} />}
              onClick={() => navigate(`/events/${reg.eventSlug}`)}
            >
              Event details
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-2xl max-w-4xl mx-auto">
      <div className="mb-xl animate-fade-up">
        <h1 className="text-title text-text-primary">My Tickets</h1>
        <p className="text-label-sm text-text-secondary mt-xs">
          {myRegs.length} registration{myRegs.length !== 1 ? 's' : ''} · {upcoming.length} upcoming
        </p>
      </div>

      {myRegs.length === 0 ? (
        <div
          className="bg-surface-bg rounded-corner-lg p-3xl flex flex-col items-center gap-lg text-center animate-fade-in"
          style={{ border: '2px dashed var(--border-primary)' }}
        >
          <div className="rounded-corner-lg p-xl" style={{ background: 'var(--brand-tertiary)' }}>
            <BookOpen size={32} className="text-brand-primary" />
          </div>
          <div>
            <p className="text-label text-text-primary font-semibold">No tickets yet</p>
            <p className="text-label-sm text-text-secondary mt-xs">
              Register for an event to see your QR ticket here.
            </p>
          </div>
          <Button variant="primary" iconEnd={<ArrowRight size={16} />} onClick={() => navigate('/events')}>
            Browse events
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2xl">
          {upcoming.length > 0 && (
            <section>
              <h2 className="text-label text-text-primary font-semibold mb-lg flex items-center gap-sm">
                <Ticket size={16} className="text-brand-primary" />
                Upcoming ({upcoming.length})
              </h2>
              <div className="flex flex-col gap-lg">
                {upcoming.map((reg, i) => <RegCard key={reg.id} reg={reg} i={i} />)}
              </div>
            </section>
          )}

          {attended.length > 0 && (
            <section>
              <h2 className="text-label text-text-secondary font-semibold mb-lg flex items-center gap-sm">
                <CalendarDays size={16} className="text-text-tertiary" />
                Past ({attended.length})
              </h2>
              <div className="flex flex-col gap-lg">
                {attended.map((reg, i) => <RegCard key={reg.id} reg={reg} i={i} />)}
              </div>
            </section>
          )}
        </div>
      )}

      {qrTarget && (
        <QRTicketModal
          event={getFullEvent(qrTarget)}
          ticketCode={qrTarget.ticketCode}
          registrantName={qrTarget.registrantName}
          registrationId={qrTarget.id}
          registrantEmail={qrTarget.registrantEmail}
          onClose={() => setQrTarget(null)}
        />
      )}
    </div>
  )
}
