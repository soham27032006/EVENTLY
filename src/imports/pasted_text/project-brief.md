Prompt 00 — Fresh project: stack lock + CSS design system + landing page

For a NEW Lovable project. Paste as a single message.
Everything after the divider is the prompt.

---

Project: Evently

A college event discovery and management platform. This is Phase 1: frontend only. There is no backend, no database, no authentication and no AI. All data will later live in browser `localStorage` behind a service layer.

HARD STACK CONSTRAINTS — these are not preferences

This is an academic submission graded against a stack requirement of HTML, CSS, JavaScript and React. Violating any of the following breaks the submission.

1. JavaScript only. Every file is `.js` or `.jsx`. Never create a `.ts` or `.tsx` file. No type annotations, no interfaces, no generics. Do not install `typescript` or any `@types/*` package. Do not create a `tsconfig.json`.
2. Plain CSS only. No Tailwind CSS. No shadcn/ui. No styled-components, no emotion, no CSS-in-JS, no SASS, no CSS modules. Write real `.css` files with real CSS rules and real class names, imported into the components that use them. If your default scaffold includes Tailwind or shadcn, remove them completely: delete the config files, remove the dependencies from `package.json`, and remove every utility class from the markup.
3. Vite + React, client-side only. No Next.js, no TanStack Start, no server-side rendering, no server functions, no API routes. This is a plain single-page application.
4. Dependencies: only `react`, `react-dom`, `react-router-dom`, `vite` and `@vitejs/plugin-react`. Nothing else in this task. Do not add an icon library, an animation library, a UI kit or a utility library. Draw the few icons needed as inline SVG.
5. No inline `style={{ }}` attributes for anything that belongs in CSS. Inline style is permitted only for a genuinely dynamic value, for example a computed progress-bar width.

Apply these constraints to every future task on this project even if I do not repeat them.

File structure

```
index.html
package.json
vite.config.js
src/
  main.jsx
  App.jsx
  routes.jsx
  styles/
    tokens.css        design tokens as CSS custom properties
    base.css          reset and global element styles
    components.css    shared, reusable component classes
  components/
    layout/
      PublicNavbar.jsx  + PublicNavbar.css
      Footer.jsx        + Footer.css
    events/
      EventCard.jsx     + EventCard.css
      ...
  pages/
    LandingPage.jsx   + LandingPage.css
  mock/
    events.js         plain JS module exporting an array, temporary
```

Rules: one CSS file per component, sitting beside it, imported by it. Component-specific rules live in that file. Anything reused by two or more components moves into `styles/components.css`. Class naming is flat and semantic, for example `.event-card`, `.event-card__title`, `.event-card--featured`. No deep descendant selectors, maximum two levels.

index.html

Load these three Google fonts with `preconnect`: `Anton` (condensed display headlines), `Inter` at weights 400, 500, 600 and 700 (interface), and `Caveat` at 600 and 700 (hand-drawn doodle accents). Set `lang="en"`, a viewport meta tag, the title `Evently — real events, real people` and a one-line description meta tag.

styles/tokens.css — use these exact values

This is the single source of truth. Never hardcode a colour, size, radius or duration anywhere else in the project; always reference a variable from this file.

