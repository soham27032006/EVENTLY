# Prompt 03 — Landing page UI fixes

Paste into Figma Make as a single message.
Scope: the landing page only. Do not change the stack, do not add dependencies,
do not introduce Tailwind or TypeScript.

---

Fix the landing page. The current build has the right pieces but the wrong proportions, wrong text casing and broken card layouts. Work through every item below. Do not redesign anything that is not listed.

## 1. Naming and casing

- The wordmark is `Evently` with a capital E, everywhere it appears: navbar, footer, page title, copyright line. It is currently lowercase.
- Navigation labels are exactly `Home`, `Tickets`, `Create Event` — Title Case, in that order. Replace the current `Discover` / `My tickets` / `For organizers` labels.
- `Home` is the active item on this page. Active state: white text plus a 2px lime underline directly beneath the label. Inactive items are grey.
- Keep the right-hand side of the navbar as: a search icon button, then a solid lime pill button labelled `Log in`. Remove the `Create Event` button from the right side — `Create Event` is now a nav label in the centre group.

## 2. Colours — use these exact values, nothing brighter

The lime currently rendering looks too yellow. Set these and reference them as variables everywhere; no other greens or yellows anywhere on the page.

```
--accent:         #D4FF3F   /* the only lime in the project */
--accent-hover:   #C2F02A
--accent-pressed: #A9D91F
--accent-on:      #0A0A0A   /* text on any lime fill — always near-black, never white */
--canvas:         #0A0A0A
--surface:        #141415
--raised:         #1C1C1E
--line-subtle:    #262628
--line-strong:    #3A3A3D
--ink-1:          #FAFAFA
--ink-2:          #A1A1A6
--ink-3:          #78787D
```

Every lime button uses `--accent` fill with `--accent-on` text: `Log in`, `Find events`, `Get ticket`, and the round arrow button on the culture card. No lime button anywhere has white text.

## 3. Section eyebrow labels are too dim to read

`FEATURED EVENTS` and `UPCOMING THIS WEEK` are currently near-invisible dark grey. Both become `--ink-1` white, uppercase, small, letter-spaced, weight 600, each preceded by a small lime icon — a four-point spark for Featured Events and a calendar for Upcoming This Week. The `View all →` link on the right stays quiet grey.

## 4. Hero — remove the dead space and enlarge the headline

Current problems: a large empty gap above the headline, the text block sitting too low, and the headline far too small relative to the photograph.

- The hero starts directly under the navbar with only a small top gap, roughly 40px. There is no large blank band above the eyebrow.
- Two columns on desktop, roughly 45% text and 55% photograph, with the two columns the same height so their tops and bottoms align. The photograph must not be taller than the text block.
- Text column, vertically centred, in this order with tight gaps:
  1. Eyebrow `CAMPUS EVENTS / CULTURE / COMMUNITY`, uppercase, letter-spaced, `--ink-3`.
  2. Headline on two lines. Font is a heavy condensed display face, **italic**, uppercase, very tight line height around 0.9, negative letter spacing. Size must be large: roughly 64 to 76px at desktop width, so the two lines fill the full width of the text column. Line one `REAL EVENTS.` in `--accent`, line two `REAL PEOPLE.` in `--ink-1`.
  3. Supporting copy on two lines in `--ink-2`: `From electrifying fests to hands-on workshops,` then `discover what's happening on your campus.`
- Photograph column: the crowd image, rounded corners about 16px, filling the full column height, keeping its warm colour. Do not desaturate it.
- Three accents on the photograph and no more: a hand-drawn lime crown above its top-left area, and at the top-right corner the handwritten line `GOOD PEOPLE GREAT EVENTS` in white script across four short lines with a small lime underline stroke beneath it.

## 5. Search bar — restore the two missing controls

The bar is one rounded pill, `--surface` background, `--line-subtle` border, sitting below the hero. It contains four cells separated by thin vertical `--line-subtle` rules:

1. A magnifier icon and a text input with placeholder `Search events...`, taking the most width.
2. A calendar icon, the label `Choose date`, and a chevron-down on the right. Do **not** render a raw browser date field showing `dd-mm-yyyy`; it must read as a styled control displaying the words `Choose date` until a date is picked.
3. A grid icon, the label `All categories`, and a chevron-down on the right. This cell is currently missing entirely.
4. A solid lime `Find events` button with a small up-right arrow, fully rounded.

Below the bar, the category chip row stays as it is: `All events` active in lime with near-black text, the rest dark pills with grey text.

## 6. Featured cards — the layout is wrong

Right now each card splits into a photo on the left and text on a dark panel on the right. That is not the design. In every event card the photograph **fills the entire card** and the text sits **on top of it**, over a dark gradient.

For every card:
- The cover image is absolutely positioned to fill the whole card, `object-fit: cover`, keeping its own colour.
- Above the image, a gradient scrim from roughly `rgba(0,0,0,0.9)` at the bottom to transparent at the top, so overlaid text stays readable.
- All text and buttons sit above the scrim.

