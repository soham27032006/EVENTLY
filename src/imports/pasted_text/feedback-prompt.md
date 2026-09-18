# Prompt 09 — Feedback: attendee form and organizer results

Paste into Figma Make as a single message.
Stack constraints unchanged: JavaScript only, plain CSS only, no Tailwind, no
TypeScript. No new dependencies.

---

Build feedback as one feature with two views: attendees submit it, organizers read it. Reuse the existing colour variables, type styles, component classes, dashboard shell, event workspace layout, toast and dialog. Do not restyle anything already built.

## Record shape

**Feedback** — id prefix `fbk_`

```
id, eventId, registrationId,
rating:   1..5          required
npsScore: 0..10         required
comment:  string        optional, up to 500 characters
tags:     string[]      optional
createdAt, updatedAt
```

`registrationId` is what makes one-response-per-attendee enforceable, and it also means feedback can be tied to whether that person actually attended.

## api.js additions

```
feedback.create(eventId, body)           POST /api/events/:id/feedback
feedback.getByRegistration(regId)        GET  /api/registrations/:id/feedback
feedback.listByEvent(eventId, params)    GET  /api/events/:id/feedback
feedback.summary(eventId)                GET  /api/events/:id/feedback/summary
```

`feedback.create` validates in this order and returns the matching error envelope on the first failure:

1. `VALIDATION_ERROR` if the event status is not `completed`. Feedback on an event that has not happened is noise.
2. `UNAUTHORIZED` if the caller has no registration for the event.
3. `VALIDATION_ERROR` with the message `You already shared feedback for this event` if a Feedback record already exists for that `registrationId`.
4. `VALIDATION_ERROR` if the body fails `validateFeedback`.

Do **not** require a check-in to submit. Someone who registered and could not get in has an opinion worth hearing, and blocking them hides exactly the feedback an organizer needs. Instead, store whether they attended and let the organizer filter on it.

`feedback.summary` returns:

```
{ data: {
    responseCount,
    eligibleCount,          registrations that could respond
    responseRate,           responseCount / eligibleCount, 0..1
    averageRating,          one decimal place
    ratingDistribution,     { 1: n, 2: n, 3: n, 4: n, 5: n }
    npsScore,               promoters% minus detractors%, rounded integer
    npsBreakdown,           { promoters, passives, detractors }
    topTags                 [ { tag, count } ] sorted desc
} }
```

NPS buckets are the standard ones: 9–10 promoters, 7–8 passives, 0–6 detractors. Put that split in one commented function; it is the sort of rule that gets quietly reimplemented differently on the second screen.

When `responseCount` is 0, return zeros and let the UI show its empty state rather than dividing by zero.

Add `validateFeedback(body)` to `src/lib/validators.js`: `rating` an integer 1 to 5, `npsScore` an integer 0 to 10, `comment` at most 500 characters, `tags` a subset of the allowed list below.

## Tag vocabulary

A fixed list, not free text, so the counts are aggregatable: `sessions`, `speakers`, `venue`, `food`, `organization`, `timing`, `crowd`, `value`. Render human labels in the UI.

## Seed data

Add around 12 Feedback records spread across the two seeded `completed` events. Make the spread believable: mostly 4s and 5s with a couple of 2s and 3s, NPS scores that match the ratings rather than contradicting them, roughly two thirds carrying a short specific comment, and one or two from registrations with no check-in. A uniform wall of 5-star reviews with generic praise reads as fake and gives the charts nothing to show.

Comments should be short and concrete, in the register of an actual student: `Great sessions, food queue was slow.` not `Excellent event, I enjoyed it very much.`

## PART A — Attendee form at `/events/:slug/feedback`

1. **Guards.** Redirect with an explanatory toast, never show a dead form: to `/login` if nobody is logged in; to the event detail page if the event is not `completed`, if the user has no registration, or if they have already responded. If they have already responded, send them to a read-only view of their own answers instead of a bare rejection.

2. **Layout**: one centred column, max width 560px, so it reads the same on a laptop and a phone.

3. **Header**: the event title small and `--ink-3` above, then the heading `How was it?` in the condensed display face, then one `--ink-2` line reading `Takes about 30 seconds. Your answers go to the organizer.`

4. **Rating**, the first and only required-feeling question. Five star buttons, each a real `<button>`, about 40px, outline stars in `--line-strong` filling with lime on selection and on hover-preview up to the hovered index. Beneath them a live label that changes with the selection: `Poor`, `Fair`, `Good`, `Great`, `Loved it`. Keyboard: arrow keys move the selection, and the group is a `radiogroup` with each star a `radio`.

5. **NPS**, headed `Would you recommend this to a friend?` Eleven small square buttons labelled 0 to 10 in one row, wrapping on mobile, with `Not likely` and `Very likely` as `--ink-3` labels at each end. The selected button is a lime fill with near-black text. Do not colour the buttons red-to-green by value; that pre-loads the answer and drags a third and fourth colour into the palette.

6. **Tags**, headed `What stood out?` with a `--ink-3` line reading `Optional · pick any`. The eight tags as multi-select chips, selected ones lime-tinted.

7. **Comment**, headed `Anything else?` A textarea, four rows, placeholder `What worked, what didn't...`, with a live character counter out of 500 that turns amber past 450.

8. **Submit**: one lime `Send feedback` button, full width on mobile. Disabled until both the rating and the NPS score are set, with a `--ink-3` helper line explaining what is still needed rather than an unexplained dead button. It shows a spinner and disables while in flight so a double click cannot create two records.

