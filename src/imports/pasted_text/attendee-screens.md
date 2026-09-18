# Prompt 07 — Attendee spine: browse, event detail, register, ticket

Paste into Figma Make as a single message.
Stack constraints unchanged: JavaScript only, plain CSS only, no Tailwind, no
TypeScript. No new dependencies — `qrcode.react` from the previous task is reused.

---

Build the four public attendee screens that turn a visitor into a checked-in attendee. Reuse the existing colour variables, type styles, component classes, navbar, footer, toast and dialog. Do not restyle anything already built.

These four screens are one chain: browse finds an event, detail sells it, register creates the record, and the ticket carries the QR that the organizer's scanner already reads. After this task the full loop is demonstrable end to end.

## Routes

```
/events                     Browse events
/events/:slug               Event detail
/events/:slug/register      Register
/tickets/:registrationId    My ticket
```

## api.js additions

```
registrations.create(eventId, body)   POST /api/events/:id/registrations
registrations.listByUser(userId, p)   GET  /api/users/:id/registrations   (exists, reuse)
```

`registrations.create` validates in this order and returns the matching error envelope on the first failure:

1. `REGISTRATION_CLOSED` if `registrationClosesAt` has passed, or if the event status is not `published`. This is a hard rejection.
2. `VALIDATION_ERROR` if the body fails `validateRegistration`.
3. If the event is at capacity it still **creates** the record, with `status: 'waitlisted'` rather than refusing. Only a closed window is a hard no. This keeps the waitlist state reachable in the demo instead of being a code path nobody ever sees.
4. Otherwise `status: 'confirmed'`.

It also rejects with `VALIDATION_ERROR` if the same user already has a non-cancelled registration for the event, with a message pointing at the existing ticket.

On success it generates:

- `ticketCode` as four uppercase letters derived from the event title, then the two-digit year, then a hyphen, then six uppercase hex characters from the id. Example `AFTE26-4D9E22`.
- `qrPayload` as `evently://checkin?r=<registrationId>&e=<eventId>`, matching exactly what the scanner already parses.

Then it recomputes `registeredCount`.

Add `validateRegistration(body)` to `src/lib/validators.js`, returning `{ valid, errors }`:

- `fullName` required, 2 to 60 characters.
- `email` required and must contain a single `@` with a dot in the domain part. Keep the check simple and readable rather than a clever regex.
- `phone` required, 10 to 15 digits after stripping spaces, hyphens and a leading `+`.
- `organization` required.
- `yearOrDesignation` required.
- `termsAccepted` must be true.

## PART A — Browse events at `/events`

1. **Page header** inside the public layout: title `All events` in the condensed display face, supporting line showing the result count.

2. **Filter bar**: a search input with a magnifier and placeholder `Search events...`, a category chip row identical to the landing page, and a sort select offering `Soonest first` and `Recently added`. Default is soonest first.

3. **Results grid**, three columns on desktop, two on tablet, one on mobile. Each card reuses the existing full-bleed cover treatment: the photograph fills the card, a gradient scrim sits over it, and the badge, title, date row and venue row sit on top. Cards link to the detail page.

4. **Only `published` events appear here.** Drafts and cancelled events must never be listed. Past events are excluded from the default view; add a small quiet toggle reading `Include past events` that includes `completed` ones, rendered dimmed with a grey `Completed` pill.

5. **Pagination**, 12 per page, matching the attendees table pattern.

6. **States**: a skeleton grid of six cards while loading; an empty state when filters match nothing offering `Clear filters`; an error state with `Try again`.

## PART B — Event detail at `/events/:slug`

This is the shareable public page, so it must read well to someone who arrives from a link with no context.

Two-column layout on desktop, roughly 62/38, single column on mobile.

**Above both columns**, a full-width hero: the cover photograph at 16/6 aspect with the standard scrim, the category badge and the event title in the condensed display face overlaid at the bottom left, and the status pill at the top right when the status is anything other than `published`.

**Left column**, in order:

1. **Meta list**, one row per item with a small line icon: full date and time range, duration, venue name with address and city, and the organizer name.
2. **About this event**: the summary in `--ink-1` at a slightly larger size, then the description in `--ink-2`. Preserve paragraph breaks from the stored text; do not render raw markdown syntax.
3. **Share row**: a `Copy link` button that writes the current URL to the clipboard and confirms with a toast, plus a `Add to calendar` button described in Part D.

