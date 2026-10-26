# Evently — Project Log

**Project:** Evently — a college event discovery and management platform
**Phase:** 1, frontend only. No backend, no database, no real authentication, no AI.
**Team:** 3 people, ~5 weeks
**Last updated:** 18 September 2026

This file records what the project is, every decision taken and why, what has
been built, and what is left. It is the single place to catch up from.

---

## 1. What Evently does

One platform covering the full lifecycle of a campus event:

```
Create → Publish → Register → Manage → Check-in → Feedback → Analyse
```

Two roles, and only two:

| Role | Can do |
|---|---|
| **Student** | Browse events, register, hold a QR ticket, see what they attended, give feedback |
| **Organizer** | Create / edit / delete events, publish, manage status, see the registration list, search and filter attendees, scan tickets at the gate, read feedback |

Cut from the original idea: clubs, club heads, club join requests, admin
approval flows, volunteer / speaker / sponsor portals, payments, AI features.
Each of those adds a role tree or a server dependency, and none survives a
five-week frontend-only slice.

---

## 2. Stack — and how we got here

**Final stack:** Vite + React + plain CSS + JavaScript (`.jsx` / `.js`).
Dependencies: `react`, `react-dom`, `react-router-dom`, plus `qrcode.react`
and `html5-qrcode` for the QR features.

**Hard constraint:** the project is graded against a stack requirement of
HTML, CSS, JavaScript and React. No TypeScript. No Tailwind. No UI kit.

### The tool journey, and what each step taught us

1. **Lovable** — built the first landing page. Design came out strong, but the
   project ran on TanStack Start + TypeScript + Tailwind. TanStack Start is a
   full-stack SSR framework, and SSR breaks a `localStorage`-backed app
   (`localStorage is not defined` on the server, plus hydration mismatches).
   Lovable then confirmed it cannot produce a plain-JS, no-Tailwind project.
2. **Figma Make** — same visual quality, and crucially it builds on **Vite +
   React**, so there is no SSR problem. Its output was already HTML/CSS/JS/React
   with no Tailwind; only two build-config files were `.ts`, and those were
   converted. **This is the tool the project now uses.**
3. **A local build in this repo** — started as a fallback while the tool
   question was open. Still present in `src/`. See section 8.

**Lesson worth keeping:** every AI app-builder has an opinionated default
stack. Confirm it before building screens, not after. Converting one page is
cheap; converting twelve is a rewrite.

---

## 3. Architecture

### The one rule

> No React component, page, route or hook ever touches `localStorage`.
> Every read and write goes through `src/services/api.js`.
> `src/services/storage.js` is the only file allowed to contain the string
> `localStorage`.

That single file is the Phase 2 swap point. When a real Express API exists,
the bodies of the `api.js` methods change from reading storage to calling
`fetch()`. No component, page or hook changes. Every prompt ends by asking for
a search of `src/` for `localStorage` to prove the rule held.

Related rule: no route `loader` or `beforeLoad` may call `api.js`. Data is
fetched inside components via hooks, on the client.

### Layers

```
Pages          (src/pages)
   ↓ call
Hooks          (src/hooks/useEvents, useRegistrations, ...)
   ↓ call
api.js         async facade, Promise-based, fake 250–400ms latency
   ↓ call
storage.js     the ONLY file that knows localStorage exists
   ↑ seeded from
src/mock/*.js
```

### Response envelopes

Every `api.js` method resolves to one of three shapes. Nothing returns a bare
array or object.

```js
// list
{ data: [ ... ], meta: { page, limit, total, totalPages } }
// single
{ data: { ... } }
// error
{ error: { code, message, field } }
```

Error codes: `NOT_FOUND`, `VALIDATION_ERROR`, `ALREADY_CHECKED_IN`,
`EVENT_FULL`, `REGISTRATION_CLOSED`, `UNAUTHORIZED`.

**Expected failures resolve, they do not throw.** `EVENT_FULL` is an outcome,
not an exception. Throwing would put a `try/catch` in every caller, and half of
them would forget.

### Date handling

Every timestamp is an ISO 8601 **string**, never a `Date` object — JSON has no
Date type and the Phase 2 API will return strings. Parsing happens in
`src/lib/formatDate.js` and nowhere else.

