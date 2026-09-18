# Prompt 06 — Event workspace: attendees, search/filter, QR check-in

Paste into Figma Make as a single message.
Stack constraints unchanged: JavaScript only, plain CSS only, no Tailwind, no
TypeScript. Two new dependencies are permitted in this task, listed below.

---

Build the per-event organizer workspace: an overview, the attendee list with search and filtering, and live QR check-in using the device camera. Reuse the existing colour variables, type styles, component classes, dashboard shell, toast and dialog. Do not restyle anything already built.

## Dependencies

Install exactly these two, pinned, and nothing else:

```
qrcode.react   4.2.0    QR generation, renders SVG
html5-qrcode   2.3.8    camera-based QR scanning
```

Render QR codes as **SVG, not canvas**, so they stay sharp when zoomed or printed.

## Why the workspace is per-event, not global

Attendees, check-in and status all belong to one specific event. A global sidebar item named `Attendees` immediately raises the question "for which event?", and the usual fix is bolting an event-picker dropdown on top, which is a worse version of just scoping the route. So these screens live under `/dashboard/events/:id/*` and are reached by clicking a row in My Events.

## Routes and layout

```
/dashboard/events/:id             Overview tab
/dashboard/events/:id/attendees   Attendees tab
/dashboard/events/:id/check-in    Check-in tab
```

All three share an event workspace layout inside the existing dashboard shell:

- A back link reading `← My Events`.
- A header block: the event title in the condensed display face, then a meta line with the date, time and venue, then the status pill. On the right, the same actions menu built in My Events (Edit, View public page, status action, Delete).
- A tab bar beneath the header with `Overview`, `Attendees`, `Check-in`. The active tab is `--ink-1` with a 2px lime underline; inactive tabs are `--ink-2`. Tabs are real links so each is deep-linkable and the browser back button works.
- The event loads once in the layout and is passed to the tabs, so switching tabs does not refetch.
- If the id does not exist, render a not-found state with a link back to My Events.

## api.js additions

```
registrations.get(id)                    GET    /api/registrations/:id
registrations.cancel(id)                 DELETE /api/registrations/:id
checkins.scan({ eventId, code })         POST   /api/events/:id/checkins
checkins.manual({ eventId, registrationId })  POST /api/events/:id/checkins
checkins.undo(checkInId)                 DELETE /api/checkins/:id
checkins.listByEvent(eventId)            GET    /api/events/:id/checkins
analytics.event(eventId)                 GET    /api/events/:id/analytics
```

`checkins.scan` accepts either a full `qrPayload` string of the form `evently://checkin?r=<regId>&e=<eventId>` or a bare `ticketCode` typed by hand. It resolves exactly one of five outcomes, and every one of them is a designed state:

1. **Valid** — writes a CheckIn record, sets `Registration.checkedInAt`, recomputes `checkedInCount`, returns the registration.
2. **Already checked in** — returns `ALREADY_CHECKED_IN` with the original `scannedAt` in the message.
3. **Wrong event** — the ticket resolves but belongs to a different event; return `NOT_FOUND` with a message naming the event it actually belongs to. Guessing is what causes someone to be waved through at the wrong gate.
4. **Cancelled registration** — return `VALIDATION_ERROR` saying the registration was cancelled.
5. **Not found** — no registration matches.

`checkins.undo` removes the CheckIn, clears `checkedInAt`, and recomputes the counter. A gate volunteer will scan the wrong person eventually, and without undo the only fix is resetting the demo.

`analytics.event` returns `{ registeredCount, checkedInCount, capacity, waitlistedCount, cancelledCount, checkInRate, byHour: [{ hour, count }] }`.

## Cross-tab sync

`storage.js` gains a `subscribe(callback)` export that wraps the browser `storage` event and notifies on any `evently:v1:*` change. Components subscribe through a hook, never by attaching a listener themselves — the single-file storage rule still holds.

Use it so the check-in feed and counters update the moment another tab writes a check-in. This costs a few lines and makes the demo look like it has a live websocket.

## PART A — Overview tab

Inside the workspace layout:

1. **Stat row**, four compact cards: `Registered`, `Checked in`, `Capacity`, `Check-in rate`. `Checked in` is the one lime number; the rest are `--ink-1`. Render an em dash rather than `0` where a value is genuinely absent.

2. **Capacity meter**, a wide card: a thin 6px track with a lime fill, the label `147 of 300 spots filled`, and beneath it the remaining count. Amber fill above 90%, and the label reads `Full` at 100%.

