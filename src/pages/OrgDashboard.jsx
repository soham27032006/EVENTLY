import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Badge, Modal } from '@figma/astraui'
import { Plus, CalendarDays, Users, TrendingUp, Ticket, Edit2, Trash2, Settings, Eye, ScanLine, QrCode } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-md card-lift-static">
      <div className="flex items-center justify-between">
        <span className="text-label-sm text-text-secondary">{label}</span>
        <div className="rounded-corner-md p-sm" style={{ background: 'var(--brand-tertiary)' }}>
          <Icon size={16} className="text-brand-primary" />
        </div>
      </div>
      <p className="text-display text-text-primary" style={{ fontSize: '2rem', fontWeight: 700 }}>{value}</p>
      {sub && <p className="text-video-title text-text-tertiary">{sub}</p>}
    </div>
  )
}

export default function OrgDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getEventsByOrganiser, deleteEvent } = useEvents()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [scannerOpen, setScannerOpen] = useState(false)

  const myEvents = user ? getEventsByOrganiser(user.email) : []
  const totalRegistered = myEvents.reduce((sum, e) => sum + e.registered, 0)
  const totalCapacity = myEvents.reduce((sum, e) => sum + e.capacity, 0)
  const liveEvents = myEvents.filter(e => e.status === 'open' || e.status === 'almost-full').length
  const fillRate = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0

  const handleDelete = () => {
    if (deleteTarget) {
      deleteEvent(deleteTarget)
      setDeleteTarget(null)
    }
  }

  const targetEvent = myEvents.find(e => e.id === deleteTarget)

  return (
    <div className="p-2xl max-w-6xl mx-auto flex flex-col gap-2xl animate-fade-up">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-label-sm text-text-secondary mb-xs">Welcome back,</p>
          <h1 className="text-title text-text-primary">{user?.name}</h1>
          {user?.club && (
            <p className="text-label-sm text-text-tertiary mt-xs">{user.club}</p>
          )}
        </div>
        <div className="flex items-center gap-md">
          <Button
            variant="neutral"
            iconStart={<ScanLine size={16} />}
            onClick={() => setScannerOpen(true)}
          >
            Scan Ticket
          </Button>
          <Button
            variant="primary"
            iconStart={<Plus size={16} />}
            onClick={() => navigate('/org/events/create')}
          >
            Create Event
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-lg" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <StatCard icon={CalendarDays} label="My Events" value={String(myEvents.length)} sub="total created" />
        <StatCard icon={Users} label="Total Registrations" value={String(totalRegistered)} sub={`across ${myEvents.length} ${myEvents.length === 1 ? 'event' : 'events'}`} />
        <StatCard icon={TrendingUp} label="Live Events" value={String(liveEvents)} sub="open for registration" />
        <StatCard icon={Ticket} label="Fill Rate" value={`${fillRate}%`} sub="avg capacity used" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-lg">
          <h2 className="text-label text-text-primary font-semibold">My Events</h2>
          <span className="text-video-title text-text-tertiary">{myEvents.length} event{myEvents.length !== 1 ? 's' : ''}</span>
        </div>

        {myEvents.length === 0 ? (
          <div
            className="bg-surface-bg rounded-corner-lg p-3xl flex flex-col items-center gap-lg text-center"
            style={{ border: '2px dashed var(--border-primary)' }}
          >
            <div className="rounded-corner-lg p-xl" style={{ background: 'var(--brand-tertiary)' }}>
              <CalendarDays size={32} className="text-brand-primary" />
            </div>
            <div>
              <p className="text-label text-text-primary font-semibold">No events yet</p>
              <p className="text-label-sm text-text-secondary mt-xs">Create your first event to get started.</p>
            </div>
            <Button variant="primary" iconStart={<Plus size={16} />} onClick={() => navigate('/org/events/create')}>
              Create your first event
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-md">
            {myEvents.map(event => {
              const config = statusConfig[event.status] ?? statusConfig.open
              const fillPct = event.capacity > 0 ? Math.round((event.registered / event.capacity) * 100) : 0
              return (
                <div
                  key={event.id}
                  className="bg-surface-bg rounded-corner-lg overflow-hidden flex"
                  style={{ border: '1px solid var(--border-primary)' }}
                >
                  {/* no fixed height: the thumb stretches to the row height so it
                      never leaves a gap under the image */}
                  <div className="flex-shrink-0 relative overflow-hidden self-stretch" style={{ width: 120, minHeight: 90 }}>
                    <img
                      src={getEventCover(event)}
                      alt={event.title}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>

                  <div className="flex-1 flex items-center gap-xl p-lg min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-sm mb-xs flex-wrap">
                        <Badge label={config.label} variant={config.variant} />
                        <Badge label={event.category} variant="default" />
                      </div>
                      <p className="text-label text-text-primary font-semibold truncate">{event.title}</p>
                      <p className="text-video-title text-text-tertiary mt-xs">{event.date} · {event.location}</p>
                    </div>

                    <div className="flex-shrink-0 text-center" style={{ width: 120 }}>
                      <p className="text-label-sm text-text-secondary mb-xs">
                        {event.registered} / {event.capacity}
                      </p>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-primary)' }}>
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${fillPct}%`,
                            background: fillPct >= 90 ? 'var(--danger)' : fillPct >= 70 ? 'var(--warning)' : 'var(--success)',
                          }}
                        />
                      </div>
                      <p className="text-video-title text-text-tertiary mt-xs">{fillPct}% filled</p>
                    </div>

                    <div className="flex items-center gap-sm flex-shrink-0">
                      <button
                        title="View event"
                        className="rounded-corner-sm p-sm text-text-secondary hover:text-text-primary hover:bg-brand-tertiary transition-colors"
                        onClick={() => navigate(`/events/${event.slug}`)}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        title="Manage attendees"
                        className="rounded-corner-sm p-sm text-text-secondary hover:text-text-primary hover:bg-brand-tertiary transition-colors"
                        onClick={() => navigate(`/org/events/${event.id}/manage`)}
                      >
                        <Users size={16} />
                      </button>
                      <button
                        title="Edit event"
                        className="rounded-corner-sm p-sm text-text-secondary hover:text-text-primary hover:bg-brand-tertiary transition-colors"
                        onClick={() => navigate(`/org/events/${event.id}/edit`)}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        title="Delete event"
                        className="rounded-corner-sm p-sm text-danger hover:bg-brand-tertiary transition-colors"
                        onClick={() => setDeleteTarget(event.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {myEvents.length === 0 && (
        <div className="bg-surface-bg rounded-corner-lg p-xl" style={{ border: '1px solid var(--border-primary)' }}>
          <h3 className="text-label text-text-primary font-semibold mb-md">Getting started as an organiser</h3>
          <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {[
              { icon: Plus, title: 'Create an event', desc: 'Fill in the event details and publish it for students to discover.' },
              { icon: Users, title: 'Manage registrations', desc: 'See who registered and monitor your event capacity in real time.' },
              { icon: Settings, title: 'Update event details', desc: 'Edit capacity, status, time, or location any time before the event.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col gap-sm">
                <div className="rounded-corner-sm p-sm w-fit" style={{ background: 'var(--brand-tertiary)' }}>
                  <Icon size={14} className="text-brand-primary" />
                </div>
                <p className="text-label-sm text-text-primary font-semibold">{title}</p>
                <p className="text-video-title text-text-secondary" style={{ lineHeight: 1.6 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Student Ticket"
        size="medium"
        footer={
          <div className="flex items-center justify-end w-full">
            <Button variant="neutral" onClick={() => setScannerOpen(false)}>Close</Button>
          </div>
        }
      >
        {/* Live camera scanning is deferred to a later phase — no backend exists yet to
            validate scans, so we show a neutral coming-soon placeholder instead of
            requesting device camera access. */}
        <div className="flex flex-col items-center text-center gap-lg py-2xl px-lg">
          <div
            className="rounded-corner-lg p-xl flex items-center justify-center"
            style={{ background: 'var(--brand-tertiary)' }}
          >
            <QrCode size={32} className="text-brand-primary" />
          </div>
          <div className="flex flex-col gap-xs" style={{ maxWidth: 340 }}>
            <p className="text-title text-text-primary font-semibold">Scanner — Coming Soon</p>
            <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
              Live QR scanning will be available in the next phase. For now, use manual check-in.
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete event"
        size="small"
        footer={
          <div className="flex gap-md justify-end">
            <Button variant="neutral" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="primary" onClick={handleDelete}>Delete event</Button>
          </div>
        }
      >
        <div className="flex flex-col gap-md">
          <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
            Are you sure you want to delete{' '}
            <strong className="text-text-primary">{targetEvent?.title}</strong>?
            This action cannot be undone and all registration data will be lost.
          </p>
        </div>
      </Modal>
    </div>
  )
}