**Date-shift rule:** mock dates are anchored to a `SEED_ANCHOR` constant, and
seeding shifts every date field forward by the whole-day difference between
today and that anchor. Hardcoded dates go stale, and a demo where every event
is in the past looks broken.

---

## 4. Design system

Dark, near-black canvas with a single chartreuse accent, heavy condensed
display type, and sparse hand-drawn doodle accents.

### Tokens

| Group | Token | Value |
|---|---|---|
| Surfaces | `--canvas` | `#0A0A0A` |
| | `--surface` | `#141415` |
| | `--raised` | `#1C1C1E` |
| | `--hover` | `#232326` |
| Lines | `--line-subtle` | `#262628` |
| | `--line-strong` | `#3A3A3D` |
| Text | `--ink-1` | `#FAFAFA` |
| | `--ink-2` | `#A1A1A6` |
| | `--ink-3` | `#78787D` — lightest text permitted |
| Accent | `--accent` | `#D4FF3F` |
| | `--accent-hover` | `#C2F02A` |
| | `--accent-pressed` | `#A9D91F` |
| | `--accent-on` | `#0A0A0A` — text on any lime fill |
| Semantic | `--warning` | `#FFB020` |
| | `--danger` | `#FF5C5C` |
| Charts | `--chart-1..4` | lime → deep olive family |
| Badge | `--badge-lavender` | `#C9B8FF` |

**Type:** `Anton` for condensed display headlines, `Inter` for interface,
`Caveat` for doodle handwriting, system monospace for ticket codes.

**Spacing:** one scale — 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px. Nothing
arbitrary.

### Rules that keep it consistent

1. **Accent discipline.** Lime is used for exactly three things: the primary
   action, the active or selected state, and at most one key number per screen.
   One lime-filled button per viewport section; everything else is ghost or
   quiet.
2. **Text on lime is always `--accent-on`**, never white.
3. **Status pills are never solid fills.** Dark chip, coloured text, coloured
   border at 30% opacity. Five solid pills in one table reads as a circus.
4. **No blue, purple, teal, indigo or pink.** There is no "info" colour —
   informational UI uses `--ink-2` with a neutral icon.
5. **No second green.** Lime *is* the success colour.
6. **One photo treatment** for every cover image: the photograph fills the
   whole card and text sits on top of a gradient scrim. Never a photo on one
   half and text on the other.
7. **Never render `0` as a headline number.** Use an em dash. A row of cards
   reading `0` is the fastest way to make a working product look broken.
8. **Doodle budget: two per screen, maximum.** An accent only works when rare.
9. **The QR block is the one exception to the dark theme** — solid white box
   with white padding. A dark or tinted QR is unreliable under a webcam. That
   is hardware, not taste.

---

## 5. Screens

### Public / student

| Route | Screen | Notes |
|---|---|---|
| `/` | Landing | Asymmetric hero, finder bar, chip filters, editorial featured grid, right rail, stats strip, footer |
| `/events` | Browse | Search, category chips, sort, pagination. Published only |
| `/events/:slug` | Event detail | Sticky action card whose label depends on role, capacity and deadline |
| `/events/:slug/register` | Register | A page, not a modal |
| `/tickets/:id` | My ticket | QR on white, one status pill, live flip on scan |
| `/events/:slug/feedback` | Feedback form | Rating, NPS, tags, comment |
| `/login` | Demo login | Persona picker, role toggle, reset demo data |

### Student dashboard

| Route | Screen | Notes |
|---|---|---|
| `/dashboard` | Dashboard | Next-event card as the hero. **No stat cards** |
| `/dashboard/registrations` | My Registrations | Upcoming / Past toggle, row list |
| `/dashboard/activity` | My Activity | Poster-scale headline numbers, attendance history |

### Organizer dashboard

