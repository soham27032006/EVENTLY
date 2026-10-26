import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { useAuth } from './AuthContext'
import { PLANS } from '../data/plans'
import {
  sanitiseRecords, refreshExpiry, effectivePlanId, applyPayment, setRecordField, normaliseEmail, clipIssuer,
  can, limit, canUpgrade,
} from '../utils/subscription'

// Organiser plans, one record per organiser email in 'evently-subscriptions':
// { email, plan, status: active|expired, startedAt, expiresAt, cancelAtPeriodEnd,
//   issuerName, payments: [{ razorpayPaymentId, amount, plan, paidAt, mode: test|demo }] }.
//
// Client-side activation is not trustworthy: anyone can edit localStorage and
// give themselves Business. This phase only demonstrates the flow in Razorpay
// test mode. Real entitlement must come from the server (Phase 3), which creates
// the order with the key secret, verifies razorpay_signature and stores the
// subscription; GET /api/subscription then replaces this local state.
const KEY = 'evently-subscriptions'

const SubscriptionContext = createContext({
  subscription: null,
  getRecord: () => null,
  activatePlan: () => ({ ok: false, reason: 'not-organiser' }),
  setCancelAtPeriodEnd: () => ({ ok: false }),
  setIssuerName: () => ({ ok: false }),
})

export function SubscriptionProvider({ children }) {
  const { user } = useAuth()
  const [records, setRecords] = useState(() => {
    try {
      return refreshExpiry(sanitiseRecords(JSON.parse(localStorage.getItem(KEY))), Date.now())
    } catch {
      return []
    }
  })
  // Mirror of state so a double-fired handler can't activate twice.
  const recordsRef = useRef(records)
  recordsRef.current = records

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(records))
    } catch {
      console.warn('Could not persist subscriptions: storage full.')
    }
  }, [records])

  // Expiry is checked on load (above) and whenever the tab regains focus.
  // Expired records keep their plan and payments; the effective plan is Free.
  useEffect(() => {
    const refresh = () => setRecords(prev => refreshExpiry(prev, Date.now()))
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Scoped by role and email, like registrations and certificates.
  const ownerEmail = user?.role === 'organiser' ? normaliseEmail(user.email) : null
  const getRecord = (email) => records.find(r => r.email === normaliseEmail(email)) ?? null
  const subscription = ownerEmail ? getRecord(ownerEmail) : null

  // Apply the same pure update to the ref (for the next call in this handler)
  // and to state (on top of any queued update, e.g. a focus refresh).
  const commit = (update) => {
    recordsRef.current = update(recordsRef.current)
    setRecords(update)
  }

  const activatePlan = (payment) => {
    if (!ownerEmail) return { ok: false, reason: 'not-organiser' }
    const now = Date.now()
    const from = effectivePlanId(recordsRef.current.find(r => r.email === ownerEmail), now)
    // A demo activation is synchronous, so a double click lands before the page
    // re-renders. No money moved, so refuse anything that isn't an upgrade.
    // Real test payments are always recorded (Checkout itself is single-flight).
    if (payment.mode === 'demo' && !canUpgrade(from, payment.plan)) return { ok: false, reason: 'not-an-upgrade' }
    const args = { email: ownerEmail, payment, now }
    if (applyPayment(recordsRef.current, args).duplicate) return { ok: true, duplicate: true }
    commit(prev => applyPayment(prev, args).records)
    const expiresAt = recordsRef.current.find(r => r.email === ownerEmail).expiresAt
    return { ok: true, duplicate: false, from, to: payment.plan, expiresAt }
  }

  const setCancelAtPeriodEnd = (on) => {
    if (!ownerEmail) return { ok: false }
    commit(prev => setRecordField(prev, ownerEmail, { cancelAtPeriodEnd: !!on }))
    return { ok: true }
  }

  // Entitlement checked at the action too, not only by the disabled field.
  const setIssuerName = (name) => {
    if (!ownerEmail) return { ok: false }
    const rec = recordsRef.current.find(r => r.email === ownerEmail)
    if (!can(effectivePlanId(rec, Date.now()), 'customIssuer')) return { ok: false }
    commit(prev => setRecordField(prev, ownerEmail, { issuerName: clipIssuer(name) }))
    return { ok: true }
  }

  return (
    <SubscriptionContext.Provider value={{ subscription, getRecord, activatePlan, setCancelAtPeriodEnd, setIssuerName }}>
      {children}
    </SubscriptionContext.Provider>
  )
}

export function useSubscription() {
  return useContext(SubscriptionContext)
}

// The single gating hook. No email: the signed-in organiser (students and
// signed-out visitors get Free). With an email: that organiser's plan (used by
// the priority badge on event cards). Recomputed against the clock every render.
export function usePlan(email) {
  const { user } = useAuth()
  const { getRecord } = useSubscription()
  const target = email !== undefined ? email : user?.role === 'organiser' ? user.email : ''
  const record = target ? getRecord(target) : null
  const id = effectivePlanId(record, Date.now())
  return {
    plan: PLANS[id],
    expiresAt: id === 'free' ? null : record.expiresAt,
    isActive: id !== 'free',
    can: (feature) => can(id, feature),
    limit: (name) => limit(id, name),
  }
}
