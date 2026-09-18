# Prompt 08 — Student side: Dashboard, My Registrations, My Activity

Paste into Figma Make as a single message.
Stack constraints unchanged: JavaScript only, plain CSS only, no Tailwind, no
TypeScript. No new dependencies.

---

Build the three student dashboard pages. Reuse the existing colour variables, type styles, component classes, dashboard shell, page header, toast and dialog. Do not restyle anything already built.

## How the three pages divide, and why

They must not overlap, or the sidebar becomes three routes showing the same list:

- **Dashboard** answers one question: what is next, where, and where is my QR. Nothing else.
- **My Registrations** is the complete list of events this student signed up for, upcoming and past, with each row's status.
- **My Activity** is only what they actually attended, plus hours logged.

The ticket itself is not a sidebar item. It is a detail page reached from a registration row, and a singular nav item cannot point at one of five tickets.

## api.js additions

```
analytics.studentActivity(userId)   GET /api/users/:id/activity
```

Returns:

```
{ data: {
    eventsAttended, hoursLogged, categoriesCount,
    history: [ { registrationId, eventId, title, category, venueName,
                 startsAt, endsAt, hours, attended } ]
} }
```

**The hours rule, written in exactly one place.** `hours` is the whole-hour difference between the event's `endsAt` and `startsAt`, counted **only** when `registration.checkedInAt` is not null. A registration with no check-in contributes `0` hours and appears in `history` with `attended: false`. `hoursLogged` is the sum across attended entries only. `categoriesCount` counts distinct categories among attended entries.

Put this rule in `api.js` as a commented function and let every screen read the result. Computing it in three components is how the dashboard, this page and the organizer analytics end up disagreeing, and a reviewer will find that mismatch.

`history` covers events whose `endsAt` is in the past, sorted most recent first.

## PART A — Dashboard at `/dashboard` (student)

Replace the placeholder. There are **no statistic cards on this page**. A student with three registrations does not need counters, and a row of cards reading `0` is the single fastest way to make a working product look broken.

Layout top to bottom:

1. **Page header**: title `Welcome back, <first name>`, supporting line `You have 3 upcoming events.` The number is real and the sentence changes when it is one, and reads `Nothing coming up yet.` when zero.

2. **Next event card**, the dominant element, a wide `--surface` card taller than everything else on the page. This is the 80% use case, so it gets the space.
   - Left side: a neutral category badge, then the event title in the condensed display face at a large size, then three compact meta rows with small icons — the full date and time range, the venue, and the ticket code in the monospace face.
   - Right side, right-aligned: a small `--ink-3` line reading the countdown as `in 3 days`, `tomorrow`, `today` or `starting now`; then the status pill; then a solid lime `Show QR ticket` button linking to the ticket page. This is the only lime-filled button on the screen.
   - When the student has no upcoming registration, replace the whole card with an empty state: heading `Nothing on your calendar`, one grey line, and a lime `Browse events` button.
   - When the next event starts within 2 hours, add a lime left border 3px wide on the card and change the countdown line to the exact time remaining, for example `in 1h 20m`.

3. **Two-column region** below the card, stacking on mobile:
   - **Left, wider**: heading `Upcoming` with the count in brackets and a quiet `View all` link to My Registrations. Beneath it, up to three compact rows separated by hairlines. Each row: a date block, the title, one meta line of venue and category, and a quiet `View ticket` link on the right. Skip the event already shown in the next-event card. Empty state if none remain.
   - **Right, narrower**: one tall thin card headed `Your activity` containing two stacked figures, each a large number in the condensed display face above a small `--ink-3` label — `Events attended` and `Hours logged`. Exactly one of the two numbers is lime. No charts, no donuts, no progress rings in this panel. Where a value is genuinely zero, render an em dash rather than `0`. Beneath them, a quiet `See all activity` link.

4. **One hand-drawn doodle accent only**, a short handwritten line reading `see you there` with a quick underline, placed near the next-event card. Exactly one on this page.

5. **Live update**: subscribe to the storage change stream so that if the student's ticket is scanned in another tab, the status pill on the next-event card flips to `Checked in` without a refresh.

**States**: a skeleton for the next-event card and both columns while loading; an error state with `Try again`.

## PART B — My Registrations at `/dashboard/registrations`

1. **Page header**: title `My Registrations`, supporting line showing the count, and a ghost `Browse events` button in the action slot. Not lime — the primary action on this page is looking at your own tickets, not leaving.

2. **Upcoming / Past toggle**, two chips directly under the header, styled like the category chips. `Upcoming` is selected by default and shows a count on each.

   This toggle exists because a registration whose event has passed has nowhere else to live. Without it a September event sits at the top of the list until December, and the "registered but never showed up" case silently disappears.

3. **Rows**, a vertical list of wide low `--surface` cards, each laid out on one horizontal line:
   - A date block with the day number large above the month small.
   - A stacked group: the event title in `--ink-1` weight 600, then one `--ink-3` meta line combining venue, time and category.
   - The label `Code` in tiny `--ink-3` followed by the ticket code in the monospace face.
   - Two quiet text links, `View event` and `View ticket`.
   - At the far right a status pill: lime for `Registered`, amber for `Waitlisted`, red for `Cancelled`, lime for `Attended`, and amber for `Missed`.