| Route | Screen | Notes |
|---|---|---|
| `/dashboard` | Dashboard | Four stat cards, 14-day CSS bar chart, upcoming, recent activity |
| `/dashboard/events` | My Events | Row list, status filter, actions menu |
| `/dashboard/events/new` | Create event | Three-step wizard |
| `/dashboard/events/:id/edit` | Edit event | Same form, keeps status |
| `/dashboard/events/:id` | Event overview | Stats, capacity, check-ins by hour |
| `/dashboard/events/:id/attendees` | Attendees | Search, filters, sort, drawer with QR, CSV export |
| `/dashboard/events/:id/check-in` | Check-in | Camera scanner, five result states, live feed |
| `/dashboard/events/:id/feedback` | Feedback results | Summary, distribution, anonymous comments |

**Why the organizer workspace is per-event:** attendees, check-in and status
all belong to one event. A global sidebar item named `Attendees` immediately
raises "for which event?", and the usual fix is bolting an event-picker on top
— a worse version of just scoping the route.

---

## 6. Decisions log

Every non-obvious call, and the reason. These are the ones worth defending in
a review.

### Product scope

- **Clubs removed entirely.** A club layer adds membership, join requests and
  an approval tree. It triples the screen count and none of it is the point.
- **`Dashboard` is the nav label, not `Create Event`.** Role-neutral, so one
  label serves both students and organizers; the destination is decided by who
  is logged in.
- **`My Ticket` is not a sidebar item.** A registration *is* a ticket. The
  ticket is a detail page reached from a row, and a singular nav item cannot
  point at one of five tickets.
- **`My Registrations` and `My Activity` are different pages, not one list.**
  Registrations is everything signed up for; Activity is only what was
  attended, plus hours. The overlap is resolved by the Upcoming/Past toggle.

### Data and rules

- **Event full does not reject a registration.** It creates the record as
  `waitlisted`. Only a closed registration window is a hard no. This keeps the
  waitlist state reachable instead of being a code path nobody sees.
- **Deleting an event with registrations is refused.** Cancel it instead.
  Silently destroying attendee records looks fine in a demo and is
  indefensible in review.
- **Status transitions are enforced in the API and the UI never offers an
  illegal one.** `draft → published → ongoing → completed`, plus
  `published → cancelled`, and `published → draft` only while there are zero
  registrations.
- **The hours rule lives in exactly one function.** Hours are counted only when
  `checkedInAt` is set; a no-show contributes 0. Written three times, the
  dashboard, the activity page and the organizer analytics would disagree, and
  a reviewer would find it.
- **`attendee` on a Registration is an embedded snapshot,** not a reference.
  Registered details must not change if the user later edits their profile.
  Real ticketing systems do the same.
- **Check-ins are a separate collection** even though `checkedInAt` exists,
  because duplicate-scan detection and the live feed both read the log.
- **Feedback does not require a check-in.** Someone who registered and could
  not get in has an opinion worth hearing; blocking them hides exactly the
  feedback an organizer needs. Attendance is stored and filterable instead.
- **Feedback is anonymous to the organizer,** including in the CSV export.
  Names attached to criticism change what students are willing to write, and
  that promise cannot be walked back once the UI shows names.

### UX

- **Register is a page, not a modal.** It carries validation, a deadline, a
  capacity rule and a shareable success state. A modal makes all four worse.
- **One status pill on the ticket, not two.** Registration status and check-in
  status are one state machine: `Registered → Checked in → Attended`, with
  `Waitlisted` and `Cancelled` branches. Two pills side by side makes people
  ask which is real.
- **Manual ticket-code entry is always visible,** never behind a toggle. If the
  room is dark or the camera fails, that input is what saves the demo.
- **Duplicate-scan guard of 3 seconds.** Without it the camera decodes the same
  payload dozens of times a second and the feed fills with noise.
- **Undo on check-in.** A gate volunteer will scan the wrong person eventually,
  and without undo the only fix is resetting the demo.
- **Audible scan feedback** via the Web Audio API — a person working a gate is
  looking at the queue, not the screen.
- **Charts are plain CSS bars.** No charting library. Fourteen divs with
  percentage heights, and one fewer dependency to justify.
- **Response rate is more prominent than response count.** Twelve responses
  from twenty attendees and from three hundred are different facts.
- **Default the activity filter to `All time`,** not `This month` — otherwise a
  new account shows a page of zeros.