```css
:root {
  /* surfaces */
  --canvas: #0a0a0a;
  --surface: #141415;
  --raised: #1c1c1e;
  --hover: #232326;

  /* lines */
  --line-subtle: #262628;
  --line-strong: #3a3a3d;

  /* text — ink-3 is the lightest text permitted, nothing dimmer */
  --ink-1: #fafafa;
  --ink-2: #a1a1a6;
  --ink-3: #78787d;

  /* accent — only for primary action, active state, and one key number per screen */
  --accent: #d4ff3f;
  --accent-hover: #c2f02a;
  --accent-pressed: #a9d91f;
  --accent-on: #0a0a0a;
  --accent-soft: rgba(212, 255, 63, 0.1);
  --accent-line: rgba(212, 255, 63, 0.3);

  /* semantic — no second green, accent IS success. no info colour. */
  --warning: #ffb020;
  --warning-soft: rgba(255, 176, 32, 0.1);
  --warning-line: rgba(255, 176, 32, 0.3);
  --danger: #ff5c5c;
  --danger-soft: rgba(255, 92, 92, 0.1);
  --danger-line: rgba(255, 92, 92, 0.3);

  /* charts — one family, not a rainbow */
  --chart-1: #d4ff3f;
  --chart-2: #9fc42e;
  --chart-3: #6b8a1f;
  --chart-4: #3d4f14;
  --chart-rest: #3a3a3d;

  /* type families */
  --font-display: 'Anton', 'Arial Narrow', sans-serif;
  --font-ui: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-doodle: 'Caveat', cursive;
  --font-mono: ui-monospace, 'SF Mono', 'Cascadia Mono', monospace;

  /* type ramp — seven sizes only, reuse the nearest one */
  --text-display-xl: clamp(2.75rem, 6vw, 4.5rem);
  --text-display-l: clamp(2rem, 4vw, 3rem);
  --text-display-m: clamp(1.5rem, 2.5vw, 2rem);
  --text-title: 1.125rem;
  --text-body: 0.9375rem;
  --text-meta: 0.8125rem;
  --text-micro: 0.6875rem;

  --leading-tight: 0.95;
  --leading-snug: 1.2;
  --leading-normal: 1.6;
  --tracking-display: -0.02em;
  --tracking-wide: 0.08em;

  /* spacing scale — only these values, no arbitrary margins */
  --sp-1: 0.25rem;
  --sp-2: 0.5rem;
  --sp-3: 0.75rem;
  --sp-4: 1rem;
  --sp-5: 1.25rem;
  --sp-6: 1.5rem;
  --sp-8: 2rem;
  --sp-10: 2.5rem;
  --sp-12: 3rem;
  --sp-16: 4rem;
  --sp-20: 5rem;

  /* vertical rhythm — use these for gaps, never ad-hoc values */
  --section-gap: var(--sp-20);
  --block-gap: var(--sp-12);
  --item-gap: var(--sp-6);

  /* radius */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 999px;

  /* layout */
  --page-max: 1280px;
  --page-pad: var(--sp-6);
  --sidebar-w: 240px;
  --navbar-h: 64px;

  /* motion — nothing in the interface exceeds 240ms */
  --ease: cubic-bezier(0.2, 0, 0.2, 1);
  --dur-fast: 120ms;
  --dur: 180ms;
  --dur-slow: 240ms;

  /* elevation — on near-black, depth comes from borders more than shadow */
  --shadow-raised: 0 8px 24px rgba(0, 0, 0, 0.5);
  --shadow-overlay: 0 16px 48px rgba(0, 0, 0, 0.65);

  /* z-index */
  --z-sticky: 10;
  --z-navbar: 20;
  --z-drawer: 30;
  --z-modal: 40;
  --z-toast: 50;
}

@media (min-width: 768px) {
  :root { --page-pad: var(--sp-8); }
}
@media (min-width: 1280px) {
  :root { --page-pad: var(--sp-10); }
}
```

styles/base.css

A minimal reset and global element styles, all using tokens:

