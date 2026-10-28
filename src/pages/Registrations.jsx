import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { CalendarDays, MapPin, Ticket, ArrowRight, QrCode } from 'lucide-react'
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

  const RegCard = ({ reg, i }) => (
    <article className="tk-card animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
      <div className="tk-cover">
        <img
          src={getRegCover(reg)}
          alt={reg.eventTitle}
          onError={e => { e.currentTarget.style.display = 'none' }}
        />
      </div>

      <div className="tk-body">
        <div className="tk-top">
          <div className="tk-main">
            <div className="tk-chips">
              <span className={`tk-chip ${reg.attended ? 'tk-chip-success' : 'tk-chip-brand'}`}>
                {reg.attended ? 'Attended' : 'Upcoming'}
              </span>
              {reg.eventCategory && <span className="tk-category">{reg.eventCategory}</span>}
            </div>
            <h3 className="tk-title">{reg.eventTitle}</h3>
          </div>
          <div className="tk-meta-right">
            <p>Registered {reg.registeredAt}</p>
            <p className="tk-code">{reg.ticketCode}</p>
          </div>
        </div>

        <div className="tk-rows">
          <div className="tk-row">
            <CalendarDays size={16} aria-hidden="true" /> <span>{reg.eventDate} · {reg.eventTime}</span>
          </div>
          <div className="tk-row">
            <MapPin size={16} aria-hidden="true" /> <span>{reg.eventLocation}</span>
          </div>
        </div>

        <div className="tk-actions">
          <button type="button" className="tk-btn-outline" onClick={() => setQrTarget(reg)}>
            <QrCode size={16} aria-hidden="true" /> View QR Ticket
          </button>
          <Link className="tk-link" to={`/events/${reg.eventSlug}`}>
            Event details <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )

  return (
    <>
    <div className="tk-page p-2xl animate-fade-up">
      <header>
        <h1 className="act-h1 text-text-primary">My <span className="act-accent">Tickets</span></h1>
        <p className="act-subtitle">
          {myRegs.length} registration{myRegs.length !== 1 ? 's' : ''} · {upcoming.length} upcoming
        </p>
      </header>

      {myRegs.length === 0 ? (
        <div className="tk-empty animate-fade-in">
          <div className="tk-empty-icon">
            <Ticket size={32} aria-hidden="true" />
          </div>
          <div>
            <p className="tk-empty-title">No tickets yet</p>
            <p className="tk-empty-text">Register for an event to see your QR ticket here.</p>
          </div>
          <button type="button" className="tk-btn-primary" onClick={() => navigate('/events')}>
            Browse events <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="tk-sections">
          {upcoming.length > 0 && (
            <section className="tk-section">
              <h2 className="tk-section-title">
                <CalendarDays size={18} aria-hidden="true" />
                Upcoming ({upcoming.length})
              </h2>
              <div className="tk-list">
                {upcoming.map((reg, i) => <RegCard key={reg.id} reg={reg} i={i} />)}
              </div>
            </section>
          )}

          {attended.length > 0 && (
            <section className="tk-section">
              <h2 className="tk-section-title">
                <CalendarDays size={18} aria-hidden="true" />
                Past ({attended.length})
              </h2>
              <div className="tk-list">
                {attended.map((reg, i) => <RegCard key={reg.id} reg={reg} i={i} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>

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
    </>
  )
}