- **Seed data deliberately covers every state:** one full event, one with a
  closed window, one draft, one cancelled, two completed with attendance, one
  waitlisted registration, one missed attendance. Seed data that only shows the
  happy path means the empty, full and closed states go untested until the week
  of submission.

---

## 7. Build order

Deliberate. A dashboard is a summary, so the data has to exist first.

```
0.  Palette lock + landing colour sweep          done
1.  Landing page to match the reference           done
2.  Login, roles, dashboard shell                 prompt written
3.  Data layer + organizer events CRUD            prompt written
4.  Attendees + QR check-in                       prompt written
5.  Browse, detail, register, ticket              prompt written
6.  Student dashboard, registrations, activity     prompt written
7.  Feedback, both views                          prompt written
8.  Polish pass + README                          not written
```

Steps 5 and 4 together close the loop: register on a laptop, open the ticket
on a phone, hold it to the webcam, watch the status flip.

---

## 8. Repository contents

```
docs/
  PROJECT-LOG.md                                  this file
  superpowers/specs/
    2026-09-13-evently-phase1-frontend-design.md  the original full spec
output/
  imagegen/
    evently-homepage-prompt.txt                   early homepage image prompt
    student-dashboard-prompt.txt                  image-gen prompts for
    my-registrations-prompt.txt                     visualising screens
    my-activity-prompt.txt
  lovable/
    00-palette-lock.md              superseded, for the old Lovable project
    00-stack-and-landing.md         fresh-project stack lock + landing
    01a-spa-mode.md                 superseded, TanStack-specific
    01b-typescript-to-javascript.md superseded, TanStack-specific
    02-data-layer.md                superseded by 05
    03-ui-fixes.md                  landing fixes, applied
    04-auth-and-dashboard-shell.md  login, roles, shell
    05-organizer-events.md          data layer + event CRUD
    06-attendees-and-checkin.md     attendees + QR scanner
    07-browse-detail-register-ticket.md
    08-student-dashboard.md
    09-feedback.md
src/                                local fallback build, landing page only
index.html, package.json, vite.config.js
```

### About `src/`

`src/` is a **local fallback build** started while the tool question was open.
It contains a working Vite + React + plain CSS landing page with the full
design system in `src/styles/`. The project's live code lives in Figma Make.

Two options, and a decision is owed:

- **Keep it** as a reference implementation of the design system
  (`tokens.css`, `base.css`, `components.css` are the canonical values).
- **Delete it** to avoid two sources of truth.

The four superseded prompts in `output/lovable/` can be deleted at the same
time; they target the abandoned TanStack project.

---

## 9. Phase 2 handover

When an Express API exists:

1. Rewrite the body of each `api.js` method to `fetch()` the endpoint written
   in the comment above it. Keep every signature and return shape identical.
2. Make the Express routes return the same envelopes and record shapes.
3. Replace the mock session in `AuthContext` with a real token from
   `POST /api/auth/login`.
4. Delete `storage.js`, `delay.js` and `src/mock/`.

No component, hook or page should need to change. If one does, the rule in
section 3 was broken somewhere — fix it there, not in the component.

### Endpoint map

| `api.js` call | Endpoint |
|---|---|
| `auth.login({ email, role })` | `POST /api/auth/login` |
| `auth.me()` | `GET /api/auth/me` |
| `auth.logout()` | `POST /api/auth/logout` |
| `events.list(params)` | `GET /api/events` |
| `events.listByOrganizer(id, p)` | `GET /api/organizers/:id/events` |
| `events.get(idOrSlug)` | `GET /api/events/:idOrSlug` |
| `events.create(body)` | `POST /api/events` |
| `events.update(id, body)` | `PATCH /api/events/:id` |
| `events.remove(id)` | `DELETE /api/events/:id` |
| `events.setStatus(id, status)` | `PATCH /api/events/:id/status` |
| `registrations.listByEvent(id, p)` | `GET /api/events/:id/registrations` |
| `registrations.listByUser(id, p)` | `GET /api/users/:id/registrations` |
| `registrations.create(eventId, body)` | `POST /api/events/:id/registrations` |
| `registrations.get(id)` | `GET /api/registrations/:id` |
| `registrations.cancel(id)` | `DELETE /api/registrations/:id` |
| `checkins.scan({ eventId, code })` | `POST /api/events/:id/checkins` |
| `checkins.manual({ eventId, registrationId })` | `POST /api/events/:id/checkins` |
| `checkins.undo(checkInId)` | `DELETE /api/checkins/:id` |
| `checkins.listByEvent(eventId)` | `GET /api/events/:id/checkins` |
| `feedback.create(eventId, body)` | `POST /api/events/:id/feedback` |
| `feedback.getByRegistration(regId)` | `GET /api/registrations/:id/feedback` |
| `feedback.listByEvent(eventId, p)` | `GET /api/events/:id/feedback` |
| `feedback.summary(eventId)` | `GET /api/events/:id/feedback/summary` |
| `analytics.organizer(organizerId)` | `GET /api/analytics/organizer` |
| `analytics.event(eventId)` | `GET /api/events/:id/analytics` |
| `analytics.studentActivity(userId)` | `GET /api/users/:id/activity` |