9. **Success state** replaces the form in place, no redirect: a lime check icon, the heading `Thanks — that helps`, one grey line, and two actions, a ghost `Back to event` and a quiet `Browse events`.

10. **Read-only view** for someone who already responded: the same layout with every control disabled, showing their submitted answers, a `--ink-3` line reading `You shared this on 14 Aug`, and no submit button.

11. **Entry points** into this page, all of them: on the ticket page once the event is `completed`, as a lime `Share feedback` button replacing the QR block; on a past row in My Registrations as a `Share feedback` action in the row menu; and on an attended row in My Activity as a quiet link. Each one disappears once feedback exists, replaced by a quiet `View your feedback` link.

## PART B — Organizer results at `/dashboard/events/:id/feedback`

Add `Feedback` as a fourth tab in the existing event workspace tab bar, after `Check-in`.

1. **Summary row**, four compact cards in one row, two-by-two under 900px:
   - `Average rating` showing the value out of 5 to one decimal place, with five small stars beneath filled to the average. This is the one lime number.
   - `NPS` showing the integer, with a `--ink-3` line beneath reading `<n> promoters · <n> detractors`.
   - `Responses` showing the count, with a `--ink-3` line reading `of <eligibleCount> registered`.
   - `Response rate` as a percentage. Response rate matters more than raw count: 12 responses means one thing from 20 attendees and something else entirely from 300.

   Render an em dash rather than `0` where a value is genuinely absent.

2. **Rating distribution**, a card with five horizontal bars, one per star value, `5` at the top down to `1`. Each row: the star label on the left, a thin track with a lime fill sized as a percentage of the largest bucket, and the count on the right. Plain CSS, no charting library. Zero-count rows still render with an empty track so the shape of the distribution is honest.

3. **What stood out**, a card listing `topTags` as rows of a human label with a count and a thin proportional lime bar. Cap at six rows. Empty state line `No tags yet`.

4. **Comments**, the dominant region:
   - A toolbar: a search input filtering comment text, a rating filter as chips `All`, `5`, `4`, `3`, `2`, `1` each with its count, and an attendance filter as chips `All`, `Attended`, `Did not attend`.
   - A list of comment cards on `--surface`. Each card: the star rating small at the top, the comment text in `--ink-1`, then a footer row with the tag chips, a relative timestamp in `--ink-3`, and a small pill reading `Attended` in lime or `Did not attend` in amber.
   - Comments are **anonymous to the organizer**: show no name, no email and no ticket code. Say so once above the list in a small `--ink-3` line reading `Responses are anonymous.` Attaching names to criticism changes what students are willing to write, and once the UI shows names that promise cannot be walked back.
   - Responses with no comment are excluded from this list but still counted in every number above. Add a `--ink-3` line reading `<n> more responses had no comment.`
   - Sort control offering `Newest`, `Highest rated`, `Lowest rated`. Default newest.
   - Pagination at 10 per page.

5. **Export CSV**, a ghost button in the toolbar, reusing the escaping helper already written for the attendees export. Columns: rating, nps, tags joined by a semicolon, comment, attended, created at. No identifying columns — the export must honour the same anonymity promise as the screen. Respects the active filters.

6. **States**: a skeleton for the summary row and three comment cards while loading; an empty state when the event has no responses, with a heading `No feedback yet` and a `--ink-2` line explaining that responses appear here once attendees share them, plus a quiet `Copy feedback link` button that copies the public feedback URL so the organizer can send it out; a distinct state when the event is not yet `completed`, explaining that feedback opens after the event ends and showing no charts; an error state with `Try again`.

## Accessibility

The star rating is a `radiogroup` of `radio` buttons with a group label, full arrow-key navigation, and an accessible name per option such as `3 of 5 stars`. The NPS row is a second `radiogroup` with the same treatment. Tag chips carry `aria-pressed`. The character counter is in an `aria-live="polite"` region that announces only when the limit is near, not on every keystroke. Distribution and tag bars use `role="img"` with an `aria-label` stating the value, or are paired with visible text — never colour alone. Filters are real buttons with `aria-pressed`. The success state receives focus after submission so a screen reader announces it.

## Verify before reporting

- Opening the feedback form for an event that is not `completed` redirects with an explanation.
- Submitting twice for the same registration is refused with the existing-response message, and the second visit shows the read-only view.
- A registration with no check-in can still submit, and its response shows `Did not attend` on the organizer view.
- `averageRating`, `ratingDistribution` and `responseCount` agree with each other and with the seeded records.
- `npsScore` equals promoters percent minus detractors percent using the 9–10 / 7–8 / 0–6 split.
- `responseRate` uses `eligibleCount`, not attendee count, and never divides by zero.
- The organizer view shows no name, email or ticket code anywhere, including in the exported CSV.
- Responses without comments are excluded from the comment list but counted in the summary, and the "more responses had no comment" line matches.
- The ticket page swaps the QR block for `Share feedback` once the event is completed, and swaps that for `View your feedback` once submitted.
- Check 1280px, 768px and 375px.

## Report back

1. Every file created or changed.
2. The result of searching `src/` for `localStorage`: it must appear in `storage.js` only.
3. Confirmation that the NPS bucket split exists in exactly one function, and the file and line of any other place that computes it.
4. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no new dependency was added.
5. The verification results from the list above, one line each.
6. Any item you could not implement, and why.
