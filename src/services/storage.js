// storage.js — the ONLY file in this project that reads or writes localStorage.
// All other files go through api.js.

import { users } from '../mock/users.js'
import seedEvents from '../mock/events.js'
import seedRegistrations from '../mock/registrations.js'
import seedCheckins from '../mock/checkins.js'
import seedFeedback from '../mock/feedback.js'

const SEED_VERSION = 2
const SEED_ANCHOR = '2026-09-01'

export const KEYS = {
  session:       'evently:v1:session',
  events:        'evently:v1:events',
  registrations: 'evently:v1:registrations',
  checkins:      'evently:v1:checkins',
  feedback:      'evently:v1:feedback',
  users:         'evently:v1:users',
  seedVersion:   'evently:v1:seedVersion',
}

// ── raw localStorage primitives (exported so session.js can delegate) ────────
export function storageGet(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
export function storageSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}
export function storageRemove(key) {
  localStorage.removeItem(key)
}
export function storageClear() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('evently:v1:'))
    .forEach((k) => localStorage.removeItem(k))
}

// ── collection helpers ───────────────────────────────────────────────────────
export function getAllItems(key) {
  return storageGet(key) ?? []
}
export function getItemById(key, id) {
  return getAllItems(key).find((x) => x.id === id) ?? null
}
export function insertItem(key, item) {
  const list = getAllItems(key)
  list.push(item)
  storageSet(key, list)
  return item
}
export function updateItem(key, id, patches) {
  const list = getAllItems(key)
  const idx = list.findIndex((x) => x.id === id)
  if (idx === -1) return null
  list[idx] = { ...list[idx], ...patches, updatedAt: new Date().toISOString() }
  storageSet(key, list)
  return list[idx]
}
export function removeItem(key, id) {
  const list = getAllItems(key)
  const next = list.filter((x) => x.id !== id)
  storageSet(key, next)
  return next.length < list.length
}

// ── counter recomputation ────────────────────────────────────────────────────
export function recomputeEventCounters(eventId) {
  const regs = getAllItems(KEYS.registrations)
  const registeredCount = regs.filter(
    (r) => r.eventId === eventId && r.status !== 'cancelled',
  ).length
  const checkedInCount = regs.filter(
    (r) => r.eventId === eventId && r.checkedInAt !== null,
  ).length
  updateItem(KEYS.events, eventId, { registeredCount, checkedInCount })
}

// ── date shifting ────────────────────────────────────────────────────────────
function computeDayShift() {
  const [y, m, d] = SEED_ANCHOR.split('-').map(Number)
  const anchorMs = Date.UTC(y, m - 1, d)
  const now = new Date()
  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((todayMs - anchorMs) / 86_400_000)
}
function shiftDate(iso, days) {
  if (!iso) return iso
  const dt = new Date(iso)
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString()
}
function shiftEvent(e, days) {
  return {
    ...e,
    startsAt:               shiftDate(e.startsAt, days),
    endsAt:                 shiftDate(e.endsAt, days),
    registrationClosesAt:   shiftDate(e.registrationClosesAt, days),
    createdAt:              shiftDate(e.createdAt, days),
    updatedAt:              shiftDate(e.updatedAt, days),
  }
}
function shiftRegistration(r, days) {
  return {
    ...r,
    checkedInAt: r.checkedInAt ? shiftDate(r.checkedInAt, days) : null,
    createdAt:   shiftDate(r.createdAt, days),
    updatedAt:   shiftDate(r.updatedAt, days),
  }
}
function shiftCheckin(c, days) {
  return {
    ...c,
    scannedAt: shiftDate(c.scannedAt, days),
    createdAt: shiftDate(c.createdAt, days),
    updatedAt: shiftDate(c.updatedAt, days),
  }
}

function shiftFeedback(f, days) {
  return {
    ...f,
    createdAt: shiftDate(f.createdAt, days),
    updatedAt: shiftDate(f.updatedAt, days),
  }
}

// ── seeding ──────────────────────────────────────────────────────────────────
function seed() {
  const shift = computeDayShift()
  const events = seedEvents.map((e) => shiftEvent(e, shift))
  const regs   = seedRegistrations.map((r) => shiftRegistration(r, shift))
  const chks   = seedCheckins.map((c) => shiftCheckin(c, shift))

  storageSet(KEYS.events,        events)
  storageSet(KEYS.registrations, regs)
  storageSet(KEYS.checkins,      chks)
  storageSet(KEYS.feedback,      seedFeedback.map((f) => shiftFeedback(f, shift)))
  storageSet(KEYS.users,         users)
  storageSet(KEYS.seedVersion,   SEED_VERSION)

  // recompute counters from seed to match registeredCount / checkedInCount
  const ids = [...new Set(regs.map((r) => r.eventId))]
  ids.forEach(recomputeEventCounters)
}

export function resetAndReseed() {
  storageClear()
  seed()
}

// ── cross-tab subscription (the ONLY place addEventListener('storage') is used) ──
export function subscribe(callback) {
  function handler(e) {
    if (e.key && e.key.startsWith('evently:v1:')) callback(e)
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}

function init() {
  if (storageGet(KEYS.seedVersion) !== SEED_VERSION) seed()
}

init()