---

## 10. Demo script — 7 minutes

1. Landing → browse → filter to a category → open an event. **60s**
2. Register as a student → the success dialog shows the ticket code. **60s**
3. Open the ticket on a phone — QR, code, status. **90s**
4. Switch role to organizer → the registration count has moved. **45s**
5. Open Check-in → scan the phone from the webcam → the ticket flips live in
   the other tab. **90s**
6. Attendees table → search, filter, export CSV. **60s**
7. Feedback results, then the endpoint map in the README. **45s**

Rehearse it three times on the presentation laptop. Test manual code entry
before presenting — it is the fallback when the camera fails.

---

## 11. Still to do

- **Polish prompt** (step 8): loading skeletons on every async screen, empty
  states everywhere, error states tested with
  `api.__setFailureRate(0.3)`, a responsive pass at 375 / 768 / 1280,
  keyboard and screen-reader sweep, one spacing scale enforced, and a README.
- **Cover photographs**: real images in `public/covers/`. Currently referenced
  by slug — `hero-crowd.jpg`, `after-hours.jpg`, `build-night.jpg`,
  `design-jam.jpg`, `campus-culture.jpg`.
- **Decide the fate of `src/`** — see section 8.
- **README** must state plainly that Phase 1 is frontend plus a mock data
  layer and that Phase 2 adds the Express API. Never let an examiner discover
  the mock layer on their own; declare it as a design decision.

---

## 12. QR check-in across devices — 26 October 2026

**Problem.** Registrations live only in the student's own browser, and the old
QR held just `EVENTLY:<code>:<eventId>`. An organiser's phone had no way to
know who a ticket belonged to.

**Fix.** The QR now carries the whole ticket:
`EVTL1.<base64url(JSON)>.<checksum>` with keys `v, eid, etitle, edate, rid,
name, email, code, iat`. A typical seed-event ticket is ~281 characters, QR
version 12 at error correction level M (H was too dense).

- `src/utils/ticket.js` encodes, decodes and validates. Both the ticket modal
  and the scanner use it. The FNV-1a checksum is **tamper detection only**,
  not security: the salt ships in the bundle.
- `/org/check-in` and `/org/events/:id/check-in` (behind `OrgRoute`) replace
  the "Scanner — Coming Soon" modal. Camera via `getUserMedia` +
  `BarcodeDetector`, falling back to `jsqr`; manual ticket-code entry for
  tickets known on the scanning device.
- Old `EVENTLY:` QRs are checked in only if the registration exists on the
  scanning device; otherwise the attendee is asked to reopen their ticket.
- Check-ins are a separate collection, `evently-checkins`, on the scanning
  device (`CheckInsContext`, `useCheckIns()`), with ISO timestamps. Certificates
  and the activity passport will read from it later.
- `npm run dev:https` serves over a self-signed cert
  (`@vitejs/plugin-basic-ssl`, dev only) so phones on the LAN can use the
  camera.

**Still open.** Check-ins do not leave the scanning device and the student's
registration is not marked "Attended" until a backend exists. Details in
`docs/qr-check-in.md`.

## 13. Certificates and Activity Passport — 26 October 2026

