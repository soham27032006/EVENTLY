# Organiser plans and Razorpay test payments

Organisers can be on Free, Pro or Business. Paid plans are bought through Razorpay Standard Checkout in **test mode** and last 30 days. In this phase the plan is activated in the browser after Checkout returns. There is no server, no order creation and no signature verification yet; those are Phase 3, and the code is shaped so Phase 3 replaces two stub functions.

## Plan matrix (as implemented)

Prices and limits live only in `src/data/plans.js` (amounts in paise). Prices are placeholders.

| | Free | Pro | Business |
|---|---|---|---|
| Price | ₹0 | ₹499 / 30 days (`49900`) | ₹1,999 / 30 days (`199900`) |
| Active events | 2 | Unlimited | Unlimited |
| Registrations per event (enforced as event capacity) | 100 | 1,000 | Unlimited |
| QR check-in | ✓ | ✓ | ✓ |
| Issue certificates one at a time | ✓ | ✓ | ✓ |
| "Issue to all checked-in" certificates | Locked | ✓ | ✓ |
| CSV export of registrations and check-ins | Locked | ✓ | ✓ |
| Custom issuer name on certificates | Locked | Locked | ✓ |
| Priority badge on your events | Locked | Locked | ✓ |

**Replaced feature: registrations per event.** Registrations are created on the student's device, which never sees the organiser's plan, so a counter of registrations can't be capped in this architecture. The limit is enforced on the event's **capacity** field instead, which the organiser sets and which is already the attendance ceiling. A true registration cap belongs on the Phase 3 server.

**Active event** = not cancelled and the event day hasn't ended. Past and cancelled events free a slot. An unparseable date counts as active.

## Where each limit and feature is enforced

All gates go through one hook, `usePlan()` in `src/context/SubscriptionContext.jsx`, which returns `{ plan, expiresAt, isActive, can(feature), limit(name) }`. The effective plan is recomputed against the clock on every render. Locked features stay visible with a lock icon and an "Upgrade to …" link to `/pricing` (`UpgradePrompt` in `src/components/PlanGate.jsx`; the plan named comes from `minPlanFor`, so pages never name a plan).

| Gate | File | Action blocked |
|---|---|---|
| `limit('activeEvents')` | `src/pages/OrgCreateEvent.jsx` | Publishing a new event, or saving an edit that re-opens a cancelled/past event, when already at the limit |
| `limit('activeEvents')` | `src/pages/OrgManageEvent.jsx` (Settings tab) | Changing a cancelled/past event's status back to open, almost full or full |
| `limit('registrationsPerEvent')` | `src/pages/OrgCreateEvent.jsx` | Setting a capacity above the limit (lowering, or keeping an existing higher capacity after a downgrade, is allowed) |
| `can('bulkCertificates')` | `src/pages/OrgManageEvent.jsx` | "Issue to all checked-in" |
| `can('csvExport')` | `src/pages/OrgManageEvent.jsx` | "Export CSV" in the Attendees and Check-ins tabs |
| `can('customIssuer')` | `src/pages/OrgManageEvent.jsx`, `setIssuerName` in the context | Saving the "Issuer on certificates" field; below Business new certificates use the organiser's name |
| `can('priorityBadge')` | `PriorityBadge` in `PlanGate.jsx` | Shown on event cards, event detail and the dashboard |

Existing data is never deleted, hidden or modified when a plan expires or downgrades. Only new actions are blocked. Already-issued certificates keep their issuer (their payload is immutable).

CSV files are built by `src/utils/csv.js` (Blob + `<a download>`, UTF-8 BOM for Excel). Cells starting with `=`, `+`, `-`, `@`, tab or CR get a leading `'` so a spreadsheet won't run them as formulas. The registrations export is the Attendees tab as shown (real registrations on this device first, then seeded demo attendees for seed events, because their other registrants live on students' devices); the check-ins export is the real check-in records on this device.

## Key modes

`src/services/payments.js` reads only `import.meta.env.VITE_RAZORPAY_KEY_ID`, trimmed:

