import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { api } from '../../services/api.js'
import PageHeader from '../../components/layout/PageHeader.jsx'
import './DashboardPage.css'
import './OrganizerEvents.css'

const STATUS_LABELS = {
  all: 'All', draft: 'Draft', published: 'Published',
  ongoing: 'Ongoing', completed: 'Completed', cancelled: 'Cancelled',
}

const STATUS_COLORS = {
  draft: 'status--draft', published: 'status--published',
  ongoing: 'status--ongoing', completed: 'status--completed', cancelled: 'status--cancelled',
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}

function CapacityMeter({ registered, capacity }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0
  const full = pct >= 100
  return (
    <div className="cap-meter">
      <div className="cap-meter__track">
        <div
          className={`cap-meter__fill${full ? ' cap-meter__fill--full' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="cap-meter__label">{registered}/{capacity}</span>
    </div>
  )
}

function ActionMenu({ event, onStatusChange, onDelete }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    function handler(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const status = event.status
  const canPublish   = status === 'draft'
  const canUnpublish = status === 'published' && event.registeredCount === 0
  const canCancel    = status === 'published' || status === 'ongoing'
  const canDelete    = status === 'draft' || status === 'cancelled'
  const canEdit      = status === 'draft' || status === 'published'

  return (
    <div className="action-menu" ref={ref}>
      <button
        type="button"
        className="btn btn--ghost btn--sm action-menu__trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        •••
      </button>
      {open && (
        <div className="action-menu__list" role="menu">
          {canEdit && (
            <button
              role="menuitem"
              className="action-menu__item"
              onClick={() => { setOpen(false); navigate(`/dashboard/events/${event.id}/edit`) }}
            >
              Edit
            </button>
          )}
          {canPublish && (
            <button role="menuitem" className="action-menu__item" onClick={() => { setOpen(false); onStatusChange(event, 'published') }}>
              Publish
            </button>
          )}
          {canUnpublish && (
            <button role="menuitem" className="action-menu__item" onClick={() => { setOpen(false); onStatusChange(event, 'draft') }}>
              Unpublish
            </button>
          )}
          {canCancel && (
            <button role="menuitem" className="action-menu__item action-menu__item--danger" onClick={() => { setOpen(false); onStatusChange(event, 'cancelled') }}>
              Cancel event
            </button>
          )}
          {canDelete && (
            <button role="menuitem" className="action-menu__item action-menu__item--danger" onClick={() => { setOpen(false); onDelete(event) }}>
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function ConfirmDialog({ title, body, confirmLabel, variant = 'danger', onConfirm, onCancel, loading }) {
  return (
    <div className="dialog-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog">
        <h2 className="dialog__title">{title}</h2>
        <p className="dialog__body">{body}</p>
        <div className="dialog__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>Cancel</button>
          <button
            type="button"
            className={`btn ${variant === 'danger' ? 'btn--danger' : 'btn--primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function OrganizerEvents() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [events, setEvents] = useState(null)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [confirmDialog, setConfirmDialog] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    const res = await api.events.listByOrganizer(user.id, { q, status: filterStatus })
    if (!res.error) setEvents(res.data)
    setLoading(false)
  }, [user?.id, q, filterStatus])

  useEffect(() => { load() }, [load])

  async function handleStatusChange(event, newStatus) {
    const label = newStatus === 'published' ? 'Publish' : newStatus === 'draft' ? 'Unpublish' : 'Cancel'
    setConfirmDialog({
      title: `${label} "${event.title}"?`,
      body: newStatus === 'cancelled'
        ? 'Cancelling will notify registered attendees. This cannot be undone.'
        : newStatus === 'draft'
        ? 'This will remove the event from the public listing.'
        : 'The event will appear publicly and accept registrations.',
      confirmLabel: label,
      variant: newStatus === 'cancelled' ? 'danger' : 'primary',
      onConfirm: async () => {
        setActionLoading(true)
        const res = await api.events.setStatus(event.id, newStatus)
        setActionLoading(false)
        setConfirmDialog(null)
        if (res.error) {
          toast({ message: res.error.message, variant: 'error' })
        } else {
          toast({ message: `Event ${newStatus}.`, variant: 'success' })
          load()
        }
      },
    })
  }

  async function handleDelete(event) {
    setConfirmDialog({
      title: `Delete "${event.title}"?`,
      body: 'This will permanently remove the event and all its data. This cannot be undone.',
      confirmLabel: 'Delete event',
      variant: 'danger',
      onConfirm: async () => {
        setActionLoading(true)
        const res = await api.events.remove(event.id)
        setActionLoading(false)
        setConfirmDialog(null)
        if (res.error) {
          toast({ message: res.error.message, variant: 'error' })
        } else {
          toast({ message: 'Event deleted.', variant: 'default' })
          load()
        }
      },
    })
  }

  const statusCounts = {}
  if (events) {
    events.forEach((e) => {
      statusCounts[e.status] = (statusCounts[e.status] || 0) + 1
    })
  }

  return (
    <div className="dash-page">
      <PageHeader
        title="My Events"
        action={
          <Link to="/dashboard/events/new" className="btn btn--primary">
            + Create event
          </Link>
        }
      />

      <div className="oe-toolbar">
        <input
          type="search"
          className="oe-search"
          placeholder="Search events…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search events"
        />
      </div>

      <div className="oe-filters" role="group" aria-label="Filter by status">
        {Object.entries(STATUS_LABELS).map(([val, label]) => (
          <button
            key={val}
            type="button"
            className={`chip${filterStatus === val ? ' chip--active' : ''}`}
            onClick={() => setFilterStatus(val)}
          >
            {label}
            {val !== 'all' && statusCounts[val] ? (
              <span className="oe-filter-count">{statusCounts[val]}</span>
            ) : null}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="oe-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="oe-row oe-row--skeleton">
              <div className="skeleton" style={{ width: 72, height: 56, borderRadius: 8, flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="skeleton skeleton--text" />
                <span className="skeleton skeleton--text" style={{ width: 80 }} />
              </div>
            </div>
          ))}
        </div>
      ) : !events || events.length === 0 ? (
        <div className="card empty-state dash-empty">
          <h2 className="empty-state__title">
            {filterStatus !== 'all' ? `No ${filterStatus} events` : 'No events yet'}
          </h2>
          <p className="empty-state__line">
            {filterStatus !== 'all'
              ? 'Try a different filter.'
              : 'Create your first event to start collecting registrations.'}
          </p>
          {filterStatus === 'all' && (
            <Link to="/dashboard/events/new" className="btn btn--ghost">Create event</Link>
          )}
        </div>
      ) : (
        <div className="oe-list">
          {events.map((ev) => (
            <div key={ev.id} className="oe-row" style={{ cursor: 'pointer' }} onClick={() => navigate(`/dashboard/events/${ev.id}`)}>
              <div className="oe-thumb">
                {ev.coverImageUrl
                  ? <img src={ev.coverImageUrl} alt="" className="oe-thumb__img" />
                  : <div className="oe-thumb__placeholder" aria-hidden="true">
                      {ev.title[0]}
                    </div>
                }
              </div>
              <div className="oe-info">
                <span className="oe-title">{ev.title}</span>
                <span className="oe-meta">
                  {fmtDate(ev.startsAt)} · {ev.venue?.name || 'TBD'} · {ev.category}
                </span>
              </div>
              <CapacityMeter registered={ev.registeredCount} capacity={ev.capacity} />
              <span className={`status-pill ${STATUS_COLORS[ev.status]}`}>{ev.status}</span>
              <div onClick={(e) => e.stopPropagation()}>
                <ActionMenu
                  event={ev}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          body={confirmDialog.body}
          confirmLabel={confirmDialog.confirmLabel}
          variant={confirmDialog.variant}
          loading={actionLoading}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}
    </div>
  )
}