**Problem.** Check-ins live only on the organiser's scanning device, so the
student's device never learns it attended anything. Certificates and a
transcript had nothing trustworthy to read from on the student side.

**Fix.** The organiser issues a self-contained certificate from the real
check-in record and hands it over as a link/QR; the student imports it.

- `src/utils/certificate.js`: `EVCT1.<base64url(JSON)>.<checksum>` with keys
  `v, cid, eid, etitle, edate, ecat, name, email, code, cin, iss, by`, reusing
  `clip` / base64url / `checksum` now exported from `ticket.js` (no copies).
  Same 40-char / 60-byte truncation on code points. A typical payload is 338
  characters; the verify URL is QR version 15 at level M. The checksum is
  **integrity only**, not proof of authenticity (salt ships in the bundle);
  signed verification is Phase 3. The UI says so on the modal and /verify.
- `cid` is deterministic (`EVC-` + checksum of `eid|code`): the same
  attendance always gets the same id, so re-issuing and student dedupe agree.
  32-bit ceiling noted with a `ponytail:` comment.
- Organiser device: `CheckInsContext` gains `issueCertificate` /
  `getIssuedCertificate` and `evently-issued-certificates`. Issuing refuses
  anyone without a check-in; re-issuing returns the stored certificate.
  Manage event → Check-ins tab has "Issue certificate" per row and "Issue to
  all checked-in". `CertificateModal` shows preview, verify QR, Copy link,
  Share, Download PNG and a full-screen QR.
- `/verify` is public: Valid, Confirmed (only on the device holding the
  check-in + issued record) and Invalid states, print-to-A4, and "Add to my
  Activity Passport" with login return (router state, same-origin only),
  email-mismatch block and organiser hide.
- Student device: `CertificatesContext` (`useCertificates()`,
  `evently-certificates`), scoped by student email, deduped by cid, payloads
  re-validated on every load.
- `/passport` (sidebar "Passport", Settings → Profile → Activity Passport):
  transcript from imported certificates, summary, unverified "Awaiting
  certificate" list from past registrations, Print transcript. Print styles
  in `src/index.css` (`@media print`, light tokens forced, sidebar hidden).

**Evidence (implementation step).**

- `npm run build`: passes (only the known `[PLUGIN_TIMINGS]` / >500 kB chunk
  warnings). `Select-String dist/assets/*.js` for `__eventlyScan`,
  `basic-ssl`, `certificate.check`, `node:assert`: 0 matches.
- `node src/utils/certificate.check.js`: `certificate.js self-check passed`
  (round-trip; one changed character in the middle/end of the base64 part and
  in the checksum → `tampered`; ticket payload → `unrecognised`; empty,
  `EVCT2`, 1025 chars, forged cid with a valid checksum → rejected; Hindi
  `अनन्या कृष्णमूर्ति वेंकटरमन सुब्रमण्यम` and `'🎉'.repeat(30)` names ≤40 code points,
  ≤60 bytes, prefix of the input, no lone surrogates, emoji → exactly 15;
  same input with a different `issuedAt` → same cid, different payload).
- Ticket regression one-liner: `ticket ok function function`.
- Smoke run on the dev server (isolated browser context): logged-out /verify
  shows "Integrity check passed"; Add → `/login/student` → sign in → back on
  the same URL with the hash; import → "In your passport", 1 stored entry;
  /passport lists it with summary 1 / Tech · 1. As organiser with a seeded
  check-in: Issue certificate opens the modal, link equals
  `origin + '/verify#c=' + stored payload`; "Issue to all checked-in" twice →
  still 1 record, same cid and payload, note "Issued 0 new certificates. 1
  already issued."; the same link shows "Confirmed by issuer's check-in
  record" with no passport button. No console errors or warnings.

**Still open.** No sync, revoke or edit; the deployed host's handling of
direct `/verify` loads can't be checked from this repo (see
`docs/certificates.md`, "Deep links on the deployed site").
**Review fixes (iteration 2).**
- "Confirmed" now also requires the link's payload to equal the payload this
  device issued (`getIssuedCertificate(...)?.payload === payload.trim()`). The
  salt is public, so an edited name/title/check-in time with a recomputed
  checksum kept the same cid and used to show as Confirmed.