**Right column**, a card that becomes sticky below the navbar on desktop:

1. **Capacity meter**: a thin lime track with the label `147 of 300 spots filled`, amber above 90%, and the word `Full` at 100%.
2. **Registration deadline** line reading `Registration closes in 3 days` while open, or `Registration closed on 10 Oct` in amber once past.
3. **The primary action**, whose label and state depend entirely on the event and the viewer. Get this right; it is the whole page:
   - Not logged in, registration open: lime `Register` linking to the register page, which itself sends the visitor to `/login` first and returns them afterwards.
   - Logged in as a student with no registration, open: lime `Register`.
   - Already registered: a lime `Registered` pill plus a ghost `View ticket` button linking to the ticket. Never show `Register` twice.
   - At capacity but open: lime `Join waitlist`, with a helper line explaining a spot may open up.
   - Registration closed: a disabled button reading `Registration closed`, with the deadline beneath it.
   - Status `cancelled`: a red notice reading `This event was cancelled` and no action.
   - Status `completed`: a grey notice reading `This event has ended`, plus `View ticket` if they attended.
   - Logged in as an organizer: no register action; instead a ghost `Manage event` button linking to the workspace.
4. **A quiet line** showing the ticket price as `Free` — every event is free, and saying so removes a question rather than leaving the visitor guessing.

**Below both columns**: a `More events` section with three other published event cards, excluding the current one.

**Mobile**: the right-column card's primary action also appears in a sticky bottom bar that becomes visible once the hero scrolls out of view, containing the capacity line on the left and the action button on the right.

**States**: a full skeleton while loading; a not-found state with a link to `/events` when the slug does not resolve.

## PART C — Register at `/events/:slug/register`

A page, not a modal. Registration carries validation, a deadline, a capacity rule and a success state that must be linkable and readable on a phone — all of which a modal makes worse.

1. **Guard**: if nobody is logged in, redirect to `/login` and return here afterwards. If the event is closed, cancelled, or the user already has a registration, redirect to the detail page with an explanatory toast rather than showing a dead form.

2. **Layout**: two columns on desktop, the form on the left at about 60% and an event summary aside on the right, single column on mobile with the summary collapsed above the form.

3. **Summary aside**: the cover thumbnail, title, date and time, venue, and the capacity meter. It stays visible while filling the form so the person can confirm they are registering for the right thing.

4. **Form fields**, each with a real `<label>`: `Full name`, `Email`, `Phone`, `Organization or college`, `Year or designation`. Prefill name and email from the logged-in user, and make clear they are editable. Then a terms checkbox reading `I understand this registration is for a college event and my details will be shared with the organizer.`

5. **Waitlist notice**: when the event is full, show an amber notice above the submit button reading `This event is full. You'll be added to the waitlist and notified if a spot opens.` and change the button label to `Join waitlist`.

6. **Validation** runs on blur per field, and on submit for all fields, using `validateRegistration`. Errors appear beneath the field in red, linked with `aria-describedby`, and the first invalid field receives focus on a failed submit. The submit button shows a spinner and becomes disabled while the request is in flight, so a double click cannot create two registrations.

7. **Success dialog** on completion, not a redirect: a centred dialog with a lime check icon, the heading `You're in`, the event title, the ticket code in monospace, and two actions — a lime `View ticket` and a quiet `Back to event`. Dismissing it goes to the ticket. Showing the code here means the confirmation is useful even if the person closes the tab immediately.

8. **Error handling**: if the API resolves an error envelope, show its message in a red banner above the form and keep every entered value. Never clear a filled form on failure.

## PART D — My ticket at `/tickets/:registrationId`

The gate screen. Assume it is being held up on a phone, in a queue, possibly in the dark, to a volunteer with a laptop webcam. Design for that, not for a desktop viewport.

1. **Guard**: only the owning user, or an organizer of that event, may view it. Anyone else sees a not-found state. If the id does not resolve, show a `Ticket not found` state with a link to `/events`.

2. **Layout**: one centred column, max width 420px, so the desktop view is simply the phone view centred. No two-column variant.

