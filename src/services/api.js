// api.js — async facade. Replace the body of each method with a real fetch() call
// when the Express API is ready; nothing else in the project changes.

import { sleep, shouldFail, setFailureRate } from './delay.js'
import { generateId } from './ids.js'
import { validateEvent, validateRegistration, validateFeedback } from '../lib/validators.js'
import {
  KEYS,
  getAllItems, getItemById, insertItem, updateItem, removeItem,
  recomputeEventCounters, resetAndReseed,
} from './storage.js'

// ── envelope builders ────────────────────────────────────────────────────────
function ok(data) { return { data } }
function list(items, { page = 1, limit = 12 } = {}) {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const start = (page - 1) * limit
  return { data: items.slice(start, start + limit), meta: { page, limit, total, totalPages } }
}
function err(code, message, field) { return { error: { code, message, field } } }

// ── slug helpers ─────────────────────────────────────────────────────────────
function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
}
function uniqueSlug(title) {
  const base = slugify(title)
  const existing = getAllItems(KEYS.events).map((e) => e.slug)
  if (!existing.includes(base)) return base
  const suffix = Math.random().toString(36).slice(2, 6)
  return `${base}-${suffix}`
}

// ── generic call wrapper (delay + failure simulation) ────────────────────────
async function call(fn) {
  await sleep()
  if (shouldFail()) return err('SERVER_ERROR', 'Simulated failure. Try again.')
  return fn()
}

// ── legal status transitions ─────────────────────────────────────────────────
const TRANSITIONS = {
  draft:      ['published'],
  published:  ['ongoing', 'cancelled', 'draft'],  // draft only while registeredCount === 0
  ongoing:    ['completed'],
  completed:  [],
  cancelled:  [],
}

// ── EVENTS ───────────────────────────────────────────────────────────────────

// GET /api/events
async function eventsList(params = {}) {
  return call(() => {
    const { q, category, status, page = 1, limit = 12 } = params
    let items = getAllItems(KEYS.events)
      .filter((e) => e.status !== 'draft' && e.status !== 'cancelled')
    if (q) {
      const lq = q.toLowerCase()
      items = items.filter((e) =>
        e.title.toLowerCase().includes(lq) || e.summary.toLowerCase().includes(lq),
      )
    }
    if (category) items = items.filter((e) => e.category === category)
    if (status)   items = items.filter((e) => e.status === status)
    items.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
    return list(items, { page, limit })
  })
}

// GET /api/organizers/:id/events
async function eventsListByOrganizer(organizerId, params = {}) {
  return call(() => {
    const { q, status, page = 1, limit = 50 } = params
    let items = getAllItems(KEYS.events).filter((e) => e.organizerId === organizerId)
    if (q) {
      const lq = q.toLowerCase()
      items = items.filter((e) => e.title.toLowerCase().includes(lq))
    }
    if (status && status !== 'all') items = items.filter((e) => e.status === status)
    items.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
    return list(items, { page, limit })
  })
}

// GET /api/events/:idOrSlug
async function eventsGet(idOrSlug) {
  return call(() => {
    const all = getAllItems(KEYS.events)
    const event = all.find((e) => e.id === idOrSlug || e.slug === idOrSlug)
    if (!event) return err('NOT_FOUND', 'Event not found.')
    return ok(event)
  })
}

// POST /api/events
async function eventsCreate(body) {
  return call(() => {
    const { valid, errors } = validateEvent(body, { isNew: true })
    if (!valid) return err('VALIDATION_ERROR', 'Validation failed.', errors)
    const now = new Date().toISOString()
    const event = {
      id: generateId('evt'),
      slug: uniqueSlug(body.title),
      title: body.title.trim(),
      summary: body.summary.trim(),
      description: (body.description ?? '').trim(),
      coverImageUrl: body.coverImageUrl ?? null,
      category: body.category,
      status: 'draft',
      venue: {
        name: (body.venue?.name ?? '').trim(),
        address: (body.venue?.address ?? '').trim(),
        city: (body.venue?.city ?? '').trim(),
      },
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      registrationClosesAt: body.registrationClosesAt,
      capacity: Number(body.capacity),
      registeredCount: 0,
      checkedInCount: 0,
      organizerId: body.organizerId,
      createdAt: now,
      updatedAt: now,
    }
    insertItem(KEYS.events, event)
    return ok(event)
  })
}