- `*, *::before, *::after { box-sizing: border-box; }`, zero default margin on headings, paragraphs and lists.
- `html { -webkit-text-size-adjust: 100%; }` and `scroll-behavior: smooth`, but wrapped so it is disabled under `prefers-reduced-motion`.
- `body`: `background: var(--canvas)`, `color: var(--ink-2)`, `font-family: var(--font-ui)`, `font-size: var(--text-body)`, `line-height: var(--leading-normal)`, `-webkit-font-smoothing: antialiased`, `min-height: 100dvh`.
- `h1`–`h6`: `font-family: var(--font-display)`, `color: var(--ink-1)`, `line-height: var(--leading-tight)`, `letter-spacing: var(--tracking-display)`, `font-weight: 400` since Anton has a single weight. Add `text-transform: uppercase` only where a component asks for it, not globally.
- Links: `color: inherit`, `text-decoration: none`.
- `img, svg, video { display: block; max-width: 100%; }`
- Buttons and inputs inherit `font-family` and `font-size`.
- A single global focus style: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` and `:focus:not(:focus-visible) { outline: none; }`
- `::selection { background: var(--accent); color: var(--accent-on); }`
- Custom scrollbar: thin, `--line-strong` thumb on `--canvas` track.
- A `.visually-hidden` utility for screen-reader-only text.
- A `@media (prefers-reduced-motion: reduce)` block that removes transitions and animations.

styles/components.css

Reusable classes only. Build these:

Layout helpers: `.page` (max-width `--page-max`, centred, horizontal padding `--page-pad`), `.stack` and `.stack--tight` (vertical flex with `--item-gap` / `--sp-3`), `.row` and `.row--between` (horizontal flex, centred items, `--sp-3` gap), `.section` (vertical margin `--section-gap`).

Buttons. `.btn` is the base: `--font-ui`, weight 600, `--text-body`, `--radius-md`, padding `var(--sp-3) var(--sp-5)`, inline-flex centred, `--sp-2` gap, `cursor: pointer`, `transition: background var(--dur) var(--ease), border-color var(--dur) var(--ease)`, and `:disabled { opacity: 0.45; cursor: not-allowed; }`.
- `.btn--primary`: `background: var(--accent)`, `color: var(--accent-on)`, no border. Hover `--accent-hover`, active `--accent-pressed`. Text on accent is always `--accent-on`, never white.
- `.btn--ghost`: transparent background, `1px solid var(--line-strong)`, `color: var(--ink-1)`, hover `background: var(--hover)`.
- `.btn--quiet`: no background, no border, `color: var(--ink-2)`, hover `color: var(--ink-1)`.
- `.btn--danger`: like `.btn--quiet` but `color: var(--danger)`.
- `.btn--lg` and `.btn--sm` size variants.

Pills and badges. `.pill`: `--radius-full`, `--text-micro`, uppercase, `letter-spacing: var(--tracking-wide)`, weight 600, padding `var(--sp-1) var(--sp-3)`, `background: var(--raised)`, `color: var(--ink-2)`, `1px solid transparent`. Status variants are never solid fills; each keeps the `--raised` background and adds coloured text plus a coloured border: `.pill--accent` uses `--accent` text and `--accent-line` border, `.pill--warning` uses `--warning` and `--warning-line`, `.pill--danger` uses `--danger` and `--danger-line`. `.badge--category` is the plain neutral form with no colour at all.

Cards. `.card`: `background: var(--surface)`, `1px solid var(--line-subtle)`, `--radius-lg`, padding `--sp-6`. `.card--flush` removes padding for media cards. `.card--interactive` adds a hover state that lifts by `translateY(-2px)` and brightens the border to `--line-strong`, with a transition, disabled under reduced motion.

Form controls. `.field` wrapper, `.field__label` (`--text-meta`, `--ink-2`, weight 500), `.input` and `.select`: `background: var(--surface)`, `1px solid var(--line-strong)`, `--radius-md`, padding `var(--sp-3) var(--sp-4)`, `color: var(--ink-1)`, placeholder `--ink-3`, focus border `--accent`. `.field__error` in `--danger` at `--text-meta`.

Chips. `.chip`: `--radius-full`, `--text-meta`, padding `var(--sp-2) var(--sp-4)`, `background: var(--surface)`, `1px solid var(--line-subtle)`, `color: var(--ink-2)`, cursor pointer. `.chip--active`: `background: var(--accent)`, `color: var(--accent-on)`, border transparent.

Media overlay. `.media` (relative, overflow hidden, `--radius-lg`), `.media__img` (`object-fit: cover`, `width: 100%`, `height: 100%`, `filter: grayscale(35%)`), `.media__scrim` (absolutely positioned, `linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 45%, transparent 100%)`). Every piece of text sitting over a photograph must sit above this scrim, never on the raw image.

Doodle. `.doodle`: `--font-doodle`, `color: var(--ink-1)`, `font-size: 1.5rem`, `line-height: 1.1`, `transform: rotate(-4deg)`, `pointer-events: none`, `user-select: none`.

Misc. `.eyebrow` (`--text-micro`, uppercase, `--tracking-wide`, `--ink-3`), `.meta` (`--text-meta`, `--ink-3`), `.mono` (`--font-mono`), `.divider` (1px `--line-subtle`), `.skeleton` (a `--surface` to `--hover` shimmer keyframe, animation removed under reduced motion), `.empty-state` (centred column: icon slot, `--ink-1` heading, `--ink-2` line, one action).

Accent discipline — hard rules

- Accent is used for exactly three things: the primary action, the active or selected state, and at most one key number per screen.
- One `.btn--primary` per viewport section. Every other action is `.btn--ghost` or `.btn--quiet`.
- Category is never communicated by colour. All category badges are identical neutral `.badge--category`.
- Never introduce blue, purple, teal, indigo or pink. There is no info colour; informational UI uses `--ink-2` text with a neutral inline-SVG icon.
- Never add a second green. Accent is the success colour.

The page to build: Landing, at route `/`

One scroll. Discovery-first, not a marketing brochure. Build it top to bottom as follows.

Navbar (`PublicNavbar`), sticky, height `--navbar-h`, `--canvas` background, bottom border `--line-subtle`. Left: the wordmark `evently` in lowercase `--font-display`, `--ink-1`. Centre: `Discover`, `My tickets`, `For organizers` as `react-router-dom` `NavLink`s; the active one gets `--ink-1` text and a 2px `--accent` underline, the rest are `--ink-2`. Right: one `.btn--primary` labelled `Create event`, and a circular icon button with an inline-SVG user glyph linking to `/login`. Do not put a search icon in the navbar; the hero already owns search and two search entry points is a duplicate.

Hero, a two-column grid on desktop, roughly 45 percent text and 55 percent media, with `--sp-8` gap. Both columns are the same height and their bottoms align.
- Left column, vertically centred: an `.eyebrow` reading `CAMPUS EVENTS / CULTURE / COMMUNITY`; then an `h1` at `--text-display-xl`, uppercase, on two lines, where line one `REAL EVENTS.` is `--accent` and line two `REAL PEOPLE.` is `--ink-1`; then a two-line supporting paragraph in `--ink-2` reading `From electrifying fests to hands-on workshops, discover what's happening on your campus.`
- Right column: a `.media` block at `--radius-xl` holding a live-concert crowd photograph, with the `.media__img` grayscale filter and a scrim. Place exactly two doodle accents in this hero region and no more: a small `--accent` hand-drawn crown SVG above the photograph, and a `.doodle` reading `good people\ngreat events` near its top-right corner. Two doodles total on this page.

