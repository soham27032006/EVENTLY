import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../../../services/api.js'
import { subscribe } from '../../../services/storage.js'
import { useToast } from '../../../context/ToastContext.jsx'
import './WorkspaceAttendees.css'

const PAGE_SIZE = 20

function relDate(iso) {
  const diff = Math.round((Date.now() - new Date(iso)) / 60000)
  if (diff < 1) return 'just now'
  if (diff < 60) return `${diff}m ago`
  const h = Math.round(diff / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}
function fmtTime(iso) {
  if (!iso) return null
  return new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
}
function escCsv(v) {
  const s = String(v ?? '')
  if (/[,"\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

const STATUS_CHIPS = ['All', 'Confirmed', 'Waitlisted', 'Cancelled']
const CHECKIN_CHIPS = ['All', 'Checked in', 'Not checked in']

export default function WorkspaceAttendees() {
  const { id } = useParams()
  const { event } = useOutletContext()
  const { toast } = useToast()

  const [regs, setRegs] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [checkinFilter, setCheckinFilter] = useState('All')
  const [sort, setSort] = useState({ col: 'registered', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [drawer, setDrawer] = useState(null) // registration object
  const [confirmCancel, setConfirmCancel] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const drawerRef = useRef(null)
  const triggerRef = useRef(null)

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250)
    return () => clearTimeout(t)
  }, [q])

  function load() {
    setLoading(true)
    api.registrations.listByEvent(id, { limit: 1000 }).then((res) => {
      if (res.error) setError(res.error.message)
      else { setRegs(res.data); setError(null) }
      setLoading(false)
    })
  }

  useEffect(() => {
    load()
    return subscribe(() => load())
  }, [id])

  // drawer keyboard handling
  useEffect(() => {
    if (!drawer) return
    function handler(e) {
      if (e.key === 'Escape') closeDrawer()
    }
    document.addEventListener('keydown', handler)
    drawerRef.current?.focus()
    return () => document.removeEventListener('keydown', handler)
  }, [drawer])

  function openDrawer(reg, trigEl) {
    triggerRef.current = trigEl
    setDrawer(reg)
  }
  function closeDrawer() {
    setDrawer(null)
    triggerRef.current?.focus()
  }

  // filter + sort + paginate
  const filtered = useMemo(() => {
    if (!regs) return []
    let r = regs
    if (debouncedQ) {
      const lq = debouncedQ.toLowerCase()
      r = r.filter((x) =>
        x.attendee.fullName.toLowerCase().includes(lq) ||
        x.attendee.email.toLowerCase().includes(lq) ||
        x.ticketCode.toLowerCase().includes(lq),
      )
    }
    if (statusFilter !== 'All') r = r.filter((x) => x.status === statusFilter.toLowerCase())
    if (checkinFilter === 'Checked in')   r = r.filter((x) => x.checkedInAt)
    if (checkinFilter === 'Not checked in') r = r.filter((x) => !x.checkedInAt)

    r = [...r].sort((a, b) => {
      let av, bv
      if (sort.col === 'name')      { av = a.attendee.fullName; bv = b.attendee.fullName }
      if (sort.col === 'registered') { av = a.createdAt; bv = b.createdAt }
      if (sort.col === 'checkin')    { av = a.checkedInAt || ''; bv = b.checkedInAt || '' }
      if (av < bv) return sort.dir === 'asc' ? -1 : 1
      if (av > bv) return sort.dir === 'asc' ? 1 : -1
      return 0
    })
    return r
  }, [regs, debouncedQ, statusFilter, checkinFilter, sort])

  const statusCounts = useMemo(() => {
    if (!regs) return {}
    return {
      Confirmed: regs.filter((r) => r.status === 'confirmed').length,
      Waitlisted: regs.filter((r) => r.status === 'waitlisted').length,
      Cancelled:  regs.filter((r) => r.status === 'cancelled').length,
    }
  }, [regs])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function toggleSort(col) {
    setSort((s) => s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'desc' })
    setPage(1)
  }

  function clearFilters() {
    setQ('')
    setDebouncedQ('')
    setStatusFilter('All')
    setCheckinFilter('All')
  }

  // CSV export
  function exportCsv() {
    const cols = ['Name', 'Email', 'Phone', 'Organization', 'Year', 'Ticket Code', 'Status', 'Registered At', 'Checked In At']
    const rows = filtered.map((r) => [
      r.attendee.fullName,
      r.attendee.email,
      r.attendee.phone ?? '',
      r.attendee.organization ?? '',
      r.attendee.yearOrDesignation ?? '',
      r.ticketCode,
      r.status,
      r.createdAt,
      r.checkedInAt ?? '',
    ].map(escCsv).join(','))
    const csv = [cols.map(escCsv).join(','), ...rows].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${event.slug ?? event.id}-attendees.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleManualCheckin(reg) {
    setActionLoading(true)
    const res = await api.checkins.manual({ eventId: id, registrationId: reg.id })
    setActionLoading(false)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else { toast({ message: `${reg.attendee.fullName} checked in.`, variant: 'success' }); load() }
  }

  async function handleUndoCheckin(reg) {
    const checkins = await api.checkins.listByEvent(id)
    if (checkins.error) { toast({ message: 'Could not undo.', variant: 'error' }); return }
    const chk = checkins.data.find((c) => c.registrationId === reg.id)
    if (!chk) { toast({ message: 'Check-in record not found.', variant: 'error' }); return }
    setActionLoading(true)
    const res = await api.checkins.undo(chk.id)
    setActionLoading(false)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else { toast({ message: 'Check-in undone.' }); load() }
  }

  async function handleCancelReg(reg) {
    setConfirmCancel(reg)
  }

  async function confirmCancelReg() {
    setActionLoading(true)
    const res = await api.registrations.cancel(confirmCancel.id)
    setActionLoading(false)
    setConfirmCancel(null)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else { toast({ message: 'Registration cancelled.' }); load(); if (drawer?.id === confirmCancel.id) closeDrawer() }
  }

  function SortCaret({ col }) {
    if (sort.col !== col) return <span className="sort-caret sort-caret--inactive">↕</span>
    return <span className="sort-caret">{sort.dir === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <div className="at">
      {/* toolbar */}
      <div className="at-toolbar">
        <div className="at-search-wrap">
          <span className="at-search-icon">⌕</span>
          <input
            className="at-search"
            type="search"
            placeholder="Search name, email or code"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
            aria-label="Search attendees"
          />
        </div>
        <div className="at-filters">
          <div className="at-chip-group" role="group" aria-label="Filter by status">
            {STATUS_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip${statusFilter === c ? ' chip--active' : ''}`}
                onClick={() => { setStatusFilter(c); setPage(1) }}
              >
                {c}{c !== 'All' && statusCounts[c] != null ? ` (${statusCounts[c]})` : ''}
              </button>
            ))}
          </div>
          <div className="at-chip-group" role="group" aria-label="Filter by check-in">
            {CHECKIN_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip${checkinFilter === c ? ' chip--active' : ''}`}
                onClick={() => { setCheckinFilter(c); setPage(1) }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm at-export"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          title={filtered.length === 0 ? 'No attendees match the current filters' : 'Export to CSV'}
        >
          Export CSV
        </button>
      </div>

      {/* table */}
      {loading ? (
        <div className="at-table">
          <table className="at-table__el">
            <tbody>
              {[1,2,3,4,5].map((i) => (
                <tr key={i}><td colSpan={6} className="at-skeleton-row"><span className="skeleton" style={{ width: '100%', height: 20 }} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : error ? (
        <div className="at-state-msg">
          <p>{error}</p>
          <button className="btn btn--ghost" onClick={load}>Try again</button>
        </div>
      ) : !regs || regs.length === 0 ? (
        <div className="at-state-msg">
          <p className="at-state-msg__title">No registrations yet</p>
          <p className="at-state-msg__sub">Registrations appear here once people sign up for this event.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="at-state-msg">
          <p className="at-state-msg__title">No attendees match your filters</p>
          <button className="btn btn--ghost" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <>
          <div className="at-table">
            <table className="at-table__el">
              <thead>
                <tr className="at-thead-row">
                  <th scope="col" className="at-th">
                    <button className="at-sort-btn" onClick={() => toggleSort('name')} aria-sort={sort.col === 'name' ? sort.dir + 'ending' : 'none'}>
                      Attendee <SortCaret col="name" />
                    </button>
                  </th>
                  <th scope="col" className="at-th">Code</th>
                  <th scope="col" className="at-th">
                    <button className="at-sort-btn" onClick={() => toggleSort('registered')} aria-sort={sort.col === 'registered' ? sort.dir + 'ending' : 'none'}>
                      Registered <SortCaret col="registered" />
                    </button>
                  </th>
                  <th scope="col" className="at-th">Status</th>
                  <th scope="col" className="at-th">
                    <button className="at-sort-btn" onClick={() => toggleSort('checkin')} aria-sort={sort.col === 'checkin' ? sort.dir + 'ending' : 'none'}>
                      Check-in <SortCaret col="checkin" />
                    </button>
                  </th>
                  <th scope="col" className="at-th at-th--actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((reg) => (
                  <tr key={reg.id} className="at-row">
                    <td className="at-td">
                      <button
                        type="button"
                        className="at-name-btn"
                        onClick={(e) => openDrawer(reg, e.currentTarget)}
                      >
                        <span className="at-name">{reg.attendee.fullName}</span>
                        <span className="at-email">{reg.attendee.email}</span>
                      </button>
                    </td>
                    <td className="at-td at-td--code">{reg.ticketCode}</td>
                    <td className="at-td at-td--date" title={reg.createdAt}>{relDate(reg.createdAt)}</td>
                    <td className="at-td">
                      <span className={`status-pill status--${reg.status}`}>{reg.status}</span>
                    </td>
                    <td className="at-td">
                      {reg.checkedInAt
                        ? <span className="at-checkin-cell at-checkin-cell--done">
                            <span className="at-checkin-label">Checked in</span>
                            <span className="at-checkin-time">{fmtTime(reg.checkedInAt)}</span>
                          </span>
                        : <span className="at-checkin-cell at-checkin-cell--none">—</span>
                      }
                    </td>
                    <td className="at-td at-td--actions">
                      <AtActionMenu
                        reg={reg}
                        onView={(e) => openDrawer(reg, e.currentTarget)}
                        onCheckin={() => handleManualCheckin(reg)}
                        onUndo={() => handleUndoCheckin(reg)}
                        onCancel={() => handleCancelReg(reg)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* pagination */}
          {totalPages > 1 && (
            <div className="at-pagination">
              <span className="at-pagination__info">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <div className="at-pagination__controls">
                <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>←</button>
                <span className="at-pagination__pages">Page {page} of {totalPages}</span>
                <button className="btn btn--ghost btn--sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>→</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* attendee drawer */}
      {drawer && (
        <div className="at-drawer-backdrop" onClick={closeDrawer} aria-hidden="true">
          <aside
            ref={drawerRef}
            className="at-drawer"
            onClick={(e) => e.stopPropagation()}
            tabIndex={-1}
            aria-label={`Attendee details: ${drawer.attendee.fullName}`}
          >
            <div className="at-drawer-header">
              <h2 className="at-drawer-name">{drawer.attendee.fullName}</h2>
              <button type="button" className="at-drawer-close" onClick={closeDrawer} aria-label="Close drawer">×</button>
            </div>

            <div className="at-drawer-meta">
              <span>{drawer.attendee.email}</span>
              {drawer.attendee.phone && <span>{drawer.attendee.phone}</span>}
              {drawer.attendee.organization && <span>{drawer.attendee.organization}</span>}
              {drawer.attendee.yearOrDesignation && <span>{drawer.attendee.yearOrDesignation}</span>}
            </div>

            {/* ticket code with copy */}
            <div className="at-drawer-code-row">
              <code className="at-drawer-code">{drawer.ticketCode}</code>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  navigator.clipboard.writeText(drawer.ticketCode)
                  toast({ message: 'Code copied!' })
                }}
              >
                Copy
              </button>
            </div>

            {/* QR code — white box for camera reliability */}
            <div className="at-drawer-qr-wrap">
              <div className="at-drawer-qr-box">
                <QRCodeSVG
                  value={drawer.qrPayload}
                  size={180}
                  aria-label={`QR code for ticket ${drawer.ticketCode}`}
                />
              </div>
            </div>

            {/* status */}
            <div className="at-drawer-status-row">
              <div>
                <span className="at-drawer-status-label">Status</span>
                <span className={`status-pill status--${drawer.status}`}>{drawer.status}</span>
              </div>
              <div>
                <span className="at-drawer-status-label">Check-in</span>
                {drawer.checkedInAt
                  ? <span className="at-drawer-checkin-done">✓ {fmtTime(drawer.checkedInAt)}</span>
                  : <span className="at-drawer-checkin-none">Not checked in</span>
                }
              </div>
            </div>

            {/* actions */}
            <div className="at-drawer-actions">
              {drawer.status !== 'cancelled' && (
                drawer.checkedInAt
                  ? <button className="btn btn--ghost" onClick={() => handleUndoCheckin(drawer)} disabled={actionLoading}>
                      Undo check-in
                    </button>
                  : <button className="btn btn--primary" onClick={() => handleManualCheckin(drawer)} disabled={actionLoading}>
                      Check in manually
                    </button>
              )}
              {drawer.status !== 'cancelled' && (
                <button className="btn btn--ghost at-btn-danger" onClick={() => handleCancelReg(drawer)} disabled={actionLoading}>
                  Cancel registration
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* cancel confirm dialog */}
      {confirmCancel && (
        <div className="dialog-overlay" role="dialog" aria-modal="true">
          <div className="dialog">
            <h2 className="dialog__title">Cancel registration?</h2>
            <p className="dialog__body">Cancel {confirmCancel.attendee.fullName}'s registration for this event?</p>
            <div className="dialog__actions">
              <button className="btn btn--ghost" onClick={() => setConfirmCancel(null)} disabled={actionLoading}>Keep</button>
              <button className="btn btn--danger" onClick={confirmCancelReg} disabled={actionLoading}>
                {actionLoading ? 'Cancelling…' : 'Cancel registration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function AtActionMenu({ reg, onView, onCheckin, onUndo, onCancel }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div className="action-menu" ref={ref}>
      <button type="button" className="btn btn--ghost btn--sm action-menu__trigger"
        onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        •••
      </button>
      {open && (
        <div className="action-menu__list" role="menu" style={{ right: 0 }}>
          <button role="menuitem" className="action-menu__item" onClick={(e) => { setOpen(false); onView(e) }}>View details</button>
          {reg.status !== 'cancelled' && (
            reg.checkedInAt
              ? <button role="menuitem" className="action-menu__item" onClick={() => { setOpen(false); onUndo() }}>Undo check-in</button>
              : <button role="menuitem" className="action-menu__item" onClick={() => { setOpen(false); onCheckin() }}>Check in manually</button>
          )}
          {reg.status !== 'cancelled' && (
            <button role="menuitem" className="action-menu__item action-menu__item--danger" onClick={() => { setOpen(false); onCancel() }}>Cancel registration</button>
          )}
        </div>
      )}
    </div>
  )
}