// PATCH /api/events/:id
async function eventsUpdate(id, body) {
  return call(() => {
    const event = getItemById(KEYS.events, id)
    if (!event) return err('NOT_FOUND', 'Event not found.')
    const merged = { ...event, ...body }
    const { valid, errors } = validateEvent(merged, { isNew: false })
    if (!valid) return err('VALIDATION_ERROR', 'Validation failed.', errors)
    const updated = updateItem(KEYS.events, id, {
      title:                (body.title ?? event.title).trim(),
      summary:              (body.summary ?? event.summary).trim(),
      description:          body.description ?? event.description,
      coverImageUrl:        body.coverImageUrl ?? event.coverImageUrl,
      category:             body.category ?? event.category,
      venue:                body.venue ?? event.venue,
      startsAt:             body.startsAt ?? event.startsAt,
      endsAt:               body.endsAt ?? event.endsAt,
      registrationClosesAt: body.registrationClosesAt ?? event.registrationClosesAt,
      capacity:             body.capacity != null ? Number(body.capacity) : event.capacity,
    })
    return ok(updated)
  })
}

// DELETE /api/events/:id
async function eventsRemove(id) {
  return call(() => {
    const event = getItemById(KEYS.events, id)
    if (!event) return err('NOT_FOUND', 'Event not found.')
    const activeRegs = getAllItems(KEYS.registrations).filter(
      (r) => r.eventId === id && r.status !== 'cancelled',
    )
    if (activeRegs.length > 0) {
      return err(
        'VALIDATION_ERROR',
        `This event has ${activeRegs.length} active registration${activeRegs.length > 1 ? 's' : ''}. Cancel the event first, then delete it once registrations are resolved.`,
      )
    }
    removeItem(KEYS.events, id)
    return ok({ id })
  })
}

// PATCH /api/events/:id/status
async function eventsSetStatus(id, status) {
  return call(() => {
    const event = getItemById(KEYS.events, id)
    if (!event) return err('NOT_FOUND', 'Event not found.')

    const allowed = TRANSITIONS[event.status] ?? []
    if (!allowed.includes(status)) {
      return err('VALIDATION_ERROR', `Cannot transition from ${event.status} to ${status}.`)
    }
    if (status === 'draft' && event.registeredCount > 0) {
      return err('VALIDATION_ERROR', 'Cannot move back to draft while there are active registrations.')
    }
    const updated = updateItem(KEYS.events, id, { status })
    return ok(updated)
  })
}

// ── REGISTRATIONS ────────────────────────────────────────────────────────────

