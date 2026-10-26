import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Badge, Modal } from '@figma/astraui'
import { GraduationCap, Check, Lock, Crown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { usePlan, useSubscription } from '../context/SubscriptionContext'
import { TestModeBadge } from '../components/PlanGate'
import { PLANS, PLAN_ORDER, FEATURE_ROWS, PLAN_PERIOD_DAYS } from '../data/plans'
import { canUpgrade, describeUnlocks, formatInr, formatLimit, formatPlanDate } from '../utils/subscription'
import { getKeyMode, startCheckout, demoPayment } from '../services/payments'

// Public page (no login). Plans are activated in this browser only; see
// src/services/payments.js for why that is not real billing.

const KEY_NOTES = {
  none: 'No Razorpay test key is configured, so upgrades use Demo activate (no payment).',
  refused: 'Test mode only: the configured Razorpay key is not a test key (rzp_test_…), so checkout is disabled.',
  test: 'Payments run in Razorpay test mode. Use a test card or success@razorpay; no real money is charged.',
}

const RESULT_NOTES = {
  dismissed: "Checkout closed. Your plan hasn't changed.",
  'order-failed': "Couldn't start the payment. Your plan hasn't changed; try again.",
  'load-failed': "Couldn't load Razorpay Checkout. Check your connection, or allow checkout.razorpay.com in your ad blocker, then try again.",
  unverified: "Payment couldn't be confirmed, so your plan hasn't changed.",
  refused: KEY_NOTES.refused,
}

const failText = (error, modalOpen) =>
  `Payment failed: ${error?.description || 'the bank declined it'}. You weren't charged and your plan hasn't changed.` +
  (modalOpen ? ' You can retry in the Razorpay window.' : '')

function Cell({ row, plan }) {
  if (row.limit) return <span className="text-label-sm text-text-primary">{formatLimit(plan.limits[row.limit])}</span>
  return plan.features[row.feature]
    ? <Check size={16} role="img" aria-label="Included" style={{ color: 'var(--success)' }} />
    : <Lock size={14} role="img" aria-label="Not included" className="text-text-tertiary" />
}

export default function Pricing() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activatePlan } = useSubscription()
  const { plan: current } = usePlan()
  const mode = getKeyMode()
  const isOrganiser = user?.role === 'organiser'
  const isStudent = user?.role === 'student'
  const [busy, setBusy] = useState(null)
  const busyRef = useRef(false) // sync guard: a double click can't start two checkouts
  const [note, setNote] = useState('')
  const [success, setSuccess] = useState(null)

  const upgrade = async (planId) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(planId)
    setNote('')
    try {
      let payment
      if (mode === 'none') {
        payment = demoPayment(planId)
      } else {
        const res = await startCheckout({ planId, user, onFailedAttempt: (err) => setNote(failText(err, true)) })
        if (res.status === 'failed') { setNote(failText(res.error, false)); return }
        if (res.status !== 'paid') { if (RESULT_NOTES[res.status]) setNote(RESULT_NOTES[res.status]); return }
        payment = res.payment
      }
      const act = activatePlan(payment)
      if (act.ok && !act.duplicate) setSuccess({ ...act, payment })
    } finally {
      busyRef.current = false
      setBusy(null)
    }
  }

  const cardAction = (plan) => {
    if (plan.amount === 0) return null
    if (!user) {
      return (
        <Button variant="primary" onClick={() => navigate('/login/organiser', { state: { from: '/pricing' } })}>
          Upgrade to {plan.name}
        </Button>
      )
    }
    if (isStudent) return <Button variant="neutral" disabled>Upgrade to {plan.name}</Button>
    if (!canUpgrade(current.id, plan.id)) {
      return <Button variant="neutral" disabled>{current.id === plan.id ? 'Current plan' : `Included in ${current.name}`}</Button>
    }
    if (mode === 'refused') return <Button variant="neutral" disabled>Test mode only</Button>
    const label = busy === plan.id ? 'Opening checkout…' : mode === 'none' ? 'Demo activate (no payment)' : `Upgrade to ${plan.name}`
    return (
      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="primary" iconStart={<Crown size={16} />} disabled={busy !== null} onClick={() => upgrade(plan.id)}>
          {label}
        </Button>
        {mode === 'none' && <TestModeBadge mode="demo" />}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-brand-tertiary p-2xl flex flex-col items-center gap-xl animate-fade-up">
      <header className="w-full flex items-center justify-between" style={{ maxWidth: 1080 }}>
        <div className="flex items-center gap-sm">
          <GraduationCap size={24} className="text-brand-primary" />
          <span className="text-label text-text-primary font-bold">Evently</span>
        </div>
        <Link to="/" className="text-label-sm text-brand-primary hover:underline">Open Evently</Link>
      </header>

      <main className="w-full flex flex-col gap-xl" style={{ maxWidth: 1080 }}>
        <div className="flex flex-col gap-sm">
          <div className="flex items-center gap-md flex-wrap">
            <h1 className="text-title text-text-primary">Plans for organisers</h1>
            <TestModeBadge />
          </div>
          <p className="text-label-sm text-text-secondary">
            Run more events, issue certificates in bulk and export your lists. Paid plans last {PLAN_PERIOD_DAYS} days.
          </p>
        </div>

        <div
          className="rounded-corner-md px-lg py-md"
          role={mode === 'refused' ? 'alert' : undefined}
          style={{ background: 'var(--surface-bg)', border: `1px solid ${mode === 'refused' ? 'var(--danger)' : 'var(--border-primary)'}` }}
        >
          <p className="text-label-sm" style={{ color: mode === 'refused' ? 'var(--danger)' : 'var(--text-secondary)' }}>
            {KEY_NOTES[mode]}
          </p>
        </div>

        {isStudent && (
          <p className="text-label-sm text-text-primary font-semibold" role="note">
            Plans are for organisers. Student accounts are always free.
          </p>
        )}
        {note && <p className="text-label-sm text-text-primary" role="status">{note}</p>}

        <div className="grid gap-lg" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {PLAN_ORDER.map(id => {
            const plan = PLANS[id]
            const isCurrent = isOrganiser && current.id === id
            return (
              <section
                key={id}
                aria-label={`${plan.name} plan`}
                className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg"
                style={{ border: `1px solid ${isCurrent ? 'var(--brand-primary)' : 'var(--border-primary)'}` }}
              >
                <div className="flex items-center justify-between gap-sm">
                  <h2 className="text-label text-text-primary font-semibold">{plan.name}</h2>
                  {isCurrent && <Badge label="Current plan" variant="brand" />}
                </div>
                <p className="text-title text-text-primary">
                  {formatInr(plan.amount)}
                  {plan.amount > 0 && <span className="text-label-sm text-text-secondary"> / {PLAN_PERIOD_DAYS} days</span>}
                </p>
                <ul className="flex flex-col gap-sm flex-1">
                  {FEATURE_ROWS.filter(r => (r.limit ? true : plan.features[r.feature])).map(r => (
                    <li key={r.label} className="flex items-start gap-sm text-label-sm text-text-secondary">
                      <Check size={14} aria-hidden="true" className="flex-shrink-0 mt-xs" style={{ color: 'var(--success)' }} />
                      {r.limit ? `${r.label}: ${formatLimit(plan.limits[r.limit])}` : r.label}
                    </li>
                  ))}
                </ul>
                {cardAction(plan)}
              </section>
            )
          })}
        </div>

        <div className="bg-surface-bg rounded-corner-lg p-xl overflow-x-auto" style={{ border: '1px solid var(--border-primary)' }}>
          <h2 className="text-label text-text-primary font-semibold mb-lg">Compare plans</h2>
          <table className="w-full text-left" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th scope="col" className="text-video-title text-text-tertiary py-sm">Feature</th>
                {PLAN_ORDER.map(id => (
                  <th key={id} scope="col" className="text-label-sm text-text-primary py-sm text-center">{PLANS[id].name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_ROWS.map(row => (
                <tr key={row.label} style={{ borderTop: '1px solid var(--border-primary)' }}>
                  <th scope="row" className="py-md pr-md" style={{ fontWeight: 'normal' }}>
                    <span className="text-label-sm text-text-primary">{row.label}</span>
                    {row.note && <span className="block text-video-title text-text-tertiary">{row.note}</span>}
                  </th>
                  {PLAN_ORDER.map(id => (
                    <td key={id} className="py-md text-center">
                      <span className="inline-flex justify-center"><Cell row={row} plan={PLANS[id]} /></span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-video-title text-text-tertiary text-center" style={{ lineHeight: 1.6 }}>
          Plans are activated in this browser for testing only. Real billing needs the Evently server (Phase 3).
        </p>
      </main>

      <Modal
        isOpen={!!success}
        onClose={() => setSuccess(null)}
        title={success ? `Welcome to ${PLANS[success.to].name}` : ''}
        size="small"
        footer={
          <div className="flex gap-md justify-end">
            <Button variant="neutral" onClick={() => setSuccess(null)}>Close</Button>
            <Button variant="primary" onClick={() => navigate('/org/events')}>Go to my events</Button>
          </div>
        }
      >
        {success && (
          <div className="flex flex-col gap-lg">
            <div className="flex flex-col gap-sm">
              <p className="text-label-sm text-text-primary font-semibold">Unlocked</p>
              <ul className="flex flex-col gap-xs">
                {describeUnlocks(success.from, success.to).map(item => (
                  <li key={item} className="flex items-start gap-sm text-label-sm text-text-secondary">
                    <Check size={14} aria-hidden="true" className="flex-shrink-0 mt-xs" style={{ color: 'var(--success)' }} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-label-sm text-text-secondary">Active until {formatPlanDate(success.expiresAt)}</p>
            <div className="flex items-center gap-sm flex-wrap">
              <span className="text-video-title text-text-tertiary">Payment</span>
              <span className="text-video-title text-text-primary font-mono" style={{ overflowWrap: 'anywhere' }}>
                {success.payment.razorpayPaymentId}
              </span>
              <TestModeBadge mode={success.payment.mode} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
