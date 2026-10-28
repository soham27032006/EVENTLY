import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Modal } from '@figma/astraui'
import { Plus, CalendarDays, Users, TrendingUp, Ticket, Edit2, Trash2, Settings, Eye, ScanLine, Crown, MapPin, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { usePlan } from '../context/SubscriptionContext'
import { PriorityBadge } from '../components/PlanGate'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="od-card od-stat">
      <div className="od-stat-tile"><Icon size={22} /></div>
      <div className="od-stat-body">
        <span className="od-stat-label">{label}</span>
        <p className="od-stat-value">{value}</p>
        {sub && <p className="od-stat-caption">{sub}</p>}
      </div>
      <Icon size={72} className="od-stat-deco" aria-hidden="true" />
    </div>
  )
}

export default function OrgDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getEventsByOrganiser, deleteEvent } = useEvents()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const { plan } = usePlan()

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
    <>
    <div className="od-page p-2xl animate-fade-up">
      <div className="od-header">
        <div>
          <h1 className="act-h1 text-text-primary">My <span className="act-accent">Events</span></h1>
        </div>
        <div className="od-actions">
          <button type="button" className="od-btn-outline" onClick={() => navigate('/pricing')}>
            <Crown size={16} /> {plan.name} plan
          </button>
          <button type="button" className="od-btn-outline" onClick={() => navigate('/org/check-in')}>
            <ScanLine size={16} /> Scan Ticket
          </button>
          <button type="button" className="od-btn-primary" onClick={() => navigate('/org/events/create')}>
            <Plus size={16} /> Create Event
          </button>
        </div>
      </div>

      <div className="od-stats">
        <StatCard icon={CalendarDays} label="My Events" value={String(myEvents.length)} sub="total created" />
        <StatCard icon={Users} label="Total Registrations" value={String(totalRegistered)} sub={`across ${myEvents.length} ${myEvents.length === 1 ? 'event' : 'events'}`} />
        <StatCard icon={TrendingUp} label="Live Events" value={String(liveEvents)} sub="open for registration" />
        <StatCard icon={Ticket} label="Fill Rate" value={`${fillRate}%`} sub="avg capacity used" />
      </div>

      <section className="od-card od-list-card">
        <div className="od-list-head">
          <h2 className="od-list-title"><CalendarDays size={20} className="od-muted-icon" /> All events</h2>
          <span className="od-count">{myEvents.length} event{myEvents.length !== 1 ? 's' : ''}</span>
        </div>

        {myEvents.length === 0 ? (
          <div className="od-empty">
            <div className="od-empty-art">
              <div className="od-empty-circle"><CalendarDays size={36} /></div>
              <Sparkles size={18} className="od-spark od-spark-1" aria-hidden="true" />
              <Sparkles size={14} className="od-spark od-spark-2" aria-hidden="true" />
            </div>
            <div>
              <p className="od-empty-title">No events yet</p>
              <p className="od-empty-text">Create your first event to get started.</p>
            </div>
            <button type="button" className="od-btn-primary" onClick={() => navigate('/org/events/create')}>
              <Plus size={16} /> Create your first event
            </button>
          </div>
        ) : (
          <ul className="od-list">
            {myEvents.map(event => {
              const config = statusConfig[event.status] ?? statusConfig.open
              const fillPct = event.capacity > 0 ? Math.round((event.registered / event.capacity) * 100) : 0
              const level = fillPct >= 90 ? 'is-high' : fillPct >= 70 ? 'is-mid' : ''
              return (
                <li key={event.id} className="od-row">
                  <div className="od-thumb">
                    <img src={getEventCover(event)} alt={event.title} />
                  </div>

                  <div className="od-row-main">
                    <div className="od-chips">
                      <span className={`od-chip od-chip-${config.variant}`}>{config.label}</span>
                      <span className="od-chip od-chip-muted">{event.category}</span>
                      <PriorityBadge email={event.createdByEmail} />
                    </div>
                    <p className="od-row-title">{event.title}</p>
                    <p className="od-row-meta">
                      <CalendarDays size={13} /> {event.date}
                      <span className="od-dot" aria-hidden="true">·</span>
                      <MapPin size={13} /> {event.location}
                    </p>
                  </div>

                  <div className="od-progress">
                    <div className="od-progress-top">
                      <span>{event.registered} / {event.capacity}</span>
                      <span className="od-progress-pct">{fillPct}%</span>
                    </div>
                    <div className="od-bar">
                      <div className={`od-bar-fill ${level}`} style={{ width: `${Math.min(fillPct, 100)}%` }} />
                    </div>
                    <p className="od-progress-cap">registrations filled</p>
                  </div>

                  <div className="od-row-actions">
                    <button type="button" title="View event" aria-label="View event" className="od-icon-btn" onClick={() => navigate(`/events/${event.slug}`)}>
                      <Eye size={16} />
                    </button>
                    <button type="button" title="Edit event" aria-label="Edit event" className="od-icon-btn" onClick={() => navigate(`/org/events/${event.id}/edit`)}>
                      <Edit2 size={16} />
                    </button>
                    <button type="button" title="Delete event" aria-label="Delete event" className="od-icon-btn od-icon-danger" onClick={() => setDeleteTarget(event.id)}>
                      <Trash2 size={16} />
                    </button>
                    <button type="button" title="Manage attendees" className="od-manage-btn" onClick={() => navigate(`/org/events/${event.id}/manage`)}>
                      <Users size={15} /> Manage
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {myEvents.length === 0 && (
        <section className="od-card">
          <h3 className="od-list-title od-guide-title">Getting started as an organiser</h3>
          <div className="od-guide">
            {[
              { icon: Plus, title: 'Create an event', desc: 'Fill in the event details and publish it for students to discover.' },
              { icon: Users, title: 'Manage registrations', desc: 'See who registered and monitor your event capacity in real time.' },
              { icon: Settings, title: 'Update event details', desc: 'Edit capacity, status, time, or location any time before the event.' },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div key={title} className="od-guide-step">
                <div className="od-guide-icon"><Icon size={16} /></div>
                <span className="od-guide-num">0{i + 1}</span>
                <p className="od-guide-name">{title}</p>
                <p className="od-guide-desc">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>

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
    </>
  )
}