// GET /api/events/:id/registrations
async function registrationsListByEvent(eventId, params = {}) {
  return call(() => {
    const { page = 1, limit = 50 } = params
    const items = getAllItems(KEYS.registrations)
      .filter((r) => r.eventId === eventId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return list(items, { page, limit })
  })
}

// GET /api/users/:id/registrations
async function registrationsListByUser(userId, params = {}) {
  return call(() => {
    const { page = 1, limit = 50 } = params
    const items = getAllItems(KEYS.registrations)
      .filter((r) => r.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return list(items, { page, limit })
  })
}

// POST /api/events/:id/registrations
async function registrationsCreate(eventId, body) {
  return call(() => {
    const event = getItemById(KEYS.events, eventId)
    if (!event) return err('NOT_FOUND', 'Event not found.')

    // 1. closed check
    const now = new Date()
    const regClosed = event.status !== 'published' || new Date(event.registrationClosesAt) < now
    if (regClosed) return err('REGISTRATION_CLOSED', 'Registration for this event is closed.')

    // 2. validate body
    const { valid, errors: fieldErrors } = validateRegistration(body)
    if (!valid) return err('VALIDATION_ERROR', 'Please correct the errors below.', fieldErrors)

    // 3. duplicate check
    const existing = getAllItems(KEYS.registrations).find(
      (r) => r.eventId === eventId && r.userId === body.userId && r.status !== 'cancelled',
    )
    if (existing) return err('VALIDATION_ERROR', `You already have a registration for this event. View your ticket: ${existing.id}`, { existingId: existing.id })

    // 4. capacity → waitlist or confirmed
    const status = event.registeredCount >= event.capacity ? 'waitlisted' : 'confirmed'

    // generate ticket code: 4 letters from title + 2-digit year + hyphen + 6 hex from id
    const regId = generateId('reg')
    const letters = event.title.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4).padEnd(4, 'X')
    const yr = String(now.getFullYear()).slice(-2)
    const hex = regId.replace(/[^0-9a-f]/gi, '').toUpperCase().slice(0, 6).padEnd(6, '0')
    const ticketCode = `${letters}${yr}-${hex}`
    const qrPayload  = `evently://checkin?r=${regId}&e=${eventId}`

    const ts = now.toISOString()
    const reg = {
      id: regId,
      eventId,
      userId: body.userId,
      attendee: {
        fullName:          body.fullName.trim(),
        email:             body.email.trim(),
        phone:             body.phone.trim(),
        organization:      body.organization.trim(),
        yearOrDesignation: body.yearOrDesignation.trim(),
      },
      ticketCode,
      qrPayload,
      status,
      checkedInAt: null,
      createdAt:   ts,
      updatedAt:   ts,
    }
    insertItem(KEYS.registrations, reg)
    recomputeEventCounters(eventId)
    return ok(reg)
  })
}

// GET /api/registrations/:id
async function registrationsGet(id) {
  return call(() => {
    const reg = getItemById(KEYS.registrations, id)
    if (!reg) return err('NOT_FOUND', 'Registration not found.')
    return ok(reg)
  })
}

// DELETE /api/registrations/:id
async function registrationsCancel(id) {
  return call(() => {
    const reg = getItemById(KEYS.registrations, id)
    if (!reg) return err('NOT_FOUND', 'Registration not found.')
    if (reg.status === 'cancelled') return err('VALIDATION_ERROR', 'Registration is already cancelled.')
    const updated = updateItem(KEYS.registrations, id, { status: 'cancelled', checkedInAt: null })
    recomputeEventCounters(reg.eventId)
    return ok(updated)
  })
}

// ── CHECKINS ─────────────────────────────────────────────────────────────────

// POST /api/events/:id/checkins  (scan — accepts qrPayload or ticketCode)
async function checkinsScan({ eventId, code }) {
  return call(() => {
    const allRegs = getAllItems(KEYS.registrations)
    let reg = null

    // try qrPayload match first
    reg = allRegs.find((r) => r.qrPayload === code)
    // fall back to ticketCode (case-insensitive)
    if (!reg) reg = allRegs.find((r) => r.ticketCode.toLowerCase() === code.toLowerCase())
    // also try parsing evently://checkin?r=<regId>&e=<eventId>
    if (!reg && code.startsWith('evently://checkin')) {
      try {
        const url = new URL(code)
        const regId = url.searchParams.get('r')
        if (regId) reg = allRegs.find((r) => r.id === regId)
      } catch {}
    }

    if (!reg) return err('NOT_FOUND', `No ticket matches this code.`, { code })

    if (reg.eventId !== eventId) {
      const wrongEvent = getItemById(KEYS.events, reg.eventId)
      return err('NOT_FOUND', `This ticket is for "${wrongEvent?.title ?? 'another event'}".`, { code })
    }
    if (reg.status === 'cancelled') {
      return err('VALIDATION_ERROR', 'This registration was cancelled.', { code })
    }
    if (reg.checkedInAt) {
      return err('ALREADY_CHECKED_IN', `Already checked in at ${new Date(reg.checkedInAt).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}.`, { registration: reg })
    }

    const now = new Date().toISOString()
    const checkin = {
      id: generateId('chk'),
      eventId,
      registrationId: reg.id,
      method: 'qr',
      scannedByUserId: null,
      scannedAt: now,
      createdAt: now,
      updatedAt: now,
    }
    insertItem(KEYS.checkins, checkin)
    const updated = updateItem(KEYS.registrations, reg.id, { checkedInAt: now })
    recomputeEventCounters(eventId)
    return ok({ registration: updated, checkin })
  })
}

// POST /api/events/:id/checkins (manual — by registrationId)
async function checkinsManual({ eventId, registrationId }) {
  return call(() => {
    const reg = getItemById(KEYS.registrations, registrationId)
    if (!reg) return err('NOT_FOUND', 'Registration not found.')
    if (reg.eventId !== eventId) return err('VALIDATION_ERROR', 'Registration does not belong to this event.')
    if (reg.status === 'cancelled') return err('VALIDATION_ERROR', 'This registration was cancelled.')
    if (reg.checkedInAt) return err('ALREADY_CHECKED_IN', 'Already checked in.')

    const now = new Date().toISOString()
    const checkin = {
      id: generateId('chk'),
      eventId,
      registrationId: reg.id,
      method: 'manual',
      scannedByUserId: null,
      scannedAt: now,
      createdAt: now,
      updatedAt: now,
    }
    insertItem(KEYS.checkins, checkin)
    const updated = updateItem(KEYS.registrations, reg.id, { checkedInAt: now })
    recomputeEventCounters(eventId)
    return ok({ registration: updated, checkin })
  })
}

// DELETE /api/checkins/:id
async function checkinsUndo(checkinId) {
  return call(() => {
    const checkin = getItemById(KEYS.checkins, checkinId)
    if (!checkin) return err('NOT_FOUND', 'Check-in not found.')
    removeItem(KEYS.checkins, checkinId)
    updateItem(KEYS.registrations, checkin.registrationId, { checkedInAt: null })
    recomputeEventCounters(checkin.eventId)
    return ok({ id: checkinId })
  })
}

// GET /api/events/:id/checkins
async function checkinsListByEvent(eventId) {
  return call(() => {
    const items = getAllItems(KEYS.checkins)
      .filter((c) => c.eventId === eventId)
      .sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt))
    return ok(items)
  })
}

