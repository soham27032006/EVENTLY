// Razorpay Standard Checkout in TEST MODE: createOrder() -> openCheckout() -> verifyPayment().
//
// Only the PUBLIC key id (VITE_RAZORPAY_KEY_ID, rzp_test_...) is read here. A key
// secret must never appear in frontend code, the repo, logs or docs: anything in
// a VITE_ variable ships to every browser.
//
// Client-side activation is not trustworthy: anyone can edit localStorage and
// give themselves Business. This phase only demonstrates the flow in Razorpay
// test mode. Real entitlement must come from the server (Phase 3), which creates
// the order with the key secret, verifies razorpay_signature and stores the
// subscription. Phase 3 replaces only the bodies of createOrder and verifyPayment.
//
// Razorpay docs used:
// - Checkout options, handler, modal.ondismiss:
//   https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
// - Order -> checkout -> signature verification flow, test cards:
//   https://razorpay.com/docs/developer-tools/integrations/standard-checkout/
// - payment.failed error object: https://razorpay.com/docs/errors/
// - Payments without order_id are not captured and are auto-refunded:
//   https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/troubleshooting-faqs/
// No top-level window / document / import.meta.env access, so Node can import
// this file for the keyMode self-check.
import { PLANS, PLAN_PERIOD_DAYS } from '../data/plans.js'

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

// '' -> no key (demo path only); rzp_test_ -> Checkout; anything else (rzp_live_,
// typos) -> refused, so a live key can never take real money in this phase.
export function keyMode(key) {
  const k = String(key ?? '').trim()
  if (!k) return 'none'
  return k.startsWith('rzp_test_') ? 'test' : 'refused'
}

export const getKeyMode = () => keyMode(import.meta.env.VITE_RAZORPAY_KEY_ID ?? '')

let scriptPromise = null

// Loaded once, and only when Upgrade is clicked. A failed load (offline, ad
// blocker) clears the cache so the next click retries.
export function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = CHECKOUT_SRC
    script.async = true
    const fail = () => {
      script.remove()
      scriptPromise = null
      reject(new Error('checkout-load-failed'))
    }
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail())
    script.onerror = fail
    document.head.appendChild(script)
  })
  return scriptPromise
}

// STUB. TODO(Phase 3): replace the body with
//   POST /api/payments/orders   (organiser session cookie or bearer token)
//   body:  { plan: 'pro' | 'business' }
//   200:   { orderId: 'order_…', amount: 49900, currency: 'INR', keyId: 'rzp_test_…' }
//   400:   { error: { code: 'VALIDATION_ERROR' } }   401: not signed in as organiser
// On any non-2xx response or network error, THROW: startCheckout maps a
// rejection to { status: 'order-failed' } and Checkout is not opened.
// The server takes the amount from its own plan table (never from the client)
// and calls Razorpay POST https://api.razorpay.com/v1/orders with Basic auth
// key_id:key_secret and { amount, currency: 'INR', receipt, notes: { plan, email } }.
// The key secret exists only on the server.
// Phase 2 returns orderId: null, so Checkout opens without order_id. Razorpay
// says such payments are never captured and are auto-refunded (troubleshooting
// FAQ above); in test mode no real money moves either way.
export async function createOrder(planId) {
  return {
    orderId: null,
    amount: PLANS[planId].amount,
    currency: 'INR',
    keyId: String(import.meta.env.VITE_RAZORPAY_KEY_ID ?? '').trim(),
  }
}

// Resolves once: { status: 'success', response } | { status: 'failed', error } | { status: 'dismissed' }.
// Razorpay keeps the modal open for retries after payment.failed, so a failure
// is only reported (onFailedAttempt) and becomes the result if the user then closes it.
export function openCheckout({ order, plan, user, onFailedAttempt }) {
  return new Promise((resolve) => {
    let settled = false
    let lastError = null
    const settle = (result) => {
      if (settled) return
      settled = true
      resolve(result)
    }
    const color = getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim() || '#5250f3'
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'Evently',
      description: `${plan.name} plan, ${PLAN_PERIOD_DAYS} days`,
      ...(order.orderId ? { order_id: order.orderId } : {}),
      prefill: { name: user.name, email: user.email },
      notes: { plan: plan.id, email: user.email },
      theme: { color },
      modal: { ondismiss: () => settle(lastError ? { status: 'failed', error: lastError } : { status: 'dismissed' }) },
      handler: (response) => settle({ status: 'success', response }),
    })
    rzp.on('payment.failed', (r) => {
      lastError = r?.error ?? {}
      onFailedAttempt?.(lastError)
    })
    rzp.open()
  })
}

// STUB. TODO(Phase 3): replace the body with
//   POST /api/payments/verify
//   body:  { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan }
//   200:   { ok: true, subscription: { email, plan, status, startedAt, expiresAt, cancelAtPeriodEnd, payments } }
//   400:   { ok: false, error: { code: 'SIGNATURE_MISMATCH' | 'ORDER_NOT_FOUND' | 'ALREADY_PROCESSED' } }
// Server: load the order by razorpay_order_id from its OWN database; compute
//   expected = HMAC_SHA256(key_secret, `${order_id}|${razorpay_payment_id}`) as hex
// and timing-safe compare it with razorpay_signature; check the order's amount
// and plan; be idempotent per payment id; optionally fetch the payment and
// confirm it is captured; then store the subscription and return it. The server
// becomes the source of truth; map subscription.payments.at(-1) to `payment`.
// Return { ok: false } on 400; throw on network errors / 5xx. Both become
// { status: 'unverified' } in startCheckout, so the plan is not activated.
// Phase 2 verifies NOTHING: it only checks the payment id looks like one.
export async function verifyPayment(planId, response) {
  const id = response?.razorpay_payment_id
  if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]+$/.test(id)) return { ok: false, reason: 'bad-response' }
  return {
    ok: true,
    payment: { razorpayPaymentId: id, amount: PLANS[planId].amount, plan: planId, paidAt: new Date().toISOString(), mode: 'test' },
  }
}

// "Demo activate (no payment)": only offered when no key is configured.
export function demoPayment(planId) {
  return {
    razorpayPaymentId: 'demo_' + Date.now().toString(36),
    amount: PLANS[planId].amount,
    plan: planId,
    paidAt: new Date().toISOString(),
    mode: 'demo',
  }
}

let checkoutOpen = false

// -> { status: 'refused' | 'no-key' | 'busy' | 'order-failed' | 'load-failed' | 'failed' | 'dismissed' | 'unverified' | 'paid', payment?, error? }
// Never logs the response or the key.
export async function startCheckout({ planId, user, onFailedAttempt }) {
  const mode = getKeyMode()
  if (mode === 'refused') return { status: 'refused' }
  if (mode === 'none') return { status: 'no-key' }
  if (checkoutOpen) return { status: 'busy' }
  checkoutOpen = true
  try {
    let order
    try {
      order = await createOrder(planId)
    } catch {
      return { status: 'order-failed' }
    }
    try {
      await loadCheckout()
    } catch {
      return { status: 'load-failed' }
    }
    const result = await openCheckout({ order, plan: PLANS[planId], user, onFailedAttempt })
    if (result.status !== 'success') return result
    let verified
    try {
      verified = await verifyPayment(planId, result.response)
    } catch {
      return { status: 'unverified' }
    }
    return verified?.ok ? { status: 'paid', payment: verified.payment } : { status: 'unverified' }
  } finally {
    checkoutOpen = false
  }
}
