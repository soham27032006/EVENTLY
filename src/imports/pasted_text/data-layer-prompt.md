# Prompt 05 — Data layer + organizer events (create, edit, delete, publish, status)

Paste into Figma Make as a single message.
Stack constraints unchanged: JavaScript only, plain CSS only, no Tailwind, no
TypeScript. No new dependencies in this task.

---

Build the data layer and the organizer's event management screens. Reuse the existing colour variables, type styles, component classes and dashboard shell. Do not restyle anything already built.

## PART A — The data layer

### The one architectural rule

`src/services/storage.js` becomes the **only** file in the project allowed to contain the string `localStorage`. Move the existing `session.js` logic into it, or make `session.js` delegate to it — either is fine, but there must be exactly one file with that string. No component, page, hook or context reads or writes storage directly; everything goes through `src/services/api.js`. A real Express API replaces `api.js` later and nothing else should have to change.

### Files

```
src/mock/events.js
src/mock/registrations.js
src/mock/checkins.js
src/services/ids.js        prefixed id generator
src/services/delay.js      fake latency + failure simulation
src/services/storage.js    the ONLY file that knows localStorage exists
src/services/api.js        async facade, the future backend swap point
src/lib/validators.js      hand-written validation, no library
src/hooks/useEvents.js
src/hooks/useEvent.js
src/hooks/useRegistrations.js
```

### Record shapes

All timestamps are ISO 8601 **strings**, never Date objects. Relations are ID references, never nested copies. Every record has `id`, `createdAt`, `updatedAt`.

**Event** — id prefix `evt_`

```
id, slug, title, summary, description, coverImageUrl,
category:   'fest' | 'hackathon' | 'workshop' | 'talk' | 'performance' | 'culture'
status:     'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled'
venue:      { name, address, city }
startsAt, endsAt, registrationClosesAt,
capacity, registeredCount, checkedInCount,
organizerId, createdAt, updatedAt
```

`registeredCount` and `checkedInCount` are denormalised counters. `storage.js` recomputes both on every registration and check-in write. A real API would return them too, so keeping them avoids a future shape change.

**Registration** — id prefix `reg_`

```
id, eventId, userId,
attendee: { fullName, email, phone, organization, yearOrDesignation }
ticketCode, qrPayload,
status: 'confirmed' | 'waitlisted' | 'cancelled'
checkedInAt: string | null
createdAt, updatedAt
```

`attendee` is an embedded snapshot on purpose: the registered details must not change if the user later edits their profile. Real ticketing systems do the same.

**CheckIn** — id prefix `chk_`

```
id, eventId, registrationId,
method: 'qr' | 'manual'
scannedByUserId, scannedAt, createdAt, updatedAt
```

The check-in log is a separate collection even though `Registration.checkedInAt` exists, because duplicate-scan detection and the live check-in feed both read the log.

### Response envelopes

Every `api.js` method resolves to one of these. No method ever returns a bare array or object, and no expected failure is thrown — errors resolve as the error envelope so callers can branch without try/catch.

```
list:   { data: [...], meta: { page, limit, total, totalPages } }
single: { data: {...} }
error:  { error: { code, message, field } }
```

Error codes: `NOT_FOUND`, `VALIDATION_ERROR`, `ALREADY_CHECKED_IN`, `EVENT_FULL`, `REGISTRATION_CLOSED`, `UNAUTHORIZED`.

### Storage keys

`evently:v1:events`, `evently:v1:registrations`, `evently:v1:checkins`, `evently:v1:users`, `evently:v1:session`, `evently:v1:seedVersion`.

### Seeding and the date-shift rule

On first load `storage.js` compares `evently:v1:seedVersion` against a `SEED_VERSION` constant in code. If missing or stale, it seeds from the mock modules and stamps the version. Bumping the constant resets every machine cleanly.

Mock dates are anchored to a single constant `SEED_ANCHOR`. During seeding, shift **every** date field forward by the whole-day difference between today and that anchor. This keeps the demo permanently fresh: hardcoded dates go stale and a demo where every event is in the past looks broken. Apply the shift during seeding only, never on reads.

Also expose `api.__resetDemoData()` that clears every `evently:v1:*` key and reseeds, and wire the existing `Reset demo data` button to it.

### Fake latency and failure simulation

`delay.js` exports `sleep()` resolving after a random 250–400ms; every `api.js` method awaits it so loading skeletons get exercised during development. It also holds a module-level failure rate, default 0, with `api.__setFailureRate(0.3)` making roughly 30% of calls resolve with a generic error envelope, so error states are demonstrable.

### api.js surface

Write the future REST endpoint as a comment above each method — this table is the backend handover document.

```
events.list(params)                 GET    /api/events
events.listByOrganizer(id, params)  GET    /api/organizers/:id/events
events.get(idOrSlug)                GET    /api/events/:idOrSlug
events.create(body)                 POST   /api/events
events.update(id, body)             PATCH  /api/events/:id
events.remove(id)                   DELETE /api/events/:id
events.setStatus(id, status)        PATCH  /api/events/:id/status
registrations.listByEvent(id, p)    GET    /api/events/:id/registrations
registrations.listByUser(id, p)     GET    /api/users/:id/registrations
analytics.organizer(organizerId)    GET    /api/analytics/organizer
```

Behaviour rules:

- `events.list` supports `q` (case-insensitive match on title and summary), `category`, `status`, `page`, `limit` (default 12), sorted by `startsAt` ascending. Public listings must **never** include `draft` or `cancelled` events.
- `events.listByOrganizer` returns every status, including drafts, because the organizer owns them.
- `events.get` accepts an id or a slug.
- `events.create` generates the id and derives `slug` from the title as lowercase words joined by hyphens, appending a short suffix if that slug already exists. New events always start as `draft`, whatever the caller sends.
- `events.setStatus` enforces legal transitions and returns `VALIDATION_ERROR` for anything else: `draft → published`, `published → ongoing | cancelled`, `ongoing → completed`, and `published → draft` only while `registeredCount` is 0. `completed` and `cancelled` are terminal.
- `events.remove` refuses with `VALIDATION_ERROR` if the event has any non-cancelled registration; the message must say to cancel the event instead. Only drafts and empty events can be hard-deleted. Silently destroying attendee records is the kind of thing that looks fine in a demo and is indefensible in review.
- `analytics.organizer` returns `{ totalEvents, publishedCount, totalRegistrations, checkedInCount, upcoming: [...], registrationTrend: [{ date, count }] }` where the trend covers the last 14 days.

### Validation, without a library

`src/lib/validators.js` exports `validateEvent(body)` returning `{ valid, errors }` where `errors` maps field names to messages. Rules:

- `title` required, 3 to 80 characters.
- `summary` required, up to 160 characters.
- `category` must be one of the six allowed values.
- `startsAt` required and must be in the future for a new event.
- `endsAt` required and must be after `startsAt`.
- `registrationClosesAt` required and must be at or before `startsAt`.
- `capacity` required, an integer between 1 and 5000.
- `venue.name` required.

Reuse these same functions for inline field validation in the form, so the rules exist in exactly one place.

### Seed content

Deliberately cover every state, because seed data that only shows the happy path means the empty, full and closed states are never tested until the week of submission.

**8 events** across all six categories, owned by the two seeded organizers:

1. A large `published` fest starting in ~3 days, roughly half full.
2. A `published` hackathon starting in ~8 days, at exactly 100% capacity.
3. A `published` workshop starting in ~10 days whose `registrationClosesAt` is already past.
4. A `published` talk starting in ~14 days, nearly empty.
5. A `draft` event, which must never appear in public listings.
6. A `cancelled` event.
7. and 8. Two `completed` events in the recent past with real attendance.

**~40 registrations** unevenly distributed. Include at least one `waitlisted` and one `cancelled`. On the two completed events, most registrations have `checkedInAt` set and a matching CheckIn record; leave a few unchecked so the missed-attendance state exists.

Event times must be plausible: a workshop at 10:00, a talk at 16:30, a performance at 19:00. Nothing at 01:30.

## PART B — Organizer dashboard home at `/dashboard`

Replace the placeholder empty state. Layout top to bottom inside the existing shell:

1. **Page header**: title `Dashboard`, supporting line `Your events at a glance.`, and a lime `Create event` button in the action slot.

2. **Stat row**, four compact cards in one row, stacking to two-by-two under 900px. Each card: a small `--ink-3` uppercase label, then a large number in the condensed display face. Cards are `Total events`, `Published`, `Registrations`, `Checked in`. Exactly one number is lime — `Registrations` — and the rest are `--ink-1`. Where a value is genuinely zero, render an em dash rather than `0`.

3. **Registrations over time**, a card with the heading `Registrations · last 14 days`. Draw the chart in plain CSS with no charting library: a row of 14 vertical bars, each a div whose height is a percentage of the largest day, lime fill, 4px rounded tops, a hairline baseline, and the first and last date labelled in `--ink-3` beneath. On hover a bar shows a small tooltip with its date and count. If every day is zero, show a flat baseline with the line `No registrations yet` instead of empty bars.

4. **Upcoming events**, a card listing the next three events by date. Each row: a date block, the title, a meta line of category and venue, a capacity meter, and a status pill. Empty state if none.

5. **Recent activity**, a card listing the ten most recent registrations and check-ins merged and sorted newest first. Each row: a one-line sentence such as `Rohit Menon registered for Build Night`, plus a relative timestamp like `2h ago` in `--ink-3`.

Every card has a loading skeleton and an error state. Test the error path with `api.__setFailureRate(0.3)`.

## PART C — My Events at `/dashboard/events`

1. **Page header**: title `My Events`, supporting line showing the count, lime `Create event` button in the action slot.

2. **Toolbar**: a search input filtering by title, and a status filter as a row of chips — `All`, `Draft`, `Published`, `Ongoing`, `Completed`, `Cancelled` — each with its count in brackets. `All` starts active.

3. **Event rows**, a vertical list of wide low cards on `--surface`, not a grid of tall cards; an organizer scans this list, and rows scan faster. Each row, left to right:
   - A small cover thumbnail, 72×56, rounded 8px.
   - A stacked group: the title in `--ink-1` weight 600, then a meta line with the date, time and venue.
   - A capacity meter: a thin 4px track with a lime fill, and beneath it `147 / 300 registered` in `--ink-3`. When the fill passes 90% the bar turns amber, and at 100% it reads `Full`.
   - A status pill: lime for `Published`, amber for `Draft` and `Ongoing`, grey for `Completed`, red for `Cancelled`. Pills are dark chips with coloured text and a coloured border at 30% opacity, never solid fills.
   - An actions button, a vertical-ellipsis icon, opening a menu on `--raised`: `Edit`, `View public page`, then a status action, then `Delete` in red at the bottom, separated by a hairline.

4. **Status actions in the menu** reflect the legal transitions and nothing else. A draft offers `Publish`. A published event offers `Mark as ongoing` and `Cancel event`, plus `Move back to draft` only while it has no registrations. An ongoing event offers `Mark as completed`. Completed and cancelled events offer no status action. Never show an action that the API will reject.

5. **Publish confirmation**: publishing opens a dialog summarising what is about to become public — title, date, capacity, registration close date — with `Cancel` and a lime `Publish event`. On success show a toast and move the row into the Published filter.

6. **Delete**: opens a destructive confirmation dialog naming the event and stating the action cannot be undone, with a red confirm button. If the API refuses because registrations exist, show the returned message in the dialog and offer `Cancel event instead` as the alternative action.

7. **States**: a skeleton list of three rows while loading; an empty state when the organizer has no events; a different empty state when a filter matches nothing, offering `Clear filters`; an error state with a `Try again` button.

## PART D — Create and edit event

Routes `/dashboard/events/new` and `/dashboard/events/:id/edit`, both using the same form component.

A three-step wizard. Three, not five: agenda and speakers are not needed for this milestone and every extra step is another thing to debug.

- **Stepper** at the top showing `Basics`, `Schedule & venue`, `Review`. Completed steps show a lime check, the current step is lime, future steps are `--ink-3`. Steps are clickable backwards, never forwards past an invalid step.
- **Step 1 Basics**: title, category select, summary with a live character counter out of 160, description textarea, and a cover image field. The cover field accepts a URL and shows a live preview; if the URL is empty the preview shows the dark surface fallback. No file upload.
- **Step 2 Schedule & venue**: start date and time, end date and time, registration closing date and time, capacity, venue name, address, city. Show a live helper line under the dates reading the computed duration, for example `Duration: 5h`.
- **Step 3 Review**: a read-only summary of every field grouped under small headings, with an `Edit` link beside each group jumping back to that step. Two actions at the bottom: a ghost `Save as draft` and a lime `Publish event`.
- **Validation** runs on blur per field and again on step change, using `validators.js`. Errors appear beneath the field in red, and the step cannot advance while any field on it is invalid. The first invalid field receives focus.
- **Unsaved changes guard**: navigating away with unsaved edits opens a confirmation dialog.
- **Edit mode** loads the event, prefills every field, replaces the actions with `Save changes`, and keeps the current status rather than resetting it to draft. Editing a published event shows a small amber notice reading `This event is live. Changes are visible immediately.`
- On success, return to `/dashboard/events` and show a toast.

Build a minimal toast yourself — a fixed bottom-right stack, `--raised` background, auto-dismissing after 4 seconds, dismissible, with an `aria-live="polite"` region. No toast library.

## Accessibility

Every input has a real `<label>`. Errors are linked with `aria-describedby` and the field carries `aria-invalid`. The stepper is a list with `aria-current="step"`. Menus and dialogs trap focus, close on Escape, and return focus to their trigger. Destructive confirm buttons are reachable by keyboard and never focused by default. Capacity meters expose `role="progressbar"` with min, max and current values. Status is never communicated by colour alone — every pill has a text label.

## Verify before reporting

- Creating an event lands it in the Draft filter with status `draft`.
- Publishing it moves it to Published and it now appears on the public landing page.
- The seeded draft and cancelled events never appear in public listings.
- Deleting an event that has registrations is refused with the explanatory message.
- Deleting an empty draft succeeds.
- A published event with registrations does not offer `Move back to draft`.
- The 14-day chart renders bars from seeded data and a flat baseline when empty.
- Every counter matches reality: each event's `registeredCount` equals its number of non-cancelled registrations.
- Check 1280px, 768px and 375px.

## Report back

1. Every file created or changed.
2. The result of searching `src/` for `localStorage`: it must appear in `storage.js` only. List any other file containing it.
3. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no new dependency was added.
4. The verification results from the list above, one line each.
5. Any item you could not implement, and why.
