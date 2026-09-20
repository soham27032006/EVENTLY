import { useNavigate } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { CalendarDays, Ticket, TrendingUp, Clock, ArrowRight, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { useEvents } from '../context/EventsContext'
import { getEventCover, getRegCover } from '../utils/eventCover'

export default function Activity() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getUserRegistrations } = useRegistrations()
  const { events } = useEvents()

  const myRegs = user ? getUserRegistrations(user.email, user.role) : []
  const attended = myRegs.filter(r => r.attended).length
  const upcoming = myRegs.filter(r => !r.attended).length
  const categories = [...new Set(myRegs.map(r => r.eventCategory))]

  const notRegisteredIds = new Set(myRegs.map(r => r.eventId))
  const suggested = events.filter(e => !notRegisteredIds.has(e.id) && e.status !== 'full' && e.status !== 'cancelled').slice(0, 3)

  return (
    <div className="p-2xl max-w-4xl mx-auto flex flex-col gap-2xl animate-fade-up">
      <div>
        <h1 className="text-title text-text-primary">Activity</h1>
        <p className="text-label-sm text-text-secondary mt-xs">
          Your campus event history and upcoming plans.
        </p>
      </div>

      <div className="grid gap-lg" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {[
          { icon: Ticket, label: 'Total registrations', value: myRegs.length },
          { icon: TrendingUp, label: 'Events attended', value: attended },
          { icon: CalendarDays, label: 'Coming up', value: upcoming },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-md card-lift-static">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-text-secondary">{label}</span>
              <div className="rounded-corner-md p-sm" style={{ background: 'var(--brand-tertiary)' }}>
                <Icon size={15} className="text-brand-primary" />
              </div>
            </div>
            <p className="text-text-primary font-bold" style={{ fontSize: '2rem', lineHeight: 1 }}>{value}</p>
          </div>
        ))}
      </div>

      {categories.length > 0 && (
        <div className="bg-surface-bg rounded-corner-lg p-xl" style={{ border: '1px solid var(--border-primary)' }}>
          <p className="text-label-sm text-text-secondary mb-md">Your interests</p>
          <div className="flex flex-wrap gap-sm">
            {categories.map(cat => (
              <Badge key={cat} label={cat} variant="brand" />
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-label text-text-primary font-semibold mb-lg flex items-center gap-sm">
          <Clock size={16} className="text-text-secondary" />
          Registration history
        </h2>

        {myRegs.length === 0 ? (
          <div
            className="bg-surface-bg rounded-corner-lg p-2xl flex flex-col items-center gap-lg text-center"
            style={{ border: '2px dashed var(--border-primary)' }}
          >
            <div className="rounded-corner-lg p-xl" style={{ background: 'var(--brand-tertiary)' }}>
              <Clock size={28} className="text-brand-primary" />
            </div>
            <div>
              <p className="text-label text-text-primary font-semibold">No activity yet</p>
              <p className="text-label-sm text-text-secondary mt-xs">
                When you register for events, your activity will appear here.
              </p>
            </div>
            <Button variant="primary" iconEnd={<ArrowRight size={16} />} onClick={() => navigate('/events')}>
              Browse events
            </Button>
          </div>
        ) : (
          <div className="flex flex-col">
            {myRegs.map((reg, i) => (
              <div key={reg.id} className="flex gap-lg">
                <div className="flex flex-col items-center">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0 mt-xs"
                    style={{ background: reg.attended ? 'var(--success)' : 'var(--brand-primary)' }}
                  />
                  {i < myRegs.length - 1 && (
                    <div className="flex-1 w-px my-xs" style={{ background: 'var(--border-primary)', minHeight: 32 }} />
                  )}
                </div>

                <div
                  className="flex-1 bg-surface-bg rounded-corner-lg p-lg mb-md flex items-center gap-lg"
                  style={{ border: '1px solid var(--border-primary)' }}
                >
                  <div className="rounded-corner-sm overflow-hidden flex-shrink-0 relative" style={{ width: 56, height: 40 }}>
                    <img src={getRegCover(reg)} alt={reg.eventTitle} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-label-sm text-text-primary font-semibold truncate">{reg.eventTitle}</p>
                    <p className="text-video-title text-text-tertiary">{reg.eventDate} · {reg.eventLocation}</p>
                  </div>
                  <div className="flex items-center gap-sm flex-shrink-0">
                    <Badge label={reg.attended ? 'Attended' : 'Upcoming'} variant={reg.attended ? 'success' : 'brand'} />
                    <button
                      className="text-video-title text-brand-primary hover:underline flex-shrink-0"
                      onClick={() => navigate(`/events/${reg.eventSlug}`)}
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {suggested.length > 0 && (
        <div>
          <h2 className="text-label text-text-primary font-semibold mb-lg flex items-center gap-sm">
            <Sparkles size={16} className="text-brand-primary" />
            You might also like
          </h2>
          <div className="grid gap-lg" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {suggested.map(event => (
              <button
                key={event.id}
                className="bg-surface-bg rounded-corner-lg overflow-hidden text-left card-lift"
                style={{ border: '1px solid var(--border-primary)' }}
                onClick={() => navigate(`/events/${event.slug}`)}
              >
                <div className="relative overflow-hidden" style={{ height: 100 }}>
                  <img src={getEventCover(event)} alt={event.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
                <div className="p-lg flex flex-col gap-xs">
                  <Badge label={event.category} variant="default" />
                  <p className="text-label-sm text-text-primary font-semibold">{event.title}</p>
                  <p className="text-video-title text-text-tertiary">{event.date}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