// GET /api/events/:id/analytics
async function analyticsEvent(eventId) {
  return call(() => {
    const event = getItemById(KEYS.events, eventId)
    if (!event) return err('NOT_FOUND', 'Event not found.')
    const regs = getAllItems(KEYS.registrations).filter((r) => r.eventId === eventId)
    const registeredCount = regs.filter((r) => r.status === 'confirmed').length
    const waitlistedCount = regs.filter((r) => r.status === 'waitlisted').length
    const cancelledCount  = regs.filter((r) => r.status === 'cancelled').length
    const checkedInCount  = regs.filter((r) => r.checkedInAt !== null && r.status !== 'cancelled').length
    const checkInRate     = registeredCount > 0 ? Math.round((checkedInCount / registeredCount) * 100) : 0

    const checkins = getAllItems(KEYS.checkins).filter((c) => c.eventId === eventId)
    const byHourMap = {}
    checkins.forEach((c) => {
      const h = new Date(c.scannedAt).getHours()
      byHourMap[h] = (byHourMap[h] || 0) + 1
    })
    const byHour = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: byHourMap[h] || 0 }))

    return ok({ registeredCount, checkedInCount, capacity: event.capacity, waitlistedCount, cancelledCount, checkInRate, byHour })
  })
}

// ── ANALYTICS ────────────────────────────────────────────────────────────────

// Hours rule — single source of truth. Hours = floor((endsAt - startsAt) / 3600000),
// counted only when registration.checkedInAt is not null; otherwise 0.
function eventHours(endsAt, startsAt, checkedInAt) {
  if (!checkedInAt || !endsAt) return 0
  return Math.floor((new Date(endsAt) - new Date(startsAt)) / 3600000)
}

