// Organiser plans. Change prices and limits here only; every gate reads this
// table through usePlan() (src/context/SubscriptionContext.jsx).
export const PLAN_PERIOD_DAYS = 30
export const PLAN_ORDER = ['free', 'pro', 'business']

// Placeholder prices in paise (Razorpay's smallest INR unit).
export const PLANS = {
  free: {
    id: 'free', name: 'Free', rank: 0, amount: 0,
    limits: { activeEvents: 2, registrationsPerEvent: 100 },
    features: { qrCheckIn: true, singleCertificates: true, bulkCertificates: false, csvExport: false, customIssuer: false, priorityBadge: false },
  },
  pro: {
    id: 'pro', name: 'Pro', rank: 1, amount: 49900,
    limits: { activeEvents: Infinity, registrationsPerEvent: 1000 },
    features: { qrCheckIn: true, singleCertificates: true, bulkCertificates: true, csvExport: true, customIssuer: false, priorityBadge: false },
  },
  business: {
    id: 'business', name: 'Business', rank: 2, amount: 199900,
    limits: { activeEvents: Infinity, registrationsPerEvent: Infinity },
    features: { qrCheckIn: true, singleCertificates: true, bulkCertificates: true, csvExport: true, customIssuer: true, priorityBadge: true },
  },
}

// Rows for the pricing comparison table, the plan card bullets and the "what was unlocked" list.
export const FEATURE_ROWS = [
  { limit: 'activeEvents', label: 'Active events' },
  { limit: 'registrationsPerEvent', label: 'Registrations per event', note: 'enforced as event capacity' },
  { feature: 'qrCheckIn', label: 'QR check-in' },
  { feature: 'singleCertificates', label: 'Issue certificates one at a time' },
  { feature: 'bulkCertificates', label: '"Issue to all checked-in" certificates' },
  { feature: 'csvExport', label: 'CSV export of registrations and check-ins' },
  { feature: 'customIssuer', label: 'Custom issuer name on certificates' },
  { feature: 'priorityBadge', label: 'Priority badge on your events' },
]
