import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Tabs, Modal } from '@figma/astraui'
import {
  ArrowLeft, Users, AlertTriangle, Search, ScanLine, CheckCircle2, Award, Lock, Download,
  CalendarX2, Calendar, MapPin, Ticket, Armchair, UserCheck, Pencil, Settings2, Inbox, Trophy,
} from 'lucide-react'
import AwardCertificateModal from '../components/AwardCertificateModal'
import { awardTier } from '../utils/certificate'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { useCheckIns } from '../context/CheckInsContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { usePlan, useSubscription } from '../context/SubscriptionContext'
import CertificateModal from '../components/CertificateModal'
import { UpgradePrompt } from '../components/PlanGate'
import { InputField } from '../components/fields'
import { formatCheckInTime } from '../utils/checkIn'
import { countActiveEvents, isActiveEvent, formatLimit } from '../utils/subscription'
import { toCsv, downloadCsv } from '../utils/csv'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'

const FIRST = ['Arjun', 'Priya', 'Mohammed', 'Sara', 'Raj', 'Ananya', 'Vikram', 'Ishaan', 'Neha', 'Amit', 'Divya', 'Kiran', 'Rohit', 'Meera', 'Aditya', 'Pooja', 'Suresh', 'Kavita', 'Rahul', 'Sanya']
const LAST  = ['Sharma', 'Patel', 'Khan', 'Mehta', 'Singh', 'Kumar', 'Nair', 'Joshi', 'Verma', 'Gupta', 'Iyer', 'Reddy', 'Pillai', 'Chatterjee', 'Bose', 'Das', 'Mishra', 'Rao', 'Tiwari', 'Agarwal']
const COLLEGES = ['iit', 'bits', 'vit', 'nit', 'srm', 'manipal']

function generateAttendees(seed, count) {
  const hash = (s) => s.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)
  return Array.from({ length: count }, (_, i) => {
    const h = hash(seed + i)
    const first = FIRST[Math.abs(h) % FIRST.length]
    const last = LAST[Math.abs(h * 13) % LAST.length]
    const college = COLLEGES[Math.abs(h * 7) % COLLEGES.length]
    return {
      id: `att-${i}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@${college}.edu.in`,
      ticket: `EVT-${(Math.abs(h) % 900000 + 100000).toString()}`,
    }
  })
}