// GET /api/users/:id/activity
async function analyticsStudentActivity(userId) {
  return call(() => {
    const regs = getAllItems(KEYS.registrations).filter((r) => r.userId === userId)
    const events = getAllItems(KEYS.events)
    const now = new Date()

    // Only include events whose endsAt is in the past
    const history = regs
      .filter((r) => {
        const ev = events.find((e) => e.id === r.eventId)
        return ev && ev.endsAt && new Date(ev.endsAt) < now
      })
      .map((r) => {
        const ev = events.find((e) => e.id === r.eventId)
        const attended = !!r.checkedInAt && r.status !== 'cancelled'
        const hours = eventHours(ev.endsAt, ev.startsAt, attended ? r.checkedInAt : null)
        return {
          registrationId: r.id,
          eventId: ev.id,
          title: ev.title,
          category: ev.category,
          venueName: ev.venue?.name ?? '',
          startsAt: ev.startsAt,
          endsAt: ev.endsAt,
          hours,
          attended,
        }
      })
      .sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt))

    const attendedEntries = history.filter((h) => h.attended)
    const eventsAttended = attendedEntries.length
    const hoursLogged = attendedEntries.reduce((s, h) => s + h.hours, 0)
    const categoriesCount = new Set(attendedEntries.map((h) => h.category)).size

    return ok({ eventsAttended, hoursLogged, categoriesCount, history })
  })
}

// GET /api/analytics/organizer
async function analyticsOrganizer(organizerId) {
  return call(() => {
    const events = getAllItems(KEYS.events).filter((e) => e.organizerId === organizerId)
    const eventIds = new Set(events.map((e) => e.id))
    const regs = getAllItems(KEYS.registrations).filter((r) => eventIds.has(r.eventId))

    const publishedCount  = events.filter((e) => e.status === 'published').length
    const totalRegistrations = regs.filter((r) => r.status !== 'cancelled').length
    const checkedInCount  = regs.filter((r) => r.checkedInAt !== null).length

    const upcoming = events
      .filter((e) => e.status === 'published' && new Date(e.startsAt) > new Date())
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
      .slice(0, 3)

    // registration trend — last 14 days
    const trend = []
    const now = new Date()
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now)
      d.setUTCDate(d.getUTCDate() - i)
      const dateStr = d.toISOString().slice(0, 10)
      const count = regs.filter((r) => {
        return r.status !== 'cancelled' && r.createdAt.slice(0, 10) === dateStr
      }).length
      trend.push({ date: dateStr, count })
    }

    // recent activity — last 10 registrations/checkins merged
    const activity = regs
      .map((r) => {
        const event = events.find((e) => e.id === r.eventId)
        return {
          type: 'registration',
          name: r.attendee.fullName,
          eventTitle: event?.title ?? 'Unknown event',
          at: r.createdAt,
        }
      })
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 10)

    return ok({
      totalEvents: events.length,
      publishedCount,
      totalRegistrations,
      checkedInCount,
      upcoming,
      registrationTrend: trend,
      recentActivity: activity,
    })
  })
}

// ── FEEDBACK ──────────────────────────────────────────────────────────────────

// NPS bucket rule — single source of truth.
// Promoters: 9–10, Passives: 7–8, Detractors: 0–6
function npsCategory(score) {
  if (score >= 9) return 'promoter'
  if (score >= 7) return 'passive'
  return 'detractor'
}

// POST /api/events/:id/feedback
async function feedbackCreate(eventId, body) {
  return call(() => {
    const event = getItemById(KEYS.events, eventId)
    if (!event) return err('NOT_FOUND', 'Event not found.')
    if (event.status !== 'completed')
      return err('VALIDATION_ERROR', 'Feedback is only open for completed events.')

    const { registrationId, userId } = body
    if (!registrationId) return err('UNAUTHORIZED', 'No registration found for this event.')

    const reg = getItemById(KEYS.registrations, registrationId)
    if (!reg || reg.eventId !== eventId) return err('UNAUTHORIZED', 'No registration found for this event.')

    // duplicate check
    const existing = getAllItems(KEYS.feedback).find((f) => f.registrationId === registrationId)
    if (existing) return err('VALIDATION_ERROR', 'You already shared feedback for this event.')

    const { valid, errors } = validateFeedback(body)
    if (!valid) return err('VALIDATION_ERROR', Object.values(errors)[0], Object.keys(errors)[0])

    const now = new Date().toISOString()
    const record = {
      id: `fbk_${generateId()}`,
      eventId,
      registrationId,
      rating:   body.rating,
      npsScore: body.npsScore,
      comment:  body.comment || null,
      tags:     body.tags || [],
      attended: !!reg.checkedInAt,
      createdAt: now,
      updatedAt: now,
    }
    insertItem(KEYS.feedback, record)
    return ok(record)
  })
}