**Large card**, occupying the left two-thirds of the featured grid, at least 420px tall:
- Top-left: a small pill badge reading `FEST` — pale lavender background with dark text.
- Bottom-left, stacked: a date group showing `24` large above `OCT` small, separated from the title by a thin vertical lime rule; then the title `AFTER HOURS` in the condensed display face, uppercase, large, wrapping onto two lines; then two meta rows with small icons, `6:00 PM – 11:00 PM` and `Open-air Amphitheatre`; then a solid lime `Get ticket` button with an up-right arrow.
- Bottom-right: the handwritten doodle `MUSIC FOOD FRIENDS` in white script across three lines, rotated slightly. This is currently missing.

**Two small cards**, stacked in the right third, each about 200px tall:
- Top-left: the badge, `HACKATHON` on the first and `WORKSHOP` on the second, same pale lavender treatment.
- Bottom-left: the title `BUILD NIGHT` and `DESIGN JAM` in the condensed display face, uppercase, on one line each — they are currently squeezed into a narrow column and wrapping badly, which happens because the text is confined to half the card. Once the text overlays the full card this resolves.
- Then a date row with a calendar icon (`26 OCT`, `28 OCT`) and a venue row with a pin icon (`Innovation Lab`, `Design Studio`).
- Bottom-left: a quiet white `Explore ↗` text link.

Card titles must never be forced into a column narrower than about 60% of the card width.

## 7. Right rail

A narrow third column beside the featured grid, roughly 220 to 250px, dropping below the grid under 1120px. Two blocks plus a doodle:

1. **Upcoming this week.** The white eyebrow with the lime calendar icon, then two rows separated by hairlines. Each row is one line: a date group on the left with the day number large above the month small; a small solid lime dot; then the event title in white bold with a single grey meta line beneath it reading category and venue; and a small up-right arrow at the far right. Rows are `29 OCT / Open Mic / Culture · Student Commons` and `31 OCT / Startup Stories / Talk · Seminar Hall`. Titles and meta lines must not wrap onto three lines — reduce the meta to one line and truncate if needed.
2. **Culture card.** This is currently missing. A photo card about 200px tall with a scrim, containing: a small uppercase eyebrow `MORE THAN EVENTS`; the title `A VIBRANT CAMPUS CULTURE` in the condensed display face, uppercase, on three lines; a small grey line `Explore. Participate. Belong.`; and a 36px round solid lime button with an up-right arrow in the lower-left. Use a photograph of a student at an evening campus event.
3. Directly beneath the rail, outside any card, the handwritten doodle `YOUR CAMPUS, YOUR KIND OF PLANS →` in white script, right-aligned, on two lines, rotated slightly. Currently missing.

Remove the standalone `RUNNING AN EVENT?` card with the `Create an event` ghost button — the culture card replaces it.

## 8. Stats strip

Currently two statistics with enormous gaps and no icons. Make it three, tightly spaced, in one row divided by thin vertical `--line-subtle` rules:

- A people icon, then `50+` above `Events this month`.
- A star icon, then `10+` above `Campus communities`.
- A lightning-bolt icon, then `1` above `Amazing platform`.

Icons are lime and small, around 18px. Numbers are the condensed display face in `--ink-1` at about 18px. Labels are `--ink-3` at about 12px. The whole strip is compact — total height under 60px — with a hairline above it. Do not spread the three items across the full page width with large empty gaps.

## 9. Spacing discipline

Vertical gaps between major regions are currently inconsistent and mostly too large. Use one scale and nothing else: 8, 12, 16, 24, 32, 48, 64px.

- Navbar to hero: 40px.
- Hero to search bar: 32px.
- Search bar to chip row: 20px.
- Chip row to `FEATURED EVENTS` heading: 40px.
- Heading to cards: 16px.
- Gap between cards and between rail blocks: 16px.
- Featured section to stats strip: 40px.
- Stats strip to footer: 64px.

No region has more than 64px of vertical space above it, and no card contains a large empty area. Page content is centred with a max width of 1280px and horizontal padding of 24px on mobile, 40px on desktop.

## 10. Footer

Keep the current footer, with these corrections: the wordmark reads `Evently`, the link columns use the new labels `Home`, `Tickets`, `Create Event` under a `DISCOVER` heading and `About`, `Contact` under `COMPANY`, and the copyright line reads `© 2026 Evently`.

## 11. Verify before reporting

Check at 1280px, 768px and 375px. Confirm: no empty band above the hero headline, every card's photograph fills its card with text overlaid, no card title wrapping in a narrow column, all three stats visible in one compact row, every lime element using `#D4FF3F` with near-black text, and the wordmark reading `Evently` in every location.

## Report back

1. Every file you changed.
2. Confirmation that no `.ts`/`.tsx` file and no Tailwind class or dependency was added.
3. Any item above you could not implement, and why.