3. **Ticket card**, a `--surface` card with 16px radius and a `--line-subtle` border, laid out top to bottom:

   - **Header band**: the organizer name small and uppercase in `--ink-3`, then the event title in the condensed display face. When the ticket has been checked in this band becomes a lime fill with near-black text — the single clearest signal that the ticket is used.
   - **Status pill**, prominent, directly under the header. This is **one** pill showing one state, not two separate pills for registration and check-in. The states are `Registered`, `Waitlisted`, `Checked in`, `Cancelled`, and `Attended` once the event is completed and the person checked in. Two pills side by side is what makes people ask which one is the real status.
   - **The QR block**, the largest element on the screen, roughly half the card height. A **solid white** box with at least 20px of white padding, containing the QR rendered as **SVG** from `registration.qrPayload` at about 220px. The white box is not a styling slip: a dark or tinted QR is unreliable under a webcam, and this is the one place the dark theme yields to hardware.
   - **The ticket code** beneath the QR in the monospace face, large enough to read aloud, with a tap-to-copy button. If the camera fails, a volunteer types this, so it must be legible not decorative.
   - **A dashed divider** with a small semicircular notch bitten out of each edge, giving the card a torn-stub silhouette. This is one CSS gradient and two circles; keep it to that.
   - **Detail rows** below the divider, each with a small icon: attendee name, date and time, venue with address, and the organizer contact email.
   - **Check-in stamp**: once checked in, add a line reading `Checked in at 9:12 AM` in lime beneath the status pill.

4. **Actions**, beneath the card:
   - **`Add to calendar`** generating a `.ics` file in the browser with no library: `BEGIN:VCALENDAR` through `END:VCALENDAR`, `VEVENT` with `UID`, `DTSTAMP`, `DTSTART`, `DTEND`, `SUMMARY`, `LOCATION` and `DESCRIPTION`, timestamps in UTC basic format `YYYYMMDDTHHMMSSZ`, downloaded as `<event-slug>.ics` via a Blob. Fold newlines and escape commas and semicolons in text fields.
   - **`Save as image`** is out of scope for this task; do not add it.
   - **`Cancel registration`** as a quiet red text button at the very bottom, behind a confirmation dialog naming the event and stating it cannot be undone. It must not sit next to the primary actions and must not look like an ordinary link — this is the one destructive action on the screen. Hide it entirely once the ticket is checked in or the event has ended.

5. **Live update**: subscribe to the storage change stream added in the previous task so that when the organizer scans this ticket in another tab, the header band turns lime, the pill flips to `Checked in`, and the timestamp appears — without a refresh. This is the moment the demo is built around, so make the transition visible: a short 200ms fade, suppressed under `prefers-reduced-motion`, and an `aria-live="polite"` announcement.

6. **Brightness hint**: when the ticket is not yet checked in, show a small `--ink-3` line under the QR reading `Turn up your screen brightness at the gate.` Small, practical, and the kind of detail that reads as designed by someone who has stood at a gate.

## Accessibility

Every form field has a real `<label>` and errors are linked with `aria-describedby` plus `aria-invalid`. The success dialog and every confirmation dialog trap focus, close on Escape and return focus to their trigger. The QR SVG has an accessible name including the ticket code. The status pill conveys state as text, never colour alone. The sticky mobile action bar does not overlap the last focusable element. The capacity meter uses `role="progressbar"` with min, max and current values. Copy buttons confirm through a toast and an `aria-live` region, not only a colour change.

## Verify before reporting

- Browsing `/events` lists only published events; the seeded draft and cancelled events never appear.
- Registering for the half-full fest creates a `confirmed` registration and increments the organizer's counter.
- Registering for the 100%-full hackathon creates a `waitlisted` registration and the page said so before submitting.
- Registering for the closed-registration workshop is refused, and the detail page showed a disabled button beforehand.
- Registering twice for the same event is refused with a message pointing at the existing ticket.
- The ticket page renders a scannable QR, and scanning it in the organizer's check-in tab succeeds.
- With the ticket open in one tab and check-in in another, scanning flips the ticket to `Checked in` live.
- `Add to calendar` downloads a `.ics` that opens in a calendar app with the correct title, time and venue.
- Cancelling a registration decrements the organizer's counter and the ticket shows `Cancelled`.
- Opening another user's ticket URL shows not-found.
- Check 1280px, 768px and 375px. The ticket must be comfortable to hold up on a phone.

## Report back

1. Every file created or changed.
2. The result of searching `src/` for `localStorage`: it must appear in `storage.js` only.
3. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no new dependency was added.
4. The verification results from the list above, one line each.
5. Any item you could not implement, and why.