// GET /api/registrations/:id/feedback
async function feedbackGetByRegistration(registrationId) {
  return call(() => {
    const fb = getAllItems(KEYS.feedback).find((f) => f.registrationId === registrationId)
    if (!fb) return err('NOT_FOUND', 'No feedback found.')
    return ok(fb)
  })
}

// GET /api/events/:id/feedback
async function feedbackListByEvent(eventId, params = {}) {
  return call(() => {
    const items = getAllItems(KEYS.feedback).filter((f) => f.eventId === eventId)
    return ok(items)
  })
}

// GET /api/events/:id/feedback/summary
async function feedbackSummary(eventId) {
  return call(() => {
    const feedbacks = getAllItems(KEYS.feedback).filter((f) => f.eventId === eventId)
    const regs = getAllItems(KEYS.registrations).filter(
      (r) => r.eventId === eventId && r.status !== 'cancelled'
    )
    const eligibleCount = regs.length
    const responseCount = feedbacks.length

    if (responseCount === 0) {
      return ok({
        responseCount: 0, eligibleCount, responseRate: 0,
        averageRating: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        npsScore: 0, npsBreakdown: { promoters: 0, passives: 0, detractors: 0 },
        topTags: [],
      })
    }

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    let ratingSum = 0
    const npsBreakdown = { promoters: 0, passives: 0, detractors: 0 }
    const tagMap = {}

    feedbacks.forEach((f) => {
      ratingDistribution[f.rating] = (ratingDistribution[f.rating] || 0) + 1
      ratingSum += f.rating
      const cat = npsCategory(f.npsScore)
      npsBreakdown[`${cat}s`]++
      ;(f.tags || []).forEach((t) => { tagMap[t] = (tagMap[t] || 0) + 1 })
    })

    const averageRating = Math.round((ratingSum / responseCount) * 10) / 10
    const responseRate = eligibleCount > 0 ? responseCount / eligibleCount : 0
    const promotersPct = (npsBreakdown.promoters / responseCount) * 100
    const detractorsPct = (npsBreakdown.detractors / responseCount) * 100
    const npsScore = Math.round(promotersPct - detractorsPct)

    const topTags = Object.entries(tagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)

    return ok({ responseCount, eligibleCount, responseRate, averageRating, ratingDistribution, npsScore, npsBreakdown, topTags })
  })
}

// ── public export ────────────────────────────────────────────────────────────
export const api = {
  events: {
    list:             eventsList,
    listByOrganizer:  eventsListByOrganizer,
    get:              eventsGet,
    create:           eventsCreate,
    update:           eventsUpdate,
    remove:           eventsRemove,
    setStatus:        eventsSetStatus,
  },
  registrations: {
    listByEvent: registrationsListByEvent,
    listByUser:  registrationsListByUser,
    get:         registrationsGet,
    cancel:      registrationsCancel,
    create:      registrationsCreate,
  },
  checkins: {
    scan:        checkinsScan,
    manual:      checkinsManual,
    undo:        checkinsUndo,
    listByEvent: checkinsListByEvent,
  },
  analytics: {
    organizer:       analyticsOrganizer,
    event:           analyticsEvent,
    studentActivity: analyticsStudentActivity,
  },
  feedback: {
    create:              feedbackCreate,
    getByRegistration:   feedbackGetByRegistration,
    listByEvent:         feedbackListByEvent,
    summary:             feedbackSummary,
  },
  // demo utilities — not for production
  __setFailureRate: setFailureRate,
  __resetDemoData:  resetAndReseed,
}