- `decodeCertificate` rejects `etitle`, `name`, `ecat`, `by` beyond the 40/60
  cap (`clip(s) === s.trim()`), so a minted payload can't overflow the card.
- The issued store drops entries whose `cid` disagrees with the payload or
  with `certificateId(eventId, ticketCode)` on load.
- `CertificateModal`: `ponytail:` note on QR-only Download PNG; closing the
  full-screen QR returns focus to "Show QR full-screen".
- Evidence: `node src/utils/certificate.check.js` → `certificate.js self-check
  passed` (new asserts: 300-char name with valid cid + checksum → `malformed`;
  a genuine cut ending on a space still decodes). Doc example payload decodes
  `ok: true`. `npm run build` passes (known warnings only). dist grep for
  `__eventlyScan`, `basic-ssl`, `certificate.check`, `node:assert`: 0 matches.

## 14. Organiser plans and Razorpay test payments — 26 October 2026
**Problem.** Every organiser had every feature, and there was no way to pay for
more. The request: Free / Pro / Business plans for organisers, paid through
Razorpay Checkout in test mode, with features unlocking per plan. Activation is
simulated in the browser this phase; server orders and signature checks are
Phase 3.
**Fix.**
- `src/data/plans.js`: the only place prices (paise) and limits live. Free 2
  active events / capacity 100; Pro ₹499 unlimited events / capacity 1,000,
  bulk certificates, CSV export; Business ₹1,999 adds unlimited capacity,
  custom certificate issuer and a Priority badge. "Registrations per event"
  is enforced as event **capacity**: registrations happen on students'
  devices, which never see the organiser's plan.