Search bar, directly below the hero, overlapping it slightly if it reads well. One `.card`-like bar at `--radius-lg`, `--surface`, containing a horizontal row: a search text input with a magnifier SVG and placeholder `Search events…`; a date input labelled `Choose date`; and one `.btn--primary` labelled `Find events`. Do not include a category dropdown here; the chips below already filter category and having both is a duplicate control.

Category chips, a horizontal row beneath the search bar: `All events`, `Fests`, `Hackathons`, `Workshops`, `Talks`, `Performances`. `All events` starts `.chip--active`. On mobile this row scrolls horizontally with hidden scrollbar. Clicking a chip filters the featured list below using local state.

Featured events, a section headed with a small `.eyebrow` reading `FEATURED EVENTS` and a `.btn--quiet` `View all` on the right. Layout is a deliberately asymmetric grid, not an even three-column row: on desktop, one large card occupying the left two-thirds and full height, and two smaller cards stacked in the right third.
- The large card is a `.media` card at least 420px tall. Over the scrim: a neutral `.badge--category` reading `FEST`; a date block showing `24` above `OCT`; the title `AFTER HOURS` in `--font-display` at `--text-display-m`, uppercase; two meta rows with inline-SVG icons for `6:00 PM – 11:00 PM` and `Open-air Amphitheatre`; and one `.btn--primary` labelled `Get ticket`.
- The two smaller cards follow the same pattern at reduced scale with a `.btn--quiet` `Explore` instead: `BUILD NIGHT`, badge `HACKATHON`, `26 OCT`, `Innovation Lab`; and `DESIGN JAM`, badge `WORKSHOP`, `28 OCT`, `Design Studio`.
- Every cover image uses the same treatment: `grayscale(35%)` plus the scrim. Do not tint any card blue, red or any other colour, and do not colour the category badges.

