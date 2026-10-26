import { Link } from 'react-router-dom'
import { Badge } from '@figma/astraui'
import { Lock } from 'lucide-react'
import { PLANS } from '../data/plans'
import { minPlanFor } from '../utils/subscription'
import { usePlan } from '../context/SubscriptionContext'

// Shown next to a locked feature or a hit limit. The plan named in the link is
// derived from the feature/limit, so pages never name a plan themselves.
export function UpgradePrompt({ feature, limit, value, children }) {
  const target = PLANS[minPlanFor({ feature, limit, value })]
  return (
    <div
      role="note"
      className="flex items-center gap-md rounded-corner-md px-lg py-md"
      style={{ background: 'var(--brand-tertiary)', border: '1px solid var(--border-primary)' }}
    >
      <Lock size={14} aria-hidden="true" className="text-brand-primary flex-shrink-0" />
      <span className="flex-1 text-label-sm text-text-secondary">{children}</span>
      <Link to="/pricing" className="text-label-sm text-brand-primary hover:underline flex-shrink-0">
        Upgrade to {target.name}
      </Link>
    </div>
  )
}

export function TestModeBadge({ mode = 'test' }) {
  return <Badge label={mode === 'demo' ? 'Demo' : 'Test mode'} variant="warning" />
}

export function PriorityBadge({ email }) {
  const { can } = usePlan(email ?? '')
  return can('priorityBadge') ? <Badge label="Priority" variant="brand" /> : null
}