4. **Sorting.** Upcoming sorts soonest first. Past sorts most recent first. Get this right; unsorted rows are the first thing a reviewer notices.

5. **Past rows** render at reduced contrast so the two groups never read as equally urgent, and their status is resolved and explicit: `Attended` when `checkedInAt` is set, `Missed` when the event ended with no check-in, `Cancelled` when cancelled. Showing `Missed` honestly is what makes the activity numbers on the other page add up.

6. **Row actions menu** on the right, a vertical-ellipsis button opening a menu on `--raised`: `View ticket`, `Add to calendar`, then `Cancel registration` in red behind a confirmation dialog. Hide the cancel action on past, cancelled or already-checked-in registrations.

7. **States**: a skeleton of three rows while loading; an empty state for Upcoming with heading `No upcoming events`, one grey line and a lime `Browse events` button; a quieter empty state for Past reading `Nothing here yet`; an error state with `Try again`.

## PART C — My Activity at `/dashboard/activity`

This page is a retrospective, not a report. The student is not checking something, they are looking back. So the numbers are the headline, not the contents of three small cards.

1. **Editorial masthead**, not a card and not a row of statistic cards:
   - A small uppercase `--ink-3` eyebrow reading `YOUR SEMESTER SO FAR`.
   - Beneath it, one two-line headline in the condensed display face at poster scale with tight leading, where the numerals are lime and the words are `--ink-1`: `18 HOURS.` on line one and `6 EVENTS.` on line two. Both values come from `analytics.studentActivity`.
   - To the right, baseline-aligned with the headline, a three-option segmented control reading `All time`, `This year`, `This month`, with `All time` selected by default and styled as a lime-tinted chip. Defaulting to `This month` is what produces a page of zeros for a new account.
   - When both values are zero, replace the headline with `NO EVENTS YET.` and show a lime `Browse events` button. Never render `0 HOURS. 0 EVENTS.` as a masthead.

2. **One quiet line** directly beneath, in `--ink-2`: `Across 4 categories · 1 event missed`. This replaces any additional statistic panels.

3. **Attendance history**, the dominant region. A small uppercase `ATTENDANCE HISTORY` label, then a `--surface` panel of rows separated by hairlines. Each row is one straight horizontal line:
   - A date block, day number above month.
   - The event title in `--ink-1`.
   - One `--ink-3` meta line combining venue and category.
   - Right-aligned, the logged duration in the monospace face, for example `3h`.
   - At the far right a status pill: lime `Attended`, or amber `Missed`.
   - Missed rows render visibly dimmer than attended rows, with no lime anywhere on them and `0h` as the duration.

4. **Filtering** by the segmented control filters `history` by the event's `startsAt` falling inside the selected window, and recomputes the masthead numbers for that window. If a window has no entries, keep the masthead and show an empty state inside the history panel reading `Nothing in this period` with a quiet `Show all time` link.

5. **One hand-drawn doodle accent only**, a short handwritten line reading `keep going` with a quick curved arrow, near the bottom right of the history panel.

6. **Explicitly not on this page**: no charts, no donuts, no progress rings, no bar charts, no contribution heatmap grid, no timeline ribbon, and nothing rotated, torn, perforated or resembling physical paper. Every row is straight and axis-aligned.

**States**: a skeleton masthead and three skeleton rows while loading; an error state with `Try again`.

## Accessibility

The Upcoming/Past toggle and the segmented control are real `<button>` elements carrying `aria-pressed`. The history panel is a list with a programmatic label. Status is conveyed by text as well as colour, and the dimmed Missed rows still meet the contrast floor for their text. Menus and dialogs trap focus, close on Escape and return focus to their trigger. The live status flip announces through an `aria-live="polite"` region. Every icon-only button has an `aria-label`. Countdown text is real text, not an image or a pseudo-element.

## Verify before reporting

- The demo student's Dashboard shows a real next event with a working `Show QR ticket` link, and no counter reading `0` anywhere.
- My Registrations Upcoming sorts soonest first; Past sorts most recent first.
- The seeded past registration with no check-in shows `Missed` with `0h`, and the same event appears as a dimmed `Missed` row on My Activity.
- `hoursLogged` on My Activity equals the sum of durations of the checked-in past events only, and matches the `Hours logged` figure on the Dashboard exactly.
- Switching the segmented control to `This month` recomputes the masthead and the history list together.
- Cancelling a registration from the row menu moves it out of Upcoming and decrements the organizer's counter.
- With the Dashboard open in one tab, scanning that student's ticket in the organizer tab flips the status pill live.
- A brand-new student with no registrations sees the empty next-event card, the empty Upcoming list, and `NO EVENTS YET.` on Activity — with no zeros rendered as headline numbers.
- Check 1280px, 768px and 375px.

## Report back

1. Every file created or changed.
2. The result of searching `src/` for `localStorage`: it must appear in `storage.js` only.
3. Confirmation that the hours rule exists in exactly one function in `api.js`, and the file and line of any other place that computes hours.
4. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no new dependency was added.
5. The verification results from the list above, one line each.
6. Any item you could not implement, and why.