- `src/utils/subscription.js` (pure) + `subscription.check.js`: expiry,
  effective plan, `applyPayment` (no proration, dedupe by payment id),
  active-event rule (not cancelled and the day hasn't ended), storage
  sanitising, unlock list. `src/utils/csv.js`: CSV with formula-injection
  guard and a UTF-8 BOM.
- `SubscriptionContext.jsx`: `evently-subscriptions`, one record per
  organiser email, expiry on load + focus/visibilitychange, and the single
  gating hook `usePlan()` → `{ plan, expiresAt, isActive, can, limit }`.
  `setIssuerName` re-checks the entitlement at the action. Demo activations
  that aren't an upgrade are refused, so a double click can't record two.
- `src/services/payments.js`: `createOrder` (stub) → `loadCheckout` (lazy,
  once, retry after a failed load) → `openCheckout` → `verifyPayment` (stub),
  with TODO(Phase 3) blocks giving the exact server contract. Key modes: none
  → "Demo activate (no payment)"; `rzp_test_` → Checkout; anything else →
  "Test mode only", Checkout never loaded. Single-flight guard + page
  `busyRef` + `settled` flag.
- `/pricing` (public): cards, comparison table, current plan, Test mode
  badge, success modal listing what was unlocked. Logged out → organiser
  login → back to `/pricing` (router state, same-origin only, same as
  StudentLogin). Students see "Plans are for organisers".
- Gates: OrgCreateEvent (3rd active event, capacity), OrgManageEvent (bulk
  issue, two CSV exports, issuer field, re-opening an event in Settings),
  Priority badge on Events, Landing, EventDetail and the dashboard. Locked
  features stay visible with a lock and an "Upgrade to …" link. Nothing is
  deleted or hidden on expiry.
- Settings → Billing (organisers only): plan, expiry, cancel at period end /
  keep plan, payment history with Test mode / Demo badges, trust note.
- `.env.example` (empty `VITE_RAZORPAY_KEY_ID=`), `!.env.example` in
  `.gitignore`. Docs: `docs/plans-and-payments.md`.
**Evidence (implementation step).**
- `npm run build`: passes (known >500 kB chunk warning only).
  `node src/utils/subscription.check.js` → `subscription.js self-check
  passed`; `node src/utils/certificate.check.js` → passed.
- dist grep for `key_secret`, `KEY_SECRET`, `rzp_live_`, `__eventlyScan`,
  `subscription.check`, `certificate.check`, `node:assert`, `basic-ssl`: 0
  matches; `rzp_test_[A-Za-z0-9]{6,}`: 0 matches. `.env` / `.env.local` /
  `.env.production.local` ignored, `.env.example` not ignored.
- No key in `.env` / `.env.local` (neither file exists), so **no real
  Razorpay Checkout run was done**.
- Browser, :8443 (no key), isolated context, Soham Sahu: `/pricing` logged
  out → Upgrade → organiser login → back on `/pricing`, Free marked current.
  Capacity 150 rejected with "Upgrade to Pro". With 2 future events a valid
  3rd publish is blocked (still 2 stored). Bulk issue → Pro prompt, 0
  certificates; Export CSV → prompt, no download. Demo activate Pro
  (double-clicked) → 1 payment, modal lists unlimited events, 1,000
  capacity, bulk, CSV, Demo badge. Then the 3rd event (capacity 150)
  publishes; both CSVs download with the right headers and
  `=HYPERLINK(...)` exported as `'=HYPERLINK(...)`; bulk issues 2.
  Business → new 30-day period, ₹1,999 recorded; issuer saved; a newly
  issued certificate has `by: "CS and Engineering Club"`, earlier ones keep
  "Soham Sahu"; Priority badge on 3 events in /events and the dashboard.
  Billing lists both payments; Cancel at period end survives reload.
  `expiresAt` set to yesterday + reload → "expired … You're on Free",
  status `expired`, 2 payments, 3 events, 3 certificates kept; create
  blocked again, bulk / CSV / issuer locked, `/pricing` marks Free, no
  Priority badges. No console errors or warnings.
- :8444 with `rzp_live_x`: "Test mode only" alert, both buttons disabled,
  no `checkout.razorpay.com` request. :8444 with `rzp_test_stubonly` and a
  stubbed `window.Razorpay`: double click → 1 constructor call, options
  49900 / INR / Evently / "Pro plan, 30 days" / prefill / notes
  `{ plan: 'pro', email }` / theme `#5250f3` / no `order_id`; dismiss →
  "Checkout closed", Free; `payment.failed` then dismiss → failure message,
  storage `[]`; handler called twice → 1 payment `mode: 'test'`, Test mode
  badge. Offline → "Couldn't load Razorpay Checkout…", script tag removed,
  button re-enabled (the only console error is that offline load). Student:
  "Plans are for organisers", buttons disabled, no Billing card.
- Screenshots: the browser tool refuses to write files in this workspace,
  so they were captured with the installed Chrome (headless, over the
  DevTools protocol) against :8444 with a stubbed `window.Razorpay`:
  pricing, locked bulk certificates, capacity limit, upgrade success and
  billing, in `.agents/tasks/plans/screenshots/`. No real Checkout image.
**Review fixes (same day).**
- `startCheckout` now catches a `createOrder` rejection
  (`{ status: 'order-failed' }`, "Couldn't start the payment…" on
  `/pricing`) and a `verifyPayment` rejection (`{ status: 'unverified' }`),
  so Phase 3 only replaces the two stub bodies. The TODOs and the docs say
  `createOrder` throws on non-2xx and `verifyPayment` returns `{ ok: false }`
  on 400.
- The Business "Issuer on certificates" field now starts with the saved
  issuer or the organiser's name, which is what certificates actually use,
  instead of the club name.
- Re-checked on :8444 (`rzp_test_stubonly`, stubbed Checkout): a handler
  response with a bad payment id shows "Payment couldn't be confirmed…" and
  stores nothing; a `pay_…` response activates Business (1 payment, mode
  `test`); the issuer field then reads "Soham Sahu" for a session whose
  club is "CS and Engineering Club". No console errors or warnings. The
  `order-failed` branch was not triggered in a browser, because the Phase 2
  `createOrder` stub cannot fail.
**Still open.** Real Checkout with a real test key (needs a key in
`.env.local`; may need the Phase 3 `createOrder` if Checkout insists on an
`order_id`); server order creation, signature verification and server-held
subscriptions (Phase 3); direct loads of `/pricing` on the deployed host
(see `docs/certificates.md`, "Deep links on the deployed site").