Right rail, a narrow third column beside the featured grid on desktop, stacking below it under 1024px. It holds two blocks:
1. `UPCOMING THIS WEEK` as an `.eyebrow`, then a compact list of rows separated by `.divider`. Each row: a date block with day number and month, the event title in `--ink-1`, and a `.meta` line combining category and venue. Rows: `29 OCT / Open Mic / Culture · Student Commons`, then `31 OCT / Startup Stories / Talk · Seminar Hall`. Sort ascending by date.
2. An organizer call-to-action `.card`: `.eyebrow` reading `RUNNING AN EVENT?`, a short `--ink-1` line reading `Publish it, take registrations, scan tickets at the gate.`, and one `.btn--ghost` labelled `Create an event` linking to `/login`. This replaces any decorative brand card; a rail this prominent must hold something actionable.

Stats strip, one horizontal row divided by thin vertical `--line-subtle` rules, not three floating cards. Two statistics only: `50+` over `Events this month`, and `12` over `Campus communities`. Numbers are `--font-display` in `--ink-1`, labels are `.meta`. Do not invent a third statistic and never show a statistic whose value is `1` or `0`.

Footer, `--surface` background, top border `--line-subtle`. Left: the `evently` wordmark and a one-line description. Right: two small link columns, `Discover` / `For organizers` / `My tickets`, and `About` / `Contact`. Bottom row: `© 2026 Evently` in `.meta`, plus the second-to-last doodle budget already spent, so no doodle here.

Data

Create `src/mock/events.js` exporting a plain array of event objects with the fields used above: `id`, `slug`, `title`, `category`, `startsAt`, `endsAt`, `venueName`, `coverImageUrl`, `featured`. Include the five events named above plus three more so chip filtering has something to do. The landing page reads this module and passes data down as props. Components must be presentational and receive everything through props, because a real service layer replaces this module in the next task and no component should need to change.

Responsive behaviour

Three breakpoints. Mobile up to 767px: single column throughout, hero photograph above the text, navbar links collapse into a hamburger that opens a simple full-width panel, featured grid becomes one column, chips scroll horizontally, stats strip stacks into two rows. Tablet 768 to 1023px: two-column featured grid, right rail moves below the grid. Desktop 1024px and up: the full layout described above. Test at 375, 768 and 1280.

Accessibility

Semantic landmarks: `header`, `nav`, `main`, `section`, `footer`. One `h1` on the page. Every input has a real associated `<label>`, using `.visually-hidden` where the label should not be seen. Every icon-only button has an `aria-label`. Every image has a meaningful `alt`. Category chips are real `<button>` elements with `aria-pressed`. Decorative doodles get `aria-hidden="true"`. All interactive elements reachable by keyboard with the global focus ring visible.

Report back when done

As plain text:
1. The full contents of `package.json`.
2. Confirmation that no `.ts` or `.tsx` file exists anywhere in the project.
3. Confirmation that Tailwind and shadcn are absent: no config file, no dependency, no utility classes in markup. If you were unable to remove either, say so explicitly and explain what remains.
4. Every file you created, as a tree.
5. Any place where you hardcoded a colour, size, radius or duration instead of using a token from `tokens.css`, with file and line. If there are none, say so.
6. Confirmation that the page contains no blue, purple or red, that all category badges are neutral, and that there is exactly one `.btn--primary` per section.