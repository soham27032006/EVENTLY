import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Badge, Button } from '@figma/astraui'
import { User, Mail, Shield, LogOut, Award } from 'lucide-react'
import { usePlan, useSubscription } from '../context/SubscriptionContext'
import { TestModeBadge } from '../components/PlanGate'
import { PLANS } from '../data/plans'
import { formatInr, formatPlanDate } from '../utils/subscription'

// Organiser billing. Plans live in this browser only (see SubscriptionContext).
function BillingCard() {
  const navigate = useNavigate()
  const { plan, isActive, expiresAt } = usePlan()
  const { subscription, setCancelAtPeriodEnd } = useSubscription()
  const payments = [...(subscription?.payments ?? [])].reverse()
  const seePlans = (
    <Button variant="subtle" size="small" onClick={() => navigate('/pricing')}>See plans</Button>
  )

  return (
    <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-xl" style={{ border: '1px solid var(--border-primary)' }}>
      <div className="flex items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <h2 className="text-label text-text-primary font-semibold">Billing</h2>
          <TestModeBadge />
        </div>
        <Badge label={`${plan.name} plan`} variant="brand" />
      </div>

      {isActive ? (
        <div className="flex flex-col gap-md">
          <p className="text-label-sm text-text-primary">Active until {formatPlanDate(expiresAt)}</p>
          {subscription.cancelAtPeriodEnd ? (
            <div className="flex items-center justify-between gap-md flex-wrap">
              <p className="text-label-sm text-text-secondary">
                Ends on {formatPlanDate(expiresAt)}, then you move to Free. Your events and certificates stay.
              </p>
              <Button variant="subtle" size="small" onClick={() => setCancelAtPeriodEnd(false)}>Keep plan</Button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-md flex-wrap">
              <p className="text-video-title text-text-tertiary">
                There is no automatic renewal in test mode; the plan ends on its expiry date.
              </p>
              <Button variant="subtle" size="small" onClick={() => setCancelAtPeriodEnd(true)}>Cancel at period end</Button>
            </div>
          )}
          <div>{seePlans}</div>
        </div>
      ) : subscription ? (
        <div className="flex items-center justify-between gap-md flex-wrap">
          <p className="text-label-sm text-text-secondary">
            Your {PLANS[subscription.plan].name} plan expired on {formatPlanDate(subscription.expiresAt)}. You're on Free
            now; nothing was deleted.
          </p>
          {seePlans}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-md flex-wrap">
          <p className="text-label-sm text-text-secondary">You're on the Free plan.</p>
          {seePlans}
        </div>
      )}

      <div className="flex flex-col gap-sm">
        <h3 className="text-label-sm text-text-primary font-semibold">Payment history</h3>
        {payments.length === 0 ? (
          <p className="text-label-sm text-text-secondary">No payments yet.</p>
        ) : (
          payments.map(p => (
            <div
              key={p.razorpayPaymentId}
              className="flex items-center gap-md py-md flex-wrap"
              style={{ borderTop: '1px solid var(--border-primary)' }}
            >
              <span className="text-label-sm text-text-secondary">{formatPlanDate(p.paidAt)}</span>
              <span className="text-label-sm text-text-primary">{PLANS[p.plan].name}</span>
              <span className="text-label-sm text-text-primary">{formatInr(p.amount)}</span>
              <span className="flex-1 text-video-title text-text-tertiary font-mono" style={{ overflowWrap: 'anywhere' }}>
                {p.razorpayPaymentId}
              </span>
              <TestModeBadge mode={p.mode} />
            </div>
          ))
        )}
      </div>

      <div
        className="rounded-corner-lg p-lg"
        style={{ background: 'var(--brand-tertiary)', border: '1px solid var(--border-primary)' }}
      >
        <p className="text-video-title text-text-secondary" style={{ lineHeight: 1.6 }}>
          Plans are stored in this browser for testing. Anyone can edit browser storage, so this isn't real billing.
          Real plans will be checked by the Evently server (Phase 3).
        </p>
      </div>
    </div>
  )
}

export default function Settings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-secondary">You are not signed in.</p>
      </div>
    )
  }

  const initials = user.name
    .trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

  const handleSignOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="p-2xl max-w-2xl mx-auto flex flex-col gap-xl animate-fade-up">
      <div>
        <h1 className="text-title text-text-primary">Account Settings</h1>
        <p className="text-label-sm text-text-secondary mt-xs">Manage your Evently profile and preferences.</p>
      </div>

      <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-xl" style={{ border: '1px solid var(--border-primary)' }}>
        <h2 className="text-label text-text-primary font-semibold">Profile</h2>

        <div className="flex items-center gap-xl">
          <div
            className="rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0"
            style={{
              width: 64, height: 64, fontSize: '1.4rem',
              background: 'var(--brand-primary)',
            }}
            role="img"
            aria-label={user.name}
          >
            <span aria-hidden="true">{initials}</span>
          </div>
          <div>
            <p className="text-label text-text-primary font-semibold">{user.name}</p>
            <p className="text-label-sm text-text-secondary">{user.email}</p>
            <div className="mt-sm">
              <Badge
                label={user.role === 'organiser' ? 'Organiser' : 'Student'}
                variant={user.role === 'organiser' ? 'brand' : 'success'}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-lg">
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <User size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Full name</p>
              <p className="text-label-sm text-text-primary">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <Mail size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Email</p>
              <p className="text-label-sm text-text-primary">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <Shield size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Role</p>
              <p className="text-label-sm text-text-primary capitalize">{user.role}</p>
            </div>
          </div>
          {user.role === 'student' && (
            <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
              <Award size={16} className="text-text-tertiary flex-shrink-0" />
              <div className="flex-1">
                <p className="text-video-title text-text-tertiary">Activity Passport</p>
                <p className="text-label-sm text-text-primary">Your verified event transcript</p>
              </div>
              <Button variant="subtle" size="small" onClick={() => navigate('/passport')}>Open</Button>
            </div>
          )}
        </div>
      </div>

      {user.role === 'organiser' && <BillingCard />}

      <div
        className="rounded-corner-lg p-lg"
        style={{ background: 'var(--brand-tertiary)', border: '1px solid var(--border-primary)' }}
      >
        <p className="text-video-title text-text-secondary" style={{ lineHeight: 1.6 }}>
          This is a demo application — profile editing and password changes are not available.
          Data resets when you clear browser storage.
        </p>
      </div>

      <button
        onClick={handleSignOut}
        className="flex items-center gap-md px-lg py-md rounded-corner-md text-label-sm transition-colors self-start"
        style={{ color: 'var(--danger)', border: '1px solid var(--danger)', background: 'transparent' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(220,38,38,0.06)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        <LogOut size={16} />
        Sign out
      </button>
    </div>
  )
}
