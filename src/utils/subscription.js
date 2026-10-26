// Pure plan / subscription logic. No React, no storage, no window: the context
// (src/context/SubscriptionContext.jsx) and the Node self-check both use it.
import { PLANS, PLAN_ORDER, PLAN_PERIOD_DAYS, FEATURE_ROWS } from '../data/plans.js'

export const PERIOD_MS = PLAN_PERIOD_DAYS * 86_400_000
const DAY_MS = 86_400_000
const ISSUER_MAX = 40 // the certificate `by` field is clipped to 40 code points anyway

export const normaliseEmail = (e) => String(e ?? '').trim().toLowerCase()
const iso = (ms) => new Date(ms).toISOString()
const isDate = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v))
export const clipIssuer = (s) => [...String(s ?? '').trim()].slice(0, ISSUER_MAX).join('')

const isPayment = (p) =>
  !!p &&
  typeof p.razorpayPaymentId === 'string' && p.razorpayPaymentId !== '' &&
  Number.isFinite(p.amount) &&
  Object.hasOwn(PLANS, p.plan) &&
  typeof p.paidAt === 'string' &&
  (p.mode === 'test' || p.mode === 'demo')

// localStorage is untrusted input: keep only well-formed records, one per email.
export function sanitiseRecords(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (const r of raw) {
    const email = normaliseEmail(r?.email)
    if (!email || seen.has(email)) continue
    if (r.plan !== 'pro' && r.plan !== 'business') continue
    if (r.status !== 'active' && r.status !== 'expired') continue
    if (!isDate(r.startedAt) || !isDate(r.expiresAt)) continue
    seen.add(email)
    out.push({
      email,
      plan: r.plan,
      status: r.status,
      startedAt: r.startedAt,
      expiresAt: r.expiresAt,
      cancelAtPeriodEnd: r.cancelAtPeriodEnd === true,
      issuerName: typeof r.issuerName === 'string' ? clipIssuer(r.issuerName) : '',
      payments: Array.isArray(r.payments)
        ? r.payments.filter(isPayment).map(({ razorpayPaymentId, amount, plan, paidAt, mode }) => ({ razorpayPaymentId, amount, plan, paidAt, mode }))
        : [],
    })
  }
  return out
}

// Flip lapsed records to expired. Same reference back when nothing changed, so
// a focus event doesn't trigger a re-render or a storage write for nothing.
export function refreshExpiry(records, now) {
  let changed = false
  const next = records.map(r => {
    if (r.status === 'active' && Date.parse(r.expiresAt) <= now) {
      changed = true
      return { ...r, status: 'expired' }
    }
    return r
  })
  return changed ? next : records
}

// Checked against the clock, not only `status`, so a plan that lapsed since the
// last focus event is already Free at the moment of the action.
export const effectivePlanId = (record, now) =>
  record?.status === 'active' && Date.parse(record.expiresAt) > now ? record.plan : 'free'

export const can = (planId, feature) => !!PLANS[planId]?.features[feature]
export const limit = (planId, name) => PLANS[planId]?.limits[name] ?? 0

export function minPlanFor({ feature, limit: name, value }) {
  return PLAN_ORDER.find(id => (feature ? can(id, feature) : limit(id, name) >= value)) ?? 'business'
}

export const canUpgrade = (fromId, toId) => PLANS[toId].rank > PLANS[fromId].rank

// No proration: every purchase starts a fresh 30-day period at full price and
// replaces the current plan. A payment id seen before is a no-op.
export function applyPayment(records, { email, payment, now }) {
  if (records.some(r => r.payments.some(p => p.razorpayPaymentId === payment.razorpayPaymentId))) {
    return { records, duplicate: true }
  }
  const key = normaliseEmail(email)
  const old = records.find(r => r.email === key)
  const record = {
    email: key,
    plan: payment.plan,
    status: 'active',
    startedAt: iso(now),
    expiresAt: iso(now + PERIOD_MS),
    cancelAtPeriodEnd: false,
    issuerName: old?.issuerName ?? '',
    payments: [...(old?.payments ?? []), payment],
  }
  return { records: old ? records.map(r => (r === old ? record : r)) : [...records, record], duplicate: false }
}

export function setRecordField(records, email, patch) {
  const key = normaliseEmail(email)
  if (!records.some(r => r.email === key)) return records
  return records.map(r => (r.email === key ? { ...r, ...patch } : r))
}

// Active = not cancelled and the event day hasn't ended. Dates are display
// strings ("Fri, 20 Sep 2026"); an unparseable one counts as active (conservative).
export function isActiveEvent(event, now) {
  if (!event || event.status === 'cancelled') return false
  const t = Date.parse(event.date)
  return !Number.isFinite(t) || t + DAY_MS > now
}

export const countActiveEvents = (events, now) => events.filter(e => isActiveEvent(e, now)).length

export const formatLimit = (n) => (n === Infinity ? 'Unlimited' : n.toLocaleString('en-IN'))
export const formatInr = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`
export const formatPlanDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function describeUnlocks(fromId, toId) {
  const out = []
  for (const row of FEATURE_ROWS) {
    if (row.feature && !can(fromId, row.feature) && can(toId, row.feature)) out.push(row.label)
    if (row.limit && limit(toId, row.limit) > limit(fromId, row.limit)) {
      out.push(`${row.label}: ${formatLimit(limit(toId, row.limit))}`)
    }
  }
  return out
}
