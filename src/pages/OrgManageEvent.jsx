import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Badge, Tabs, Modal, Avatar } from '@figma/astraui'
import { ArrowLeft, Users, AlertTriangle, Search, ScanLine, CheckCircle2, Award, Lock, Download } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { useCheckIns } from '../context/CheckInsContext'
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
  const { getCheckInsForEvent, isCheckedIn, issueCertificate, getIssuedCertificate } = useCheckIns()
  const { plan, can, limit } = usePlan()
  const { subscription, setIssuerName } = useSubscription()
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
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-primary">Event not found.</p>
        <Button variant="neutral" onClick={() => navigate('/org/events')}>Back to dashboard</Button>
      </div>
    )
  }

  // updateEvent/deleteEvent only touch the organiser's own events, so Edit and
  // Delete are offered only for those (same rule as getEventsByOrganiser).
  const isOwner = Boolean(event.createdByEmail) && event.createdByEmail === user?.email
  const config = statusConfig[event.status]
  const fillPct = Math.round((event.registered / event.capacity) * 100)
  const attendees = generateAttendees(event.id, event.registered)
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
    <div className="flex flex-col gap-xl pt-lg">
      <div className="manage-overview flex gap-xl">
        <div className="rounded-corner-lg overflow-hidden flex-shrink-0 relative" style={{ width: 200, height: 130 }}>
          <img src={getEventCover(event)} alt={event.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
        <div className="flex-1 flex flex-col gap-md">
          <div className="flex items-center gap-sm flex-wrap">
            <Badge label={config.label} variant={config.variant} />
            <Badge label={event.category} variant="default" />
          </div>
          <p className="text-label text-text-primary font-semibold">{event.title}</p>
          <p className="text-label-sm text-text-secondary">{event.date} · {event.time}</p>
          <p className="text-label-sm text-text-secondary">{event.location}</p>
          <p className="text-label-sm text-text-secondary">{event.price}</p>
        </div>
      </div>

      <div className="manage-stat-grid grid gap-lg">
        {[
          { label: 'Registered', value: event.registered },
          { label: 'Capacity', value: event.capacity },
          { label: 'Spots left', value: Math.max(0, event.capacity - event.registered) },
          { label: 'Checked in', value: checkedInCount },
        ].map(({ label, value }) => (
          <div key={label} className="bg-surface-bg rounded-corner-md p-lg text-center" style={{ border: '1px solid var(--border-primary)' }}>
            <p className="text-title text-text-primary font-bold" style={{ fontSize: '1.8rem' }}>{value}</p>
            <p className="text-video-title text-text-secondary mt-xs">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-surface-bg rounded-corner-lg p-lg" style={{ border: '1px solid var(--border-primary)' }}>
        <div className="flex items-center justify-between mb-sm">
          <span className="text-label-sm text-text-secondary">Registration progress</span>
          <span className="text-label-sm text-text-primary font-semibold">{fillPct}%</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--border-primary)' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${fillPct}%`,
              background: fillPct >= 90 ? 'var(--danger)' : fillPct >= 70 ? 'var(--warning)' : 'var(--success)',
            }}
          />
        </div>
        <p className="text-video-title text-text-tertiary mt-sm">
          {event.capacity - event.registered} spots remaining
        </p>
      </div>
    </div>
  )

  const attendeesContent = (
    <div className="flex flex-col gap-lg pt-lg">
      <div className="flex flex-wrap gap-sm items-center justify-between">
        <div className="flex items-center gap-sm">
          <Users size={16} className="text-text-secondary" />
          <span className="text-label-sm text-text-secondary">{filtered.length} attendees</span>
        </div>
        <Button
          variant="neutral"
          size="small"
          iconStart={can('csvExport') ? <Download size={14} /> : <Lock size={14} />}
          disabled={attendees.length === 0}
          onClick={() => exportCsv('registrations')}
        >
          Export CSV
        </Button>
      </div>
      {locked === 'csvExport' && csvPrompt}

      <div className="relative">
        <Search size={14} className="text-text-tertiary absolute" style={{ left: 12, top: '50%', transform: 'translateY(-50%)' }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          name="attendeeSearch"
          aria-label="Search attendees"
          placeholder="Search by name, email, or ticket…"
          className="w-full rounded-corner-md pl-10 pr-md py-sm text-label-sm text-text-primary"
          style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-primary)', outline: 'none' }}
        />
      </div>

      <div className="flex flex-col gap-xs">
        {filtered.length === 0 ? (
          <p className="text-label-sm text-text-secondary text-center py-xl">
            {search.trim().length > 0 ? 'No attendees match your search.' : 'No attendees yet.'}
          </p>
        ) : (
          filtered.map(att => (
            <div
              key={att.id}
              className="flex flex-wrap items-center gap-lg px-lg py-md rounded-corner-md"
              style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-primary)' }}
            >
              <Avatar type="initial" initials={att.name.split(' ').map(n => n[0]).join('').slice(0, 2)} size="small" shape="circle" />
              <div className="flex-1 min-w-0">
                <p className="text-label-sm text-text-primary font-semibold">{att.name}</p>
                <p className="text-video-title text-text-tertiary">{att.email}</p>
              </div>
              <span className="text-video-title text-text-tertiary font-mono flex-shrink-0">{att.ticket}</span>
              {isCheckedIn(event.id, att.ticket)
                ? <Badge label="Checked in" variant="success" />
                : <Badge label="Not yet" variant="default" />}
            </div>
          ))
        )}
      </div>
    </div>
  )

  const checkInsContent = (
    <div className="flex flex-col gap-lg pt-lg">
      <div className="flex flex-wrap gap-sm items-center justify-between">
        <div className="flex items-center gap-sm">
          <CheckCircle2 size={16} className="text-text-secondary" />
          <span className="text-label-sm text-text-secondary">{checkedInCount} checked in on this device</span>
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          <Button
            variant="neutral"
            size="small"
            iconStart={can('bulkCertificates') ? <Award size={14} /> : <Lock size={14} />}
            disabled={checkedInCount === 0}
            onClick={issueAll}
          >
            Issue to all checked-in
          </Button>
          <Button
            variant="neutral"
            size="small"
            iconStart={can('csvExport') ? <Download size={14} /> : <Lock size={14} />}
            disabled={checkedInCount === 0}
            onClick={() => exportCsv('check-ins')}
          >
            Export CSV
          </Button>
          <Button variant="neutral" size="small" iconStart={<ScanLine size={14} />} onClick={() => navigate(scanPath)}>
            Scan tickets
          </Button>
        </div>
      </div>
      {locked === 'bulkCertificates' && (
        <UpgradePrompt feature="bulkCertificates">
          Issuing to everyone at once is a Pro feature. You can still issue certificates one at a time.
        </UpgradePrompt>
      )}
      {locked === 'csvExport' && csvPrompt}
      {issueNote && <p className="text-label-sm text-text-secondary" role="status">{issueNote}</p>}

      <div className="flex flex-col gap-sm">
        <div className="flex items-end gap-md">
          <div className="flex-1">
            <InputField
              label="Issuer on certificates"
              maxLength={40}
              value={can('customIssuer') ? issuerDraft : (user?.name ?? '')}
              disabled={!can('customIssuer')}
              onChange={v => { setIssuerDraft(v); setIssuerNote('') }}
            />
          </div>
          <Button
            variant="neutral"
            size="small"
            iconStart={can('customIssuer') ? undefined : <Lock size={14} />}
            disabled={!can('customIssuer') || !issuerDraft.trim()}
            onClick={saveIssuer}
          >
            Save
          </Button>
        </div>
        {issuerNote && <p className="text-video-title text-text-secondary" role="status">{issuerNote}</p>}
        {!can('customIssuer') && (
          <UpgradePrompt feature="customIssuer">
            Business plans can set the issuer name or organisation shown on certificates.
          </UpgradePrompt>
        )}
      </div>

      <div className="flex flex-col gap-xs">
        {eventCheckIns.length === 0 ? (
          <p className="text-label-sm text-text-secondary text-center py-xl">
            No check-ins yet. Scan tickets at the entrance to check attendees in.
          </p>
        ) : (
          eventCheckIns.map(ci => {
            const method = methodBadge[ci.method] ?? methodBadge.qr
            const issued = getIssuedCertificate(event.id, ci.ticketCode)
            return (
              <div
                key={`${ci.eventId}::${ci.ticketCode}`}
                className="flex flex-wrap items-center gap-lg px-lg py-md rounded-corner-md"
                style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-primary)' }}
              >
                <Avatar type="initial" initials={(ci.name || '?').split(' ').map(n => n[0]).join('').slice(0, 2)} size="small" shape="circle" />
                <div className="flex-1 min-w-0">
                  <p className="text-label-sm text-text-primary font-semibold">{ci.name}</p>
                  <p className="text-video-title text-text-tertiary">{ci.email}</p>
                </div>
                <span className="text-video-title text-text-tertiary font-mono flex-shrink-0">{ci.ticketCode}</span>
                <span className="text-video-title text-text-tertiary flex-shrink-0">{formatCheckInTime(ci.checkedInAt)}</span>
                <Badge label={method.label} variant={method.variant} />
                {isCheckedIn(event.id, ci.ticketCode) && (issued ? (
                  <Button
                    variant="subtle"
                    size="small"
                    aria-label={`View certificate for ${ci.name}`}
                    onClick={() => setCertPayload(issued.payload)}
                  >
                    View certificate
                  </Button>
                ) : (
                  <Button
                    variant="neutral"
                    size="small"
                    iconStart={<Award size={14} />}
                    aria-label={`Issue certificate to ${ci.name}`}
                    onClick={() => issueFor(ci)}
                  >
                    Issue certificate
                  </Button>
                ))}
              </div>
            )
          })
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
    <div className="flex flex-col gap-xl pt-lg">
      <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-md" style={{ border: '1px solid var(--border-primary)' }}>
        <h3 className="text-label text-text-primary font-semibold">Event status</h3>
        <div className="flex items-center gap-sm text-label-sm text-text-secondary">
          Current status: <Badge label={config.label} variant={config.variant} />
        </div>
        {locked === 'activeEvents' && (
          <UpgradePrompt limit="activeEvents" value={limit('activeEvents') + 1}>
            {plan.name} plan: up to {formatLimit(limit('activeEvents'))} active events. Cancel or finish another event,
            or upgrade to re-open this one.
          </UpgradePrompt>
        )}
        <div className="flex flex-col gap-sm">
          {statusOptions.map(opt => (
            <label key={opt.value} className="flex items-center gap-md cursor-pointer">
              <input
                type="radio"
                name="status"
                value={opt.value}
                checked={(newStatus || event.status) === opt.value}
                onChange={() => handleStatusChange(opt.value)}
                style={{ accentColor: 'var(--brand-primary)' }}
              />
              <span className="text-label-sm text-text-primary">{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {isOwner ? (
        <div
          className="rounded-corner-lg p-xl flex flex-col gap-md"
          style={{ border: '1px solid var(--danger)', background: 'rgba(220,38,38,0.04)' }}
        >
          <div className="flex items-center gap-sm">
            <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
            <h3 className="text-label font-semibold" style={{ color: 'var(--danger)' }}>Danger zone</h3>
          </div>
          <p className="text-label-sm text-text-secondary">
            Permanently delete this event and all its registration data. This cannot be undone.
          </p>
          <div>
            <Button variant="primary" onClick={() => setConfirmDelete(true)}>
              Delete this event
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="note"
          className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-md"
          style={{ border: '1px solid var(--border-primary)' }}
        >
          <p className="text-label-sm text-text-secondary">
            Only the organiser who created this event can edit or delete it.
          </p>
        </div>
      )}
    </div>
  )

  return (
    <div className="p-2xl max-w-4xl mx-auto flex flex-col gap-xl animate-fade-up">
      <div className="flex items-center gap-lg">
        <button
          className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors"
          onClick={() => navigate('/org/events')}
        >
          <ArrowLeft size={16} />
          <span className="text-label-sm">Dashboard</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-lg items-start justify-between">
        <div>
          <p className="text-label-sm text-text-secondary mb-xs">Managing event</p>
          <h1 className="text-title text-text-primary">{event.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-md">
          <Button variant="neutral" iconStart={<ScanLine size={16} />} onClick={() => navigate(scanPath)}>
            Scan tickets
          </Button>
          {isOwner && (
            <Button variant="neutral" onClick={() => navigate(`/org/events/${event.id}/edit`)}>
              Edit details
            </Button>
          )}
        </div>
      </div>

      <Tabs
        className="manage-tabs"
        tabs={[
          { id: 'overview', label: 'Overview', content: overviewContent },
          { id: 'attendees', label: `Attendees (${event.registered})`, content: attendeesContent },
          { id: 'checkins', label: `Check-ins (${checkedInCount})`, content: checkInsContent },
          { id: 'settings', label: 'Settings', content: settingsContent },
        ]}
        defaultTab="overview"
      />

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
    </div>
  )
}