| Value | Mode | What `/pricing` does |
|---|---|---|
| empty or unset | `none` | Offers **"Demo activate (no payment)"**, labelled Demo. The payment is recorded with `mode: "demo"` and a `demo_…` id. |
| starts with `rzp_test_` | `test` | Opens Razorpay Checkout. The payment is recorded with `mode: "test"`. |
| anything else (including `rzp_live_…`) | `refused` | Shows "Test mode only" and disables every upgrade button. Checkout is never loaded, so a live key can't take real money. |

A **Test mode** badge appears on `/pricing`, in Settings → Billing and next to every recorded payment.

## Getting and setting a Razorpay test key

1. Sign in to the Razorpay Dashboard, switch to **Test Mode**, then go to Account & Settings → API Keys → Generate Key ([API Keys docs](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)).
2. Copy only the **Key Id**. Create `.env.local` in the project root (it is git-ignored; `.env.example` shows the shape):

   ```
   VITE_RAZORPAY_KEY_ID=rzp_test_XXXXXXXX
   ```

3. Restart `npm run dev`. Vite reads env files only at start-up.

**Never put the Key Secret in the repo, in `.env.local`, in any `VITE_` variable or anywhere in the frontend.** Every `VITE_` value is bundled into the JavaScript that ships to every browser. The secret belongs only on the Phase 3 server.

## Test payment details

From Razorpay's [Standard Checkout integration guide](https://razorpay.com/docs/developer-tools/integrations/standard-checkout/) and [test UPI details](https://razorpay.com/docs/payments/payments/test-upi-details/):

| Method | Value | Result |
|---|---|---|
| Card (Visa) | `4100 2800 0000 1007` | Success |
| Card (Mastercard) | `5555 5100 0008 1006` | Success |
| Card | `4100 2800 0006 0003` | Declined |
| UPI | `success@razorpay` | Success |
| UPI | `failure@razorpay` | Failure |

Any CVV and any future expiry date work for test cards.

**No `order_id` in this phase.** `createOrder()` is a stub that returns `orderId: null`, so Checkout opens without `order_id`. Razorpay's [troubleshooting FAQ](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/troubleshooting-faqs/) says payments made without an order id are not captured and are refunded automatically. In test mode no real money moves either way. If Checkout refuses to open without an order, a real run needs the Phase 3 `createOrder`.

**A key Razorpay doesn't recognise.** With a well-formed but non-existent `rzp_test_…` id, `checkout.js` loads and then shows its own browser alert ("Oops! Something went wrong. Payment Failed") without calling `handler` or `modal.ondismiss`. The Upgrade button stays at "Opening checkout…" until the page is reloaded. Nothing is activated. Check the key id if you see this.

## Checkout flow

`startCheckout({ planId, user, onFailedAttempt })` in `src/services/payments.js`:

1. `getKeyMode()`: `refused` or `none` stop here.
2. `createOrder(planId)` (stub).
3. `loadCheckout()` adds `https://checkout.razorpay.com/v1/checkout.js` once, only after Upgrade is clicked. If it fails (offline, ad blocker) the page says "Couldn't load Razorpay Checkout…" and the next click retries.
4. `openCheckout()` with `key`, `amount`, `currency: 'INR'`, `name: 'Evently'`, `description: '<Plan> plan, 30 days'`, `prefill: { name, email }`, `notes: { plan, email }`, `theme.color` from the `--brand-primary` CSS token, `modal.ondismiss` and `handler` ([Checkout options](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)).
5. `payment.failed` ([error object](https://razorpay.com/docs/errors/)) shows a friendly message; Razorpay keeps its window open for a retry. Closing the window after a failure resolves `failed`; closing without one resolves `dismissed`. Neither activates anything.
6. `handler(response)` → `verifyPayment(planId, response)` (stub) → `activatePlan(payment)` in the subscription context → success modal listing what was unlocked.

Double clicks and double activation are blocked three times over: a synchronous `busyRef` on the Pricing page, a module-level `checkoutOpen` flag in `payments.js` (a second call returns `busy` without constructing a second `Razorpay`), and `activatePlan`, which ignores a payment id it has already recorded. `openCheckout` also resolves only once.

## Subscription state

`localStorage['evently-subscriptions']`, an array with one record per organiser email. Records exist only for paid plans; Free means no record or an expired one.

```js
[{
  email: 'soham.sahu@college.edu.in',
  plan: 'pro',                 // 'pro' | 'business': the last plan paid for
  status: 'active',            // 'active' | 'expired'
  startedAt: '2026-10-26T10:00:00.000Z',
  expiresAt: '2026-11-25T10:00:00.000Z',
  cancelAtPeriodEnd: false,
  issuerName: '',              // Business: issuer on new certificates (max 40 chars)
  payments: [{ razorpayPaymentId: 'pay_…', amount: 49900, plan: 'pro', paidAt: '…', mode: 'test' }],
}]
```

Stored data is untrusted and re-validated on every load (`sanitiseRecords`): bad records and payments are dropped.

- **Expiry** is checked on load and whenever the tab regains focus (`focus` / `visibilitychange`). An expired record flips to `status: 'expired'`, keeps its plan and payments, and the effective plan becomes Free. `usePlan()` also compares `expiresAt` with the clock at every render, so a plan that lapsed a minute ago is already Free at the next action. To test: edit `expiresAt` to a past date in DevTools and reload.
- **Upgrades, no proration.** Every purchase charges the full price and starts a new 30-day period from now. Pro → Business mid-period pays ₹1,999 and the remaining Pro days are not credited.
- **Downgrades** take effect on expiry. Only upgrades are sold. To go from Business to Pro, cancel at period end and buy Pro after Business lapses.
- **Cancel at period end** (Settings → Billing) sets `cancelAtPeriodEnd: true`; "Keep plan" clears it. There is **no automatic renewal** in this phase (the Subscriptions API is out of scope), so every period ends at `expiresAt` anyway. Phase 3 would use the flag to skip renewal.

## Trust model and its limits

Client-side activation is not trustworthy: anyone can edit localStorage and give themselves Business. This phase only demonstrates the flow in Razorpay test mode. Real entitlement must come from the server (Phase 3), which creates the order with the key secret, verifies `razorpay_signature` and stores the subscription.

- `verifyPayment` in this phase verifies nothing. It only checks that the payment id looks like `pay_…`.
- Plans are per browser. Signing in on another device shows Free.
- The priority badge is computed from the subscription stored on the device that renders the card, so in practice only the organiser's own browser shows it. Students don't see it until Phase 3 serves plans from the server.
- The same statement appears in `SubscriptionContext.jsx`, `payments.js`, Settings → Billing and the `/pricing` footer.

## Phase 3 server contract

Phase 3 replaces the bodies of `createOrder` and `verifyPayment` in `src/services/payments.js`; nothing else in the payment flow changes.

Error handling is already wired in `startCheckout`:

- `createOrder` should **throw** on any non-2xx response (400, 401, 5xx) or network error. `startCheckout` returns `{ status: 'order-failed' }`, Checkout does not open, and `/pricing` shows "Couldn't start the payment".
- `verifyPayment` should return `{ ok: false }` on a 400 and may throw on network errors or 5xx. Both become `{ status: 'unverified' }`: the plan is not activated and `/pricing` says the payment couldn't be confirmed.

| Endpoint | Request | Response |
|---|---|---|
| `POST /api/payments/orders` | `{ plan }` + organiser auth | `{ orderId, amount, currency, keyId }` |
| `POST /api/payments/verify` | `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, plan }` | `{ ok: true, subscription }` / `{ ok: false, error }` |
| `GET /api/subscription` | organiser auth | `{ subscription }` (replaces localStorage as the read model) |
| `POST /api/subscription/cancel` | `{ cancelAtPeriodEnd: boolean }` | `{ subscription }` |
| `POST /api/webhooks/razorpay` | Razorpay event, `X-Razorpay-Signature` checked with the webhook secret | `200` |

Only the first two are needed to replace the stubs. The other three are follow-on server work (webhooks are out of scope here).

### `POST /api/payments/orders`

```
Request:  { "plan": "pro" }                       // organiser session cookie or bearer token
200:      { "orderId": "order_…", "amount": 49900, "currency": "INR", "keyId": "rzp_test_XXXXXXXX" }
400:      { "error": { "code": "VALIDATION_ERROR" } }
401:      not signed in as an organiser
```

The server takes the amount from its own plan table, never from the client, and calls Razorpay `POST https://api.razorpay.com/v1/orders` with Basic auth `key_id:key_secret` and `{ amount, currency: "INR", receipt, notes: { plan, email } }`. It stores the order (id, organiser, plan, amount). The client passes `orderId` to Checkout as `order_id`.

### `POST /api/payments/verify`

```
Request:  { "razorpay_order_id": "order_…", "razorpay_payment_id": "pay_…", "razorpay_signature": "…", "plan": "pro" }
200:      { "ok": true, "subscription": { "email", "plan", "status", "startedAt", "expiresAt", "cancelAtPeriodEnd", "payments" } }
400:      { "ok": false, "error": { "code": "SIGNATURE_MISMATCH" | "ORDER_NOT_FOUND" | "ALREADY_PROCESSED" } }
```

Server steps:

1. Load the order by `razorpay_order_id` from the server's **own database** (`ORDER_NOT_FOUND` if missing or not this organiser's).
2. Compute `expected = HMAC_SHA256(key_secret, order_id + "|" + razorpay_payment_id)` as hex, with `order_id` taken from the stored order.
3. Compare `expected` with `razorpay_signature` using a timing-safe comparison (`SIGNATURE_MISMATCH` otherwise).
4. Check the order's amount and plan match; be idempotent per payment id (`ALREADY_PROCESSED` or return the existing subscription); optionally fetch the payment from Razorpay and confirm it is captured.
5. Store the subscription and return it. The server is now the source of truth; the client maps `subscription.payments.at(-1)` to the same `payment` shape `activatePlan` takes.

The signature scheme is described in Razorpay's [Standard Checkout guide](https://razorpay.com/docs/developer-tools/integrations/standard-checkout/).

## Deep links on the deployed site

`/pricing` is a public client-side route, like `/verify`. The app is deployed to Figma's host (`main/make/deploy` runs `figma make deploy --build-dir dist`), and `main/make/site.json` has no SPA rewrite setting, so a direct load or refresh of a deep link such as `/pricing` may return 404 on the deployed host. This is the same issue described in `docs/certificates.md`, "Deep links on the deployed site", and it is not fixed here. Inside the app every link to `/pricing` is client-side and works.

## Testing

Plan, expiry, CSV and key-mode logic:

```
node src/utils/subscription.check.js
```

Manual, on the dev server:

1. No key: `/pricing` shows "Demo activate (no payment)" with a Demo badge. As a Free organiser with 2 future events, publishing a 3rd shows the upgrade prompt; capacity 150 is rejected; "Issue to all checked-in" and Export CSV show a lock and a prompt. Demo activate Pro → success modal; the 3rd event publishes, CSV downloads, bulk issue works.
2. Business: the issuer field saves; a newly issued certificate shows "Issued by <custom>"; the Priority badge appears on your events.
3. Settings → Billing lists the plan, expiry and payments; Cancel at period end persists across reload.
4. Set `expiresAt` in the past and reload: Billing says the plan expired, `/pricing` marks Free, all events and certificates are still there, new actions are blocked again.
5. `VITE_RAZORPAY_KEY_ID=rzp_live_x`: `/pricing` shows "Test mode only" and no request goes to `checkout.razorpay.com`.
6. With a test key: pay with `4100 2800 0000 1007` or `success@razorpay`; `failure@razorpay` and closing the window leave the plan unchanged.
