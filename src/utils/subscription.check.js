// Runnable self-check for subscription.js: `node src/utils/subscription.check.js`.
// Not imported by the app, so Vite never bundles it.
import assert from 'node:assert/strict'
import {
  PERIOD_MS, sanitiseRecords, refreshExpiry, effectivePlanId, can, limit, minPlanFor, canUpgrade,
  applyPayment, isActiveEvent, countActiveEvents, describeUnlocks, formatInr, formatLimit,
} from './subscription.js'
import { csvCell, toCsv } from './csv.js'
import { PLANS } from '../data/plans.js'
import { keyMode } from '../services/payments.js'

const now = Date.parse('2026-10-26T10:00:00.000Z')
const iso = (ms) => new Date(ms).toISOString()
const pay = (id, plan = 'pro', mode = 'demo') => ({ razorpayPaymentId: id, amount: PLANS[plan].amount, plan, paidAt: iso(now), mode })
const rec = (over) => ({
  email: 'soham.sahu@college.edu.in', plan: 'pro', status: 'active', startedAt: iso(now - 86_400_000),
  expiresAt: iso(now + 86_400_000), cancelAtPeriodEnd: false, issuerName: '', payments: [pay('demo_a')], ...over,
})

// (a) effective plan
assert.equal(effectivePlanId(null, now), 'free')
assert.equal(effectivePlanId(rec(), now), 'pro')
assert.equal(effectivePlanId(rec({ expiresAt: iso(now - 1) }), now), 'free')
assert.equal(effectivePlanId(rec({ status: 'expired' }), now), 'free')

// (b) expiry refresh
const live = rec({ email: 'a@x.edu.in' })
const lapsed = rec({ email: 'b@x.edu.in', plan: 'business', expiresAt: iso(now - 1000) })
const refreshed = refreshExpiry([live, lapsed], now)
assert.equal(refreshed[0], live)
assert.deepEqual(refreshed[1], { ...lapsed, status: 'expired' })
assert.equal(refreshed[1].plan, 'business')
assert.deepEqual(refreshed[1].payments, lapsed.payments)
const untouched = [live]
assert.equal(refreshExpiry(untouched, now), untouched)

// (c) payments: Free -> Pro, duplicate, Pro -> Business mid-period
const email = 'Soham.Sahu@College.edu.in'
const p1 = applyPayment([], { email, payment: pay('pay_ONE'), now })
assert.equal(p1.duplicate, false)
assert.equal(p1.records.length, 1)
assert.equal(p1.records[0].email, 'soham.sahu@college.edu.in')
assert.equal(p1.records[0].startedAt, iso(now))
assert.equal(p1.records[0].expiresAt, iso(now + PERIOD_MS))
assert.equal(PERIOD_MS, 30 * 86_400_000)
assert.equal(p1.records[0].payments.length, 1)
const dup = applyPayment(p1.records, { email, payment: pay('pay_ONE'), now: now + 5 })
assert.equal(dup.duplicate, true)
assert.equal(dup.records, p1.records)
const withIssuer = p1.records.map(r => ({ ...r, cancelAtPeriodEnd: true, issuerName: 'CS Club' }))
const now2 = now + 10 * 86_400_000
const p2 = applyPayment(withIssuer, { email, payment: pay('pay_TWO', 'business', 'test'), now: now2 })
assert.equal(p2.records.length, 1)
assert.equal(p2.records[0].plan, 'business')
assert.equal(p2.records[0].expiresAt, iso(now2 + PERIOD_MS))
assert.equal(p2.records[0].payments.length, 2)
assert.equal(p2.records[0].cancelAtPeriodEnd, false)
assert.equal(p2.records[0].issuerName, 'CS Club')

// (d) the plan matrix
assert.equal(limit('free', 'activeEvents'), 2)
assert.equal(limit('free', 'registrationsPerEvent'), 100)
assert.equal(limit('pro', 'registrationsPerEvent'), 1000)
assert.equal(limit('business', 'registrationsPerEvent'), Infinity)
assert.equal(limit('pro', 'activeEvents'), Infinity)
assert.equal(can('free', 'bulkCertificates'), false)
assert.equal(can('free', 'csvExport'), false)
assert.ok(can('pro', 'bulkCertificates') && can('pro', 'csvExport'))
assert.equal(can('pro', 'customIssuer'), false)
assert.equal(can('pro', 'priorityBadge'), false)
assert.ok(can('business', 'priorityBadge') && can('business', 'customIssuer'))
for (const id of ['free', 'pro', 'business']) assert.ok(can(id, 'qrCheckIn') && can(id, 'singleCertificates'))
assert.equal(PLANS.free.amount, 0)
assert.equal(PLANS.pro.amount, 49900)
assert.equal(PLANS.business.amount, 199900)