3. **Check-ins by hour**, plain CSS bars exactly like the 14-day chart already built. Empty state line `No check-ins yet` when flat.

4. **Registration status breakdown**, a single thin horizontal stacked bar: confirmed in lime, waitlisted in amber, cancelled in `--line-strong`, with a small legend beneath giving each label and count. Not a donut — a stacked bar reads faster at this size.

5. **Quick actions** row: a lime `Open check-in` button linking to the check-in tab, and a ghost `View attendees` button.

## PART B — Attendees tab

1. **Toolbar**, one row, wrapping on mobile:
   - A search input with a magnifier, placeholder `Search name, email or code`. Debounce input by 250ms. Matching is case-insensitive across `attendee.fullName`, `attendee.email` and `ticketCode`.
   - A status filter as chips: `All`, `Confirmed`, `Waitlisted`, `Cancelled`, each with its count in brackets.
   - A check-in filter as chips: `All`, `Checked in`, `Not checked in`.
   - On the right, a ghost `Export CSV` button.

2. **Table** on `--surface` with a `--line-subtle` header row and hairline row dividers. Columns:
   - `Attendee` — name in `--ink-1` weight 600 with the email in `--ink-3` beneath.
   - `Code` — the ticket code in the monospace face.
   - `Registered` — a relative date such as `3d ago`, with the exact date in a `title` attribute.
   - `Status` — a status pill.
   - `Check-in` — either a lime `Checked in` pill with the time beneath it, or a grey em dash.
   - Actions — a vertical-ellipsis menu: `View details`, then `Check in manually` or `Undo check-in`, then `Cancel registration` in red.

   Sort by clicking the `Attendee`, `Registered` or `Check-in` headers, ascending then descending, with a small caret showing the active sort. Default sort is newest registration first.

3. **Pagination** beneath the table, 20 rows per page, showing `Showing 1–20 of 147` on the left and page controls on the right. Hide the controls entirely when there is only one page.

4. **Attendee detail drawer**, sliding in from the right at 420px wide over a dimmed backdrop, closing on backdrop click and on Escape. It contains:
   - The attendee name, email, phone, organization and year.
   - The ticket code in monospace with a tap-to-copy button.
   - **The ticket QR rendered as SVG**, about 180px, inside a solid white box with at least 16px of white padding around it. The white box is deliberate and is not a styling slip: a dark or tinted QR is unreliable under a webcam, so the QR panel is the one place the dark theme yields to hardware.
   - The registration status and the check-in state with its timestamp.
   - Actions at the bottom: `Check in manually` or `Undo check-in`, and `Cancel registration` in red behind a confirmation dialog.

   The QR here exists so check-in is testable before the student ticket page is built: open the drawer on a phone, or on a second screen, and scan it.

5. **CSV export** builds the file in the browser with no library. Columns: name, email, phone, organization, year, ticket code, status, registered at, checked in at. Values containing a comma, quote or newline are wrapped in double quotes with internal quotes doubled — skipping this is the standard way an export looks fine until one attendee writes `Sharma, Ananya`. Filename `<event-slug>-attendees.csv`. The export respects the active search and filters, and the button is disabled with an explanatory tooltip when the filtered set is empty.

6. **States**: a skeleton of five rows while loading; an empty state when the event has no registrations at all, explaining that registrations appear here once people sign up; a different empty state when filters match nothing, offering `Clear filters`; an error state with `Try again`.

## PART C — Check-in tab

This is the demo centrepiece: a ticket on a phone, held to a laptop webcam, and the status flipping in real time.

**Layout**: two columns on desktop, roughly 60/40, stacking on mobile with the scanner first.

### Left column — the scanner

1. **Camera view**, a `--raised` panel with 16px radius and a 4:3 aspect ratio containing the `html5-qrcode` video feed. Draw a scanning frame overlay: four lime corner brackets inset from the edges, plus a lime horizontal line that animates slowly up and down inside the frame. Suppress the animation under `prefers-reduced-motion`.

2. **Camera permission states**, all three designed:
   - Before permission: a centred prompt with a camera icon, the line `Camera access needed to scan tickets`, and a lime `Start scanning` button. Never request the camera on page load; ask on the button press so the demo is never blocked by a permission dialog appearing at the wrong moment.
   - Denied: an explanatory panel telling the user to allow camera access in the browser address bar, plus a note that manual entry still works below.
   - No camera found or start failed: the same panel with the actual error message and a `Try again` button.

