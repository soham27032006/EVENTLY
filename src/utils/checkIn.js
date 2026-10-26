// Pure check-in resolution for the organiser scanner. No React or DOM here: all
// data (registrations on this device, existing check-ins, scoped event, clock)
// is passed in, so the same logic runs for camera scans, manual entry and tests.
import { decodeTicket } from './ticket.js'

export function buildCheckInRecord({ ticketCode, registrationId, eventId, eventTitle, eventDate, name, email, method, now }) {
  return {
    ticketCode,
    registrationId,
    eventId,
    eventTitle,
    eventDate,
    name,
    email,
    checkedInAt: now.toISOString(),
    method,
  }
}

export function formatCheckInTime(iso) {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

const error = (reason, title, message) => ({ status: 'error', reason, title, message })

const DECODE_ERRORS = {
  empty: ['empty', 'Nothing to check', 'No ticket data was read. Try scanning again.'],
  unrecognised: ['unrecognised', 'Not an Evently ticket', "This QR code isn't an Evently ticket."],
  malformed: ['malformed', 'Unreadable ticket', "This ticket's data couldn't be read. Ask the attendee to reopen their ticket in Evently."],
  'unsupported-version': ['unsupported-version', 'Unreadable ticket', 'This ticket was made by a newer version of Evently. Refresh this page and try again.'],
  tampered: ['tampered', 'Ticket failed verification', 'This QR looks edited or damaged. Ask the attendee to reopen their ticket in Evently and scan again.'],
}

const fromRegistration = (reg, method, now) =>
  buildCheckInRecord({
    ticketCode: reg.ticketCode,
    registrationId: reg.id,
    eventId: reg.eventId,
    eventTitle: reg.eventTitle,
    eventDate: reg.eventDate,
    name: reg.registrantName,
    email: reg.registrantEmail,
    method,
    now,
  })

const wrongEvent = (ticketTitle, scopedEvent) =>
  error('wrong-event', 'Different event', `This ticket is for "${ticketTitle || 'another event'}", not "${scopedEvent.title}".`)

// findEvent(eventId) is optional. When the event exists on this device its full
// title and date are used, because the QR's etitle is clipped to fit the code.
export function resolveScan(raw, { scopedEvent = null, registrations = [], findCheckIn = () => null, findEvent = () => undefined, now = new Date() } = {}) {
  const decoded = decodeTicket(raw)
  if (!decoded.ok) return error(...(DECODE_ERRORS[decoded.error] ?? DECODE_ERRORS.malformed))

  let record
  if (decoded.format === 'legacy') {
    const { ticketCode, eventId } = decoded.ticket
    const reg = registrations.find(r => r.ticketCode === ticketCode && r.eventId === eventId)
    if (!reg) {
      return error(
        'legacy-unknown',
        'Old ticket format',
        "This older QR doesn't carry the attendee's details and isn't registered on this device. Ask the attendee to reopen their ticket in Evently to get the new QR.",
      )
    }
    record = fromRegistration(reg, 'legacy', now)
  } else {
    const t = decoded.ticket
    record = buildCheckInRecord({
      ticketCode: t.ticketCode,
      registrationId: t.registrationId,
      eventId: t.eventId,
      eventTitle: t.eventTitle,
      eventDate: t.eventDate,
      name: t.name,
      email: t.email,
      method: 'qr',
      now,
    })
  }

  const event = findEvent(record.eventId)
  if (event) {
    record = {
      ...record,
      eventTitle: event.title || record.eventTitle,
      eventDate: event.date || record.eventDate,
    }
  }

  if (scopedEvent && record.eventId !== scopedEvent.id) return wrongEvent(record.eventTitle, scopedEvent)

  const existing = findCheckIn(record.eventId, record.ticketCode)
  if (existing) return { status: 'already', record: existing }

  return { status: 'checked-in', record }
}

export function resolveManualCode(input, { scopedEvent = null, registrations = [], checkIns = [], findCheckIn = () => null, now = new Date() } = {}) {
  const code = String(input ?? '').trim().toUpperCase()
  if (!code) return error('empty', 'Enter a ticket code', 'Type the code printed under the QR, e.g. EVT-AB12CD.')

  const existing = checkIns.find(c => c.ticketCode === code && (!scopedEvent || c.eventId === scopedEvent.id))
  if (existing) return { status: 'already', record: existing }

  const matches = registrations.filter(r => r.ticketCode === code)
  const reg = scopedEvent ? matches.find(r => r.eventId === scopedEvent.id) : matches[0]
  if (!reg) {
    if (scopedEvent && matches.length > 0) return wrongEvent(matches[0].eventTitle, scopedEvent)
    return error(
      'not-found',
      'Ticket not found on this device',
      "Manual entry only works for tickets registered on this device. Scan the attendee's QR code instead.",
    )
  }

  const already = findCheckIn(reg.eventId, reg.ticketCode)
  if (already) return { status: 'already', record: already }

  return { status: 'checked-in', record: fromRegistration(reg, 'manual', now) }
}