// (e) minimum plan and upgrade direction
assert.equal(minPlanFor({ feature: 'bulkCertificates' }), 'pro')
assert.equal(minPlanFor({ feature: 'customIssuer' }), 'business')
assert.equal(minPlanFor({ limit: 'activeEvents', value: 3 }), 'pro')
assert.equal(minPlanFor({ limit: 'registrationsPerEvent', value: 5000 }), 'business')
assert.ok(canUpgrade('free', 'pro') && canUpgrade('pro', 'business'))
assert.ok(!canUpgrade('business', 'pro') && !canUpgrade('pro', 'pro'))

// (f) active events
const today = Date.parse('2026-10-26')
assert.equal(isActiveEvent(null, today), false)
assert.equal(isActiveEvent({ status: 'cancelled', date: 'Sat, 21 Nov 2026' }, today), false)
assert.equal(isActiveEvent({ status: 'open', date: 'Sat, 21 Sep 2026' }, today), false)
assert.equal(isActiveEvent({ status: 'open', date: 'Mon, 26 Oct 2026' }, Date.parse('Mon, 26 Oct 2026') + 3600_000), true)
assert.equal(isActiveEvent({ status: 'full', date: 'Sat, 21 Nov 2026' }, today), true)
assert.equal(isActiveEvent({ status: 'open', date: 'TBC' }, today), true)
assert.equal(countActiveEvents([
  { status: 'open', date: 'Sat, 21 Nov 2026' },
  { status: 'cancelled', date: 'Sat, 21 Nov 2026' },
  { status: 'open', date: 'Sat, 21 Sep 2026' },
  { status: 'almost-full', date: 'Tue, 1 Dec 2026' },
], today), 2)

// (g) sanitising untrusted storage
assert.deepEqual(sanitiseRecords(null), [])
assert.deepEqual(sanitiseRecords({ email: 'x' }), [])
assert.deepEqual(sanitiseRecords([rec({ plan: 'enterprise' })]), [])
const clean = sanitiseRecords([
  rec({ email: ' A@X.EDU.IN ', payments: 'nope' }),
  rec({ email: 'a@x.edu.in', plan: 'business' }),
  rec({ email: 'b@x.edu.in', payments: [pay('pay_OK'), { ...pay('pay_BAD'), mode: 'live' }] }),
])
assert.equal(clean.length, 2)
assert.equal(clean[0].email, 'a@x.edu.in')
assert.equal(clean[0].plan, 'pro')
assert.deepEqual(clean[0].payments, [])
assert.deepEqual(clean[1].payments.map(p => p.razorpayPaymentId), ['pay_OK'])

// (h) what an upgrade unlocks
const toPro = describeUnlocks('free', 'pro')
assert.ok(toPro.includes('"Issue to all checked-in" certificates'))
assert.ok(toPro.includes('CSV export of registrations and check-ins'))
assert.ok(toPro.includes('Active events: Unlimited'))
assert.ok(toPro.includes('Registrations per event: 1,000'))
const toBiz = describeUnlocks('pro', 'business')
assert.ok(toBiz.includes('Custom issuer name on certificates'))
assert.ok(toBiz.includes('Priority badge on your events'))
assert.ok(!toBiz.includes('"Issue to all checked-in" certificates'))

// (i) formatting
assert.equal(formatInr(199900), '₹1,999')
assert.equal(formatInr(49900), '₹499')
assert.equal(formatLimit(Infinity), 'Unlimited')

// (j) CSV escaping and formula injection
assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)")
assert.equal(csvCell('-1+2'), "'-1+2")
assert.equal(csvCell('a,"b"'), '"a,""b"""')
assert.equal(csvCell(null), '')
assert.equal(toCsv([{ key: 'n', label: 'Name' }], [{ n: 'Sara' }]), 'Name\r\nSara')

// (k) key modes: only rzp_test_ keys may open Checkout
assert.equal(keyMode(''), 'none')
assert.equal(keyMode('   '), 'none')
assert.equal(keyMode(undefined), 'none')
assert.equal(keyMode('rzp_test_abc'), 'test')
assert.equal(keyMode(' rzp_test_abc '), 'test')
assert.equal(keyMode('rzp_live_x'), 'refused')
assert.equal(keyMode('RZP_TEST_x'), 'refused')
assert.equal(keyMode('abc'), 'refused')

console.log('subscription.js self-check passed')
