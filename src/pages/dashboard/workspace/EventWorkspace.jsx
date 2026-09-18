import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../../services/api.js'
import { useToast } from '../../../context/ToastContext.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import './EventWorkspace.css'

const STATUS_COLORS = {
  draft: 'status--draft', published: 'status--published',
  ongoing: 'status--ongoing', completed: 'status--completed', cancelled: 'status--cancelled',
}

function fmtEventDate(startsAt, endsAt) {
  if (!startsAt) return '—'
  const s = new Date(startsAt)
  const e = endsAt ? new Date(endsAt) : null
  const dateStr = s.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
  const timeStr = s.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
  const endStr = e ? ` – ${e.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}` : ''
  return `${dateStr} · ${timeStr}${endStr}`
}

export default function EventWorkspace() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    api.events.get(id).then((res) => {
      if (res.error) setNotFound(true)
      else setEvent(res.data)
    })
  }, [id])

  // close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    const h = () => setMenuOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menuOpen])

  async function handleStatusChange(newStatus) {
    const label = newStatus === 'published' ? 'Publish' : newStatus === 'draft' ? 'Unpublish' : 'Cancel'
    setConfirmDialog({
      title: `${label} "${event.title}"?`,
      body: newStatus === 'cancelled'
        ? 'Cancelling will notify registered attendees. This cannot be undone.'
        : newStatus === 'draft' ? 'This will remove the event from the public listing.'
        : 'The event will appear publicly and accept registrations.',
      confirmLabel: label,
      variant: newStatus === 'cancelled' ? 'danger' : 'primary',
      onConfirm: async () => {
        setActionLoading(true)
        const res = await api.events.setStatus(event.id, newStatus)
        setActionLoading(false)
        setConfirmDialog(null)
        if (res.error) toast({ message: res.error.message, variant: 'error' })
        else { toast({ message: `Event ${newStatus}.`, variant: 'success' }); setEvent(res.data) }
      },
    })
  }

  async function handleDelete() {
    setConfirmDialog({
      title: `Delete "${event.title}"?`,
      body: 'This will permanently remove the event. This cannot be undone.',
      confirmLabel: 'Delete event',
      variant: 'danger',
      onConfirm: async () => {
        setActionLoading(true)
        const res = await api.events.remove(event.id)
        setActionLoading(false)
        setConfirmDialog(null)
        if (res.error) toast({ message: res.error.message, variant: 'error' })
        else { toast({ message: 'Event deleted.' }); navigate('/dashboard/events') }
      },
    })
  }

  if (notFound) {
    return (
      <div className="ws-not-found">
        <h2>Event not found</h2>
        <Link to="/dashboard/events" className="btn btn--ghost">← My Events</Link>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="ws-loading">
        <div className="skeleton" style={{ width: 200, height: 18 }} />
        <div className="skeleton" style={{ width: 320, height: 32, marginTop: 12 }} />
      </div>
    )
  }

  const status = event.status
  const canPublish   = status === 'draft'
  const canUnpublish = status === 'published' && event.registeredCount === 0
  const canCancel    = status === 'published' || status === 'ongoing'
  const canDelete    = status === 'draft' || status === 'cancelled'
  const canEdit      = status === 'draft' || status === 'published'

  return (
    <div className="ws">
      {/* back link */}
      <Link to="/dashboard/events" className="ws-back">← My Events</Link>

      {/* workspace header */}
      <div className="ws-header">
        <div className="ws-header__left">
          <h1 className="ws-title">{event.title}</h1>
          <p className="ws-meta">
            {fmtEventDate(event.startsAt, event.endsAt)}
            {event.venue?.name ? ` · ${event.venue.name}` : ''}
          </p>
          <span className={`status-pill ${STATUS_COLORS[event.status]}`}>{event.status}</span>
        </div>
        <div className="ws-header__right">
          <div className="action-menu" onMouseDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              Actions •••
            </button>
            {menuOpen && (
              <div className="action-menu__list" role="menu">
                {canEdit && (
                  <button role="menuitem" className="action-menu__item"
                    onClick={() => { setMenuOpen(false); navigate(`/dashboard/events/${id}/edit`) }}>
                    Edit event
                  </button>
                )}
                {canPublish && (
                  <button role="menuitem" className="action-menu__item"
                    onClick={() => { setMenuOpen(false); handleStatusChange('published') }}>
                    Publish
                  </button>
                )}
                {canUnpublish && (
                  <button role="menuitem" className="action-menu__item"
                    onClick={() => { setMenuOpen(false); handleStatusChange('draft') }}>
                    Unpublish
                  </button>
                )}
                {canCancel && (
                  <button role="menuitem" className="action-menu__item action-menu__item--danger"
                    onClick={() => { setMenuOpen(false); handleStatusChange('cancelled') }}>
                    Cancel event
                  </button>
                )}
                {canDelete && (
                  <button role="menuitem" className="action-menu__item action-menu__item--danger"
                    onClick={() => { setMenuOpen(false); handleDelete() }}>
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* tab bar */}
      <nav className="ws-tabs" role="tablist" aria-label="Event workspace tabs">
        <NavLink
          to={`/dashboard/events/${id}`}
          end
          className={({ isActive }) => `ws-tab${isActive ? ' ws-tab--active' : ''}`}
          aria-current={undefined}
        >
          Overview
        </NavLink>
        <NavLink
          to={`/dashboard/events/${id}/attendees`}
          className={({ isActive }) => `ws-tab${isActive ? ' ws-tab--active' : ''}`}
        >
          Attendees
        </NavLink>
        <NavLink
          to={`/dashboard/events/${id}/check-in`}
          className={({ isActive }) => `ws-tab${isActive ? ' ws-tab--active' : ''}`}
        >
          Check-in
        </NavLink>
        <NavLink
          to={`/dashboard/events/${id}/feedback`}
          className={({ isActive }) => `ws-tab${isActive ? ' ws-tab--active' : ''}`}
        >
          Feedback
        </NavLink>
      </nav>

      {/* tab content */}
      <div className="ws-content">
        <Outlet context={{ event, setEvent }} />
      </div>

      {/* shared confirm dialog */}
      {confirmDialog && (
        <div className="dialog-overlay" role="dialog" aria-modal="true">
          <div className="dialog">
            <h2 className="dialog__title">{confirmDialog.title}</h2>
            <p className="dialog__body">{confirmDialog.body}</p>
            <div className="dialog__actions">
              <button className="btn btn--ghost" onClick={() => setConfirmDialog(null)} disabled={actionLoading}>Cancel</button>
              <button
                className={`btn ${confirmDialog.variant === 'danger' ? 'btn--danger' : 'btn--primary'}`}
                onClick={confirmDialog.onConfirm}
                disabled={actionLoading}
              >
                {actionLoading ? 'Working…' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