3. **Camera selector**: if `html5-qrcode` reports more than one camera, show a small select above the view. Default to the rear camera on mobile.

4. **A `Pause` / `Resume` toggle** and a `Stop` button beneath the view. Always stop the camera stream on unmount; a leaked stream leaves the laptop camera light on after navigation and looks broken.

5. **Manual code entry**, directly under the scanner, not hidden behind a toggle. A labelled input reading `Enter ticket code` with a lime `Check in` button, accepting a typed `ticketCode` case-insensitively. Test this before presenting: if the room is dark or the camera fails, this is what saves the demo.

6. **Scan result card**, appearing above the scanner and replacing the previous result. Five variants, each with an icon, a heading and a body:
   - **Valid** — lime border and lime-tinted background, a check icon, the attendee name large, the email and ticket code beneath, and an `Undo` text button.
   - **Already checked in** — amber, a clock icon, the attendee name, and the line `Already checked in at 9:12 AM`.
   - **Wrong event** — red, a warning icon, and the line `This ticket is for <other event name>`.
   - **Cancelled** — red, and the line `This registration was cancelled`.
   - **Not found** — red, a question icon, and the line `No ticket matches this code`, echoing the scanned value in monospace.

   The card enters with a short scale-and-fade under 200ms, disabled under reduced motion, and carries `role="status"` with `aria-live="assertive"` so the outcome is announced.

7. **Audible feedback**, generated with the Web Audio API, no files and no library: a short high tone for a valid scan and a lower double tone for any failure. A person working a gate is looking at the queue, not the screen. Provide a mute toggle that persists for the session.

8. **Duplicate-scan guard**: after any scan, ignore the same decoded value for 3 seconds. Without this the camera fires the same payload dozens of times a second and the feed fills with noise.

### Right column — live progress

1. **Check-in counter**, large: `47 / 147` with `checked in` beneath it, the first number lime in the condensed display face. Animate the number when it increments by counting up over roughly 400ms using `requestAnimationFrame`, no animation library, and skip the animation under reduced motion.

2. **Progress bar** beneath it showing the check-in rate as a percentage, with the percentage labelled.

3. **Live feed**, a scrollable list capped at the most recent 25 entries, newest first. Each row: the attendee initial in a small circular avatar, the name, the time in `--ink-3`, and a small method label reading `QR` or `Manual`. New rows fade in at the top. Empty state line `Scans will appear here`.

4. A quiet `Recent check-ins` link to the attendees tab pre-filtered to `Checked in`.

The counter, progress bar and feed all update from the cross-tab subscription as well as from local scans, so a check-in written in another tab appears here immediately.

## Accessibility

Tabs use `role="tablist"` semantics with keyboard arrow navigation, or plain links with `aria-current="page"` — pick one and be consistent. The table uses real `<table>` markup with `<th scope="col">` and sortable headers as buttons carrying `aria-sort`. The drawer traps focus, closes on Escape and returns focus to its trigger. The QR SVG has an accessible name describing the ticket code. Every status is conveyed by text as well as colour. Manual entry and the scanner are both fully keyboard operable. The mute toggle is a labelled switch.

## Verify before reporting

- Scanning a valid seeded ticket QR flips the counter and adds a feed row.
- Scanning the same ticket again returns `Already checked in` with the original time.
- Scanning a ticket that belongs to another event names that event.
- Scanning a random QR returns `Not found` and echoes the scanned value.
- Typing a valid ticket code manually checks the attendee in.
- `Undo` on a valid result decrements the counter and removes the check-in.
- Opening the check-in tab in two browser tabs: a scan in one updates the counter in the other.
- Navigating away stops the camera and the camera light turns off.
- Searching `Sharma, Ananya` style names and exporting CSV produces a file that opens correctly with the comma intact.
- Filters and search both narrow the export.
- Check 1280px, 768px and 375px. The scanner and the drawer must be usable on a phone.

## Report back

1. Every file created or changed, and the exact dependency versions installed.
2. The result of searching `src/` for `localStorage`: it must appear in `storage.js` only.
3. The result of searching `src/` for `addEventListener('storage'`: it must appear in `storage.js` only.
4. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no dependency beyond the two listed was added.
5. The verification results from the list above, one line each.
6. Any item you could not implement, and why.