export default function OrgManageEvent() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { events, updateEvent, deleteEvent, getEventsByOrganiser } = useEvents()
  const { user } = useAuth()
  const {
    getCheckInsForEvent, isCheckedIn, issueCertificate, getIssuedCertificate,
    getAwardCertificate, issueAward, getDesignsForEvent, addCertificateDesign,
  } = useCheckIns()
  // Check-in record whose award dialog is open.
  const [awardFor, setAwardFor] = useState(null)
  const { plan, can, limit } = usePlan()
  const { subscription, setIssuerName } = useSubscription()
  const { registrations } = useRegistrations()
  const [search, setSearch] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [newStatus, setNewStatus] = useState('')
  const [certPayload, setCertPayload] = useState(null)
  const [issueNote, setIssueNote] = useState('')
  // Which locked feature / limit the organiser just tried to use.
  const [locked, setLocked] = useState('')
  const [issuerDraft, setIssuerDraft] = useState(subscription?.issuerName || user?.name || '')
  const [issuerNote, setIssuerNote] = useState('')

  const event = events.find(e => e.id === id)

  if (!event) {
    return (
      <div className="om-page p-2xl animate-fade-up">
        <div className="om-card om-empty">
          <div className="om-empty-tile"><CalendarX2 size={28} /></div>
          <p className="om-empty-title">Event not found</p>
          <p className="om-empty-text">It may have been deleted, or the link is wrong. Head back to your events to pick another one.</p>
          <button type="button" className="om-btn-primary" onClick={() => navigate('/org/events')}>
            <ArrowLeft size={16} /> Back to My Events
          </button>
        </div>
      </div>
    )
  }

  // updateEvent/deleteEvent only touch the organiser's own events, so Edit and
  // Delete are offered only for those (same rule as getEventsByOrganiser).
  const isOwner = Boolean(event.createdByEmail) && event.createdByEmail === user?.email
  const config = statusConfig[event.status]
  const fillPct = Math.round((event.registered / event.capacity) * 100)
  // Real registrations made on this device first; seed events are padded with
  // demo rows up to their seeded count (their other registrants live on students' devices).
  const realAttendees = registrations
    .filter(r => r.eventId === event.id)
    .map(r => ({ id: r.id, name: r.registrantName, email: r.registrantEmail, ticket: r.ticketCode }))
  const attendees = [...realAttendees, ...generateAttendees(event.id, Math.max(0, event.registered - realAttendees.length))]
  const filtered = attendees.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.email.toLowerCase().includes(search.toLowerCase()) ||
    a.ticket.toLowerCase().includes(search.toLowerCase())
  )
  // Real check-ins recorded on this device by the scanner.
  const eventCheckIns = getCheckInsForEvent(event.id)
  const checkedInCount = eventCheckIns.length
  const scanPath = `/org/events/${event.id}/check-in`
  const methodBadge = {
    qr: { label: 'QR', variant: 'brand' },
    manual: { label: 'Manual', variant: 'default' },
    legacy: { label: 'Legacy QR', variant: 'secondary' },
  }
  const chip = (variant) => `om-chip om-chip-${variant || 'default'}`
  const initialsOf = (name) => (name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  // issueCertificate itself refuses anyone without a check-in on this device.
  // Business can set a custom issuer; everyone else (and already-issued
  // certificates, whose payload is immutable) keeps the organiser's name.
  const issuerName = can('customIssuer') && subscription?.issuerName ? subscription.issuerName : (user?.name ?? '')
  const issueArgs = { category: event.category, issuerName }
  const issueFor = (ci) => {
    const res = issueCertificate(event.id, ci.ticketCode, issueArgs)
    if (res.ok) setCertPayload(res.record.payload)
    else setIssueNote(`Couldn't issue a certificate to ${ci.name || ci.ticketCode}: the check-in record is incomplete.`)
  }
  const closeCertificate = () => setCertPayload(null)
  // Awards follow the same rule as certificates: checked-in attendees only.
  const issueAwardFor = (ci, fields) => {
    const res = issueAward(event.id, ci.ticketCode, { ...issueArgs, ...fields })
    if (res.ok) {
      setAwardFor(null)
      setIssueNote(`Awarded "${res.record.awardTitle}" to ${ci.name || ci.ticketCode}.`)
      setCertPayload(res.record.payload)
    }
    return res
  }
  const awardChip = (award) => award && (
    <span className={`${chip(awardTier(award.awardTitle))} om-chip-award`}>
      <Trophy size={12} aria-hidden="true" /> {award.awardTitle}
    </span>
  )
  const issueAll = () => {
    if (!can('bulkCertificates')) { setLocked('bulkCertificates'); return }
    let created = 0
    let existing = 0
    for (const ci of eventCheckIns) {
      if (!isCheckedIn(event.id, ci.ticketCode)) continue
      const res = issueCertificate(event.id, ci.ticketCode, issueArgs)
      if (res.ok) res.created ? created++ : existing++
    }
    setIssueNote(
      `Issued ${created} new certificate${created === 1 ? '' : 's'}. ${existing} already issued.`
    )
  }

  const exportCsv = (kind) => {
    if (!can('csvExport')) { setLocked('csvExport'); return }
    if (kind === 'registrations') {
      downloadCsv(`evently-${event.slug}-registrations.csv`, toCsv(
        [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'ticket', label: 'Ticket' }, { key: 'checkedIn', label: 'Checked in' }],
        attendees.map(a => ({ ...a, checkedIn: isCheckedIn(event.id, a.ticket) ? 'Yes' : 'No' })),
      ))
    } else {
      downloadCsv(`evently-${event.slug}-check-ins.csv`, toCsv(
        [
          { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'ticketCode', label: 'Ticket' },
          { key: 'checkedInAt', label: 'Checked in at' }, { key: 'method', label: 'Method' }, { key: 'cid', label: 'Certificate ID' },
        ],
        eventCheckIns.map(ci => ({ ...ci, cid: getIssuedCertificate(event.id, ci.ticketCode)?.cid ?? '' })),
      ))
    }
  }

  const csvPrompt = (
    <UpgradePrompt feature="csvExport">CSV export of registrations and check-ins is a Pro feature.</UpgradePrompt>
  )

  const saveIssuer = () => {
    const res = setIssuerName(issuerDraft)
    setIssuerNote(res.ok ? 'Saved. New certificates use this issuer name.' : '')
    if (!res.ok) setLocked('customIssuer')
  }

  const handleStatusChange = (status) => {
    // Re-opening a cancelled or past event takes an active-event slot.
    const mine = user ? getEventsByOrganiser(user.email) : []
    if (
      isActiveEvent({ ...event, status }, Date.now()) &&
      !isActiveEvent(event, Date.now()) &&
      countActiveEvents(mine, Date.now()) >= limit('activeEvents')
    ) {
      setLocked('activeEvents')
      return
    }
    setLocked('')
    updateEvent(event.id, { status })
    setNewStatus(status)
  }

  const handleDelete = () => {
    deleteEvent(event.id)
    navigate('/org/events')
  }

  const overviewContent = (
    <div className="om-panel">
      <div className="om-card om-overview">
        <div className="om-cover">
          <img src={getEventCover(event)} alt={event.title} />
        </div>
        <div className="om-overview-body">
          <div className="om-chips">
            <span className={chip(config.variant)}>{config.label}</span>
            <span className={chip('default')}>{event.category}</span>
          </div>
          <p className="om-overview-title">{event.title}</p>
          <ul className="om-meta">
            <li><Calendar size={15} /> {event.date} · {event.time}</li>
            <li><MapPin size={15} /> {event.location}</li>
            <li><Ticket size={15} /> {event.price}</li>
          </ul>
        </div>
      </div>

      <div className="om-stats">
        {[
          { label: 'Registered', value: event.registered, caption: 'Tickets booked', Icon: Users },
          { label: 'Capacity', value: event.capacity, caption: 'Total seats', Icon: Armchair },
          { label: 'Spots left', value: Math.max(0, event.capacity - event.registered), caption: 'Still available', Icon: Ticket },
          { label: 'Checked in', value: checkedInCount, caption: 'On this device', Icon: UserCheck },
        ].map(({ label, value, caption, Icon }) => (
          <div key={label} className="om-card om-stat">
            <div className="om-stat-tile"><Icon size={22} /></div>
            <div className="om-stat-body">
              <p className="om-stat-label">{label}</p>
              <p className="om-stat-value">{value}</p>
              <p className="om-stat-caption">{caption}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="om-card">
        <div className="om-progress-top">
          <span>Registration progress</span>
          <span className="om-progress-pct">{fillPct}%</span>
        </div>
        <div className="om-bar">
          <div
            className={`om-bar-fill${fillPct >= 90 ? ' is-high' : fillPct >= 70 ? ' is-mid' : ''}`}
            style={{ width: `${Math.min(100, fillPct)}%` }}
          />
        </div>
        <p className="om-progress-cap">
          {event.capacity - event.registered} spots remaining
        </p>
      </div>
    </div>
  )

  const attendeesContent = (
    <div className="om-panel">
      <div className="om-card">
        <div className="om-card-head">
          <div className="om-card-title">
            <Users size={18} className="om-icon" />
            Attendees
            <span className="om-count">{filtered.length}</span>
          </div>
          <div className="om-toolbar">
            <div className="om-search">
              <Search size={16} className="om-search-icon" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                name="attendeeSearch"
                aria-label="Search attendees"
                placeholder="Search by name, email, or ticket…"
              />
            </div>
            <button
              type="button"
              className="om-btn-outline om-btn-sm"
              disabled={attendees.length === 0}
              onClick={() => exportCsv('registrations')}
            >
              {can('csvExport') ? <Download size={14} /> : <Lock size={14} />}
              Export CSV
            </button>
          </div>
        </div>
        {locked === 'csvExport' && <div className="om-prompt">{csvPrompt}</div>}

        {filtered.length === 0 ? (
          <div className="om-empty">
            <div className="om-empty-tile">{search.trim().length > 0 ? <Search size={26} /> : <Inbox size={26} />}</div>
            <p className="om-empty-title">
              {search.trim().length > 0 ? 'No attendees match your search.' : 'No attendees yet.'}
            </p>
            <p className="om-empty-text">
              {search.trim().length > 0
                ? 'Try a different name, email, or ticket code.'
                : 'Share your event link. Registrations will show up here as students sign up.'}
            </p>
          </div>
        ) : (
          <div className="om-table-wrap">
            <table className="om-table">
              <thead>
                <tr><th>Attendee</th><th>Ticket</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filtered.map(att => (
                  <tr key={att.id}>
                    <td>
                      <div className="om-person">
                        <span className="om-avatar" aria-hidden="true">{initialsOf(att.name)}</span>
                        <div className="om-person-text">
                          <p className="om-person-name">{att.name}</p>
                          <p className="om-person-email">{att.email}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="om-mono">{att.ticket}</span></td>
                    <td>
                      <div className="om-status-stack">
                        {isCheckedIn(event.id, att.ticket)
                          ? <span className={chip('success')}>Checked in</span>
                          : <span className={chip('default')}>Registered</span>}
                        {awardChip(getAwardCertificate(event.id, att.ticket))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )

  const checkInsContent = (
    <div className="om-panel">
      <div className="om-card">
        <div className="om-card-head">
          <div className="om-card-title">
            <CheckCircle2 size={18} className="om-icon" />
            Check-ins
            <span className="om-count">{checkedInCount}</span>
          </div>
          <div className="om-toolbar">
            <button
              type="button"
              className="om-btn-outline om-btn-sm"
              disabled={checkedInCount === 0}
              onClick={issueAll}
            >
              {can('bulkCertificates') ? <Award size={14} /> : <Lock size={14} />}
              Issue to all checked-in
            </button>
            <button
              type="button"
              className="om-btn-outline om-btn-sm"
              disabled={checkedInCount === 0}
              onClick={() => exportCsv('check-ins')}
            >
              {can('csvExport') ? <Download size={14} /> : <Lock size={14} />}
              Export CSV
            </button>
            <button type="button" className="om-btn-primary om-btn-sm" onClick={() => navigate(scanPath)}>
              <ScanLine size={14} /> Scan tickets
            </button>
          </div>
        </div>
        <p className="om-card-sub">{checkedInCount} checked in on this device</p>
        {locked === 'bulkCertificates' && (
          <div className="om-prompt">
            <UpgradePrompt feature="bulkCertificates">
              Issuing to everyone at once is a Pro feature. You can still issue certificates one at a time.
            </UpgradePrompt>
          </div>
        )}
        {locked === 'csvExport' && <div className="om-prompt">{csvPrompt}</div>}
        {issueNote && <p className="om-note" role="status">{issueNote}</p>}

        {eventCheckIns.length === 0 ? (
          <div className="om-empty">
            <div className="om-empty-tile"><ScanLine size={26} /></div>
            <p className="om-empty-title">No check-ins yet</p>
            <p className="om-empty-text">Scan tickets at the entrance to check attendees in.</p>
          </div>
        ) : (
          <div className="om-table-wrap">
            <table className="om-table">
              <thead>
                <tr><th>Attendee</th><th>Ticket</th><th>Checked in</th><th>Method</th><th>Status</th><th className="om-th-end">Certificate</th></tr>
              </thead>
              <tbody>
                {eventCheckIns.map(ci => {
                  const method = methodBadge[ci.method] ?? methodBadge.qr
                  const issued = getIssuedCertificate(event.id, ci.ticketCode)
                  const award = getAwardCertificate(event.id, ci.ticketCode)
                  return (
                    <tr key={`${ci.eventId}::${ci.ticketCode}`}>
                      <td>
                        <div className="om-person">
                          <span className="om-avatar" aria-hidden="true">{initialsOf(ci.name)}</span>
                          <div className="om-person-text">
                            <p className="om-person-name">{ci.name}</p>
                            <p className="om-person-email">{ci.email}</p>
                          </div>
                        </div>
                      </td>
                      <td><span className="om-mono">{ci.ticketCode}</span></td>
                      <td className="om-td-muted">{formatCheckInTime(ci.checkedInAt)}</td>
                      <td><span className={chip(method.variant)}>{method.label}</span></td>
                      <td>
                        <div className="om-status-stack">
                          {issued
                            ? <span className={chip('brand')}>Certificate issued</span>
                            : isCheckedIn(event.id, ci.ticketCode)
                              ? <span className={chip('success')}>Checked in</span>
                              : <span className={chip('default')}>Registered</span>}
                          {awardChip(award)}
                        </div>
                      </td>
                      <td className="om-td-end">
                        {isCheckedIn(event.id, ci.ticketCode) && (
                        <div className="om-row-actions">
                        {issued ? (
                          <button
                            type="button"
                            className="om-btn-ghost om-btn-sm"
                            aria-label={`View certificate for ${ci.name}`}
                            onClick={() => setCertPayload(issued.payload)}
                          >
                            View certificate
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="om-btn-outline om-btn-sm"
                            aria-label={`Issue certificate to ${ci.name}`}
                            onClick={() => issueFor(ci)}
                          >
                            <Award size={14} /> Issue certificate
                          </button>
                        )}
                        {award && (
                          <button
                            type="button"
                            className="om-btn-ghost om-btn-sm"
                            aria-label={`View award certificate for ${ci.name}`}
                            onClick={() => setCertPayload(award.payload)}
                          >
                            View award
                          </button>
                        )}
                        <button
                          type="button"
                          className="om-btn-outline om-btn-sm"
                          aria-label={`${award ? 'Change award for' : 'Award certificate to'} ${ci.name}`}
                          onClick={() => setAwardFor(ci)}
                        >
                          <Trophy size={14} /> {award ? 'Change award' : 'Award certificate'}
                        </button>
                        </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="om-card">
        <div className="om-card-title">
          <Award size={18} className="om-icon" />
          Certificate issuer
        </div>
        <div className="om-issuer">
          <div className="om-issuer-field">
            <InputField
              label="Issuer on certificates"
              maxLength={40}
              value={can('customIssuer') ? issuerDraft : (user?.name ?? '')}
              disabled={!can('customIssuer')}
              onChange={v => { setIssuerDraft(v); setIssuerNote('') }}
            />
          </div>
          <button
            type="button"
            className="om-btn-outline om-btn-sm"
            disabled={!can('customIssuer') || !issuerDraft.trim()}
            onClick={saveIssuer}
          >
            {can('customIssuer') ? null : <Lock size={14} />}
            Save
          </button>
        </div>
        {issuerNote && <p className="om-note" role="status">{issuerNote}</p>}
        {!can('customIssuer') && (
          <div className="om-prompt">
            <UpgradePrompt feature="customIssuer">
              Business plans can set the issuer name or organisation shown on certificates.
            </UpgradePrompt>
          </div>
        )}
      </div>
    </div>
  )

  const statusOptions = [
    { value: 'open', label: 'Open — accepting registrations' },
    { value: 'almost-full', label: 'Almost Full — show urgency' },
    { value: 'full', label: 'Full — block registrations' },
    { value: 'cancelled', label: 'Cancelled' },
  ]

  const settingsContent = (
    <div className="om-panel">
      <div className="om-card">
        <div className="om-card-title">
          <Settings2 size={18} className="om-icon" />
          Event status
        </div>
        <div className="om-status-current">
          Current status: <span className={chip(config.variant)}>{config.label}</span>
        </div>
        {locked === 'activeEvents' && (
          <div className="om-prompt">
            <UpgradePrompt limit="activeEvents" value={limit('activeEvents') + 1}>
              {plan.name} plan: up to {formatLimit(limit('activeEvents'))} active events. Cancel or finish another event,
              or upgrade to re-open this one.
            </UpgradePrompt>
          </div>
        )}
        <div className="om-radios">
          {statusOptions.map(opt => (
            <label key={opt.value} className="om-radio">
              <input
                type="radio"
                name="status"
                value={opt.value}
                checked={(newStatus || event.status) === opt.value}
                onChange={() => handleStatusChange(opt.value)}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {isOwner ? (
        <div className="om-card om-danger">
          <div className="om-card-title om-danger-title">
            <AlertTriangle size={18} />
            Danger zone
          </div>
          <p className="om-card-sub">
            Permanently delete this event and all its registration data. This cannot be undone.
          </p>
          <div>
            <button type="button" className="om-btn-danger" onClick={() => setConfirmDelete(true)}>
              Delete this event
            </button>
          </div>
        </div>
      ) : (
        <div role="note" className="om-card">
          <p className="om-card-sub">
            Only the organiser who created this event can edit or delete it.
          </p>
        </div>
      )}
    </div>
  )

  return (
    <>
    <div className="om-page p-2xl animate-fade-up">
      <div>
        <button type="button" className="om-back" onClick={() => navigate('/org/events')}>
          <ArrowLeft size={16} />
          <span>My Events</span>
        </button>
      </div>

      <div className="om-header">
        <div className="om-header-text">
          <p className="om-eyebrow">Managing event</p>
          <h1 className="act-h1 text-text-primary">Manage <span className="act-accent">{event.title}</span></h1>
        </div>
        <div className="om-actions">
          {isOwner && (
            <button type="button" className="om-btn-outline" onClick={() => navigate(`/org/events/${event.id}/edit`)}>
              <Pencil size={16} /> Edit details
            </button>
          )}
          <button type="button" className="om-btn-primary" onClick={() => navigate(scanPath)}>
            <ScanLine size={16} /> Scan tickets
          </button>
        </div>
      </div>

      <Tabs
        className="manage-tabs om-tabs"
        tabs={[
          { id: 'overview', label: 'Overview', content: overviewContent },
          { id: 'attendees', label: `Attendees (${event.registered})`, content: attendeesContent },
          { id: 'checkins', label: `Check-ins (${checkedInCount})`, content: checkInsContent },
          { id: 'settings', label: 'Settings', content: settingsContent },
        ]}
        defaultTab="overview"
      />
    </div>

      <Modal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete event permanently"
        size="small"
        footer={
          <div className="flex gap-md justify-end">
            <Button variant="neutral" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleDelete}>Yes, delete it</Button>
          </div>
        }
      >
        <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
          Deleting <strong className="text-text-primary">{event.title}</strong> will permanently remove it
          and all {event.registered} registrations. This action cannot be undone.
        </p>
      </Modal>

      {certPayload && <CertificateModal payload={certPayload} onClose={closeCertificate} />}

      {awardFor && (
        <AwardCertificateModal
          attendee={awardFor}
          existing={getAwardCertificate(event.id, awardFor.ticketCode)}
          designs={getDesignsForEvent(event.id)}
          onAddDesign={(name, dataUrl) => addCertificateDesign(event.id, name, dataUrl)}
          onIssue={(fields) => issueAwardFor(awardFor, fields)}
          onClose={() => setAwardFor(null)}
        />
      )}
    </>
  )
}
