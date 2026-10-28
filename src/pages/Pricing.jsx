import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Modal } from '@figma/astraui'
import { GraduationCap, Check, Lock, Crown, Info, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react'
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
  refused: 'Test mode only: the configured Razorpay key is not a test key (rzp_test_â€¦), so checkout is disabled.',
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
  if (row.limit) return <span className="pr-cell-value">{formatLimit(plan.limits[row.limit])}</span>
  return plan.features[row.feature]
    ? <span className="pr-tick"><Check size={14} role="img" aria-label="Included" /></span>
    : <span className="pr-lock"><Lock size={13} role="img" aria-label="Not included" /></span>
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
        <button type="button" className="pr-cta" onClick={() => navigate('/login/organiser', { state: { from: '/pricing' } })}>
          Upgrade to {plan.name} <ArrowRight size={16} aria-hidden="true" />
        </button>
      )
    }
    if (isStudent) return <button type="button" className="pr-cta is-off" disabled>Upgrade to {plan.name}</button>
    if (!canUpgrade(current.id, plan.id)) {
      const isSelf = current.id === plan.id
      return (
        <button type="button" className={`pr-cta is-off${isSelf ? ' is-current' : ''}`} disabled>
          {isSelf ? <Check size={16} aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
          {isSelf ? 'Current plan' : `Included in ${current.name}`}
        </button>
      )
    }
    if (mode === 'refused') return <button type="button" className="pr-cta is-off" disabled><Lock size={16} aria-hidden="true" />Test mode only</button>
    const label = busy === plan.id ? 'Opening checkoutâ€¦' : mode === 'none' ? 'Demo activate (no payment)' : `Upgrade to ${plan.name}`
    return (
      <div className="pr-cta-row">
        <button type="button" className="pr-cta" disabled={busy !== null} onClick={() => upgrade(plan.id)}>
          <Crown size={16} aria-hidden="true" />
          {label}
        </button>
        {mode === 'none' && <TestModeBadge mode="demo" />}
      </div>
    )
  }

  return (
    <div className="pr-page">
      <div className="pr-bg" aria-hidden="true" />
      <header className="pr-top">
        <Link to="/" className="pr-logo">
          <span className="pr-logo-mark"><GraduationCap size={20} aria-hidden="true" /></span>
          <span>Evently</span>
        </Link>
        <Link to="/" className="pr-open">Open Evently <ArrowRight size={14} aria-hidden="true" /></Link>
      </header>

      <main className="pr-main animate-fade-up">
        <div className="pr-hero">
          <div className="pr-title-row">
            <h1 className="act-h1 text-text-primary">Plans for <span className="act-accent">organisers</span></h1>
            <TestModeBadge />
          </div>
          <p className="pr-subtitle">
            Run more events, issue certificates in bulk and export your lists. Paid plans last {PLAN_PERIOD_DAYS} days.
          </p>
        </div>

        {/* ponytail: the "no key, demo activate" note is hidden on request; the
            refused/test notes still show because they change what the user can do. */}
        {mode !== 'none' && (
          <div className={`pr-notice${mode === 'refused' ? ' is-danger' : ''}`} role={mode === 'refused' ? 'alert' : undefined}>
            <span className="pr-notice-icon"><Info size={16} aria-hidden="true" /></span>
            <p>{KEY_NOTES[mode]}</p>
          </div>
        )}

        {isStudent && (
          <p className="pr-flash is-strong" role="note">
            Plans are for organisers. Student accounts are always free.
          </p>
        )}
        {note && <p className="pr-flash" role="status">{note}</p>}

        <div className="pr-grid">
          {PLAN_ORDER.map(id => {
            const plan = PLANS[id]
            const isCurrent = isOrganiser && current.id === id
            const isPopular = id === 'pro' && !isCurrent
            return (
              <section
                key={id}
                aria-label={`${plan.name} plan`}
                className={`pr-card${isCurrent ? ' is-current' : ''}${isPopular ? ' is-popular' : ''}`}
              >
                <div className="pr-card-head">
                  <h2 className="pr-plan-name">{plan.name}</h2>
                  {isCurrent && <span className="pr-chip is-current"><Check size={12} aria-hidden="true" /> Current plan</span>}
                  {isPopular && <span className="pr-chip"><Sparkles size={12} aria-hidden="true" /> Most popular</span>}
                </div>
                <p className="pr-price">
                  {formatInr(plan.amount)}
                  {plan.amount > 0 && <span className="pr-period"> / {PLAN_PERIOD_DAYS} days</span>}
                </p>
                <hr className="pr-divider" />
                <ul className="pr-features">
                  {FEATURE_ROWS.filter(r => (r.limit ? true : plan.features[r.feature])).map(r => (
                    <li key={r.label}>
                      <span className="pr-tick"><Check size={12} aria-hidden="true" /></span>
                      <span>{r.limit ? `${r.label}: ${formatLimit(plan.limits[r.limit])}` : r.label}</span>
                    </li>
                  ))}
                </ul>
                {cardAction(plan)}
              </section>
            )
          })}
        </div>

        <div className="pr-compare">
          <h2 className="pr-compare-title">Compare plans</h2>
          <div className="pr-table-wrap">
            <table className="pr-table">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  {PLAN_ORDER.map(id => (
                    <th key={id} scope="col" className={isOrganiser && current.id === id ? 'is-current' : undefined}>{PLANS[id].name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_ROWS.map(row => (
                  <tr key={row.label}>
                    <th scope="row">
                      <span className="pr-row-label">{row.label}</span>
                      {row.note && <span className="pr-row-note">{row.note}</span>}
                    </th>
                    {PLAN_ORDER.map(id => (
                      <td key={id} className={isOrganiser && current.id === id ? 'is-current' : undefined}>
                        <span className="pr-cell"><Cell row={row} plan={PLANS[id]} /></span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="pr-foot">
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
