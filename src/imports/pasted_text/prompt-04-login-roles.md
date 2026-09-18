# Prompt 04 — Login, roles, and the dashboard shell

Paste into Figma Make as a single message.
Same stack constraints as before: JavaScript only, plain CSS only, no Tailwind,
no TypeScript, no new dependencies beyond react-router-dom.

---

Build the demo login, the role system, and the dashboard shell. Reuse the existing colour variables, type styles and component classes; do not invent new ones and do not restyle the landing page beyond the two carry-over fixes in section 1.

## 1. Carry-over fixes on the landing page

- Rename the third navigation item from `Create Event` to `Dashboard`, in the navbar and in the footer link column. `Dashboard` is deliberately role-neutral: it serves students and organizers, and the destination is decided by who is logged in.
- The `FEATURED EVENTS` and `UPCOMING THIS WEEK` eyebrow labels are still too dim. Set them to `--ink-1` white at weight 600 with a small lime icon before each.
- The stats numbers are too small. Set `50+`, `10+` and `1` to about 20px in the condensed display face, `--ink-1`.

## 2. Two roles, and only two

The system has exactly two roles: `student` and `organizer`. There is no club head, no admin, no approval flow.

- Students discover events, register, hold tickets, and see what they attended.
- Organizers create and publish events, see registrations, search attendees, scan tickets at the gate, and manage event status.

## 3. Session storage — one file only

Create `src/services/session.js`. This is the **only** file in the entire project allowed to contain the string `localStorage`. No component, page, hook or context may touch `localStorage` directly. A real API replaces this file later, so keeping the access in one place is what makes that swap cheap.

It exports:

```
getSession()            -> { userId, role, token, issuedAt } or null
setSession(session)     -> writes it
clearSession()          -> removes it
```

Storage key: `evently:v1:session`. The token is the literal string `mock.jwt.token`; label it in a comment as a deliberate mock, not real authentication.

## 4. Mock users

Create `src/mock/users.js` exporting an array of six users. Each user has `id` (prefixed `usr_`), `name`, `email`, `role`, and `initial` (first letter of the name, used for the avatar).

- Two organizers, for example `Ananya Sharma` and `Rahul Verma`.
- Four students, one of whom is the primary demo persona `Soham Sahu`.

Use realistic Indian college names and `@college.edu` email addresses.

## 5. Auth context

Create `src/context/AuthContext.jsx` providing `{ user, role, isLoggedIn, login, logout, switchRole }`.

- On mount it reads the session through `session.js` and resolves the matching user from `users.js`.
- `login(userId)` writes the session and sets the user.
- `logout()` clears the session and returns the visitor to `/`.
- `switchRole()` swaps the current user for a seeded user of the other role and rewrites the session. This exists purely so the demo can jump between the two halves of the product without logging out; label it clearly as a demo affordance.

Wrap the app in the provider.

## 6. Login page at `/login`

Header the page `Demo login` with a supporting line reading `No passwords — pick a persona to explore both sides of Evently.` Labelling it as a demo matters: an examiner must understand the missing password field is a design decision, not an omission.

Layout, centred, max width around 720px:

1. A two-option role toggle, `Student` and `Organizer`, styled like the existing category chips: the selected one is a lime fill with near-black text, the other is a dark pill with grey text. Selecting a role filters the persona list below.
2. A grid of persona cards for the selected role, two per row on desktop and one per row on mobile. Each card is a dark `--surface` card with a `--line-subtle` border and shows: a circular avatar containing the user's initial, the name in `--ink-1` bold, the email in `--ink-3`, and a small pill showing the role. The whole card is a button. Hover brightens the border to `--line-strong`.
3. Beneath the grid, one quiet text button labelled `Reset demo data`. It clears every `evently:v1:*` key and reloads the page. Confirm with a dialog first, because this is destructive during a live presentation.

On successful login, redirect to `/dashboard`.

## 7. Routing

Add these routes:

```
/login                      LoginPage
/dashboard                  role-aware redirect
/dashboard/registrations     student
/dashboard/activity          student
/dashboard/events            organizer
```

- `/dashboard` renders the student dashboard home when the role is `student`, and the organizer dashboard home when the role is `organizer`.
- Guard every `/dashboard*` route: if there is no session, redirect to `/login`. If a student opens an organizer-only route, or the reverse, redirect them to `/dashboard` rather than showing an error.
- The `Dashboard` navigation item points at `/dashboard`. If nobody is logged in, clicking it goes to `/login`.

## 8. Dashboard shell

Create a shared layout used by every dashboard route: a fixed sidebar on the left and a scrollable content area on the right.

**Sidebar**, 240px wide, `--surface` background, hairline `--line-subtle` on its right edge, full viewport height:

- Top: the `Evently` wordmark in the condensed display face, linking to `/`.
- Middle: the navigation list, each item a row with a small line icon and a label.
  - Student: `Dashboard`, `My Registrations`, `My Activity`.
  - Organizer: `Dashboard`, `My Events`.
- Active item: a soft lime background at about 10% opacity, a 2px solid lime bar on the left edge, lime icon, `--ink-1` label. Inactive items use `--ink-2` and brighten to `--ink-1` on hover.
- Bottom, pinned: a user block showing the circular initial avatar, the name in `--ink-1`, and the role in `--ink-3` beneath it. Clicking it opens a small menu on `--raised` background with two items: `Switch to organizer` / `Switch to student` depending on the current role, and `Log out`.

**Content area**: `--canvas` background, padded 40px on desktop and 24px on mobile, max content width 1100px.

**Page header pattern** used by every dashboard page: a title in the condensed display face on the left, an optional supporting line beneath it in `--ink-2`, and an optional action slot on the right. Build it once as a reusable component.

**Responsive**: below 900px the sidebar is hidden and replaced by a hamburger button in a slim top bar; tapping it slides the same sidebar in from the left over a dimmed backdrop, closing on backdrop click, on Escape, and on navigation.

## 9. Placeholder page content

Create the four dashboard pages with the shell, the page header and a single empty state each. Real content arrives in the next task, so keep these deliberately thin.

- `/dashboard` student: title `Welcome back, <first name>`, supporting line `Here's what's coming up.`
- `/dashboard/registrations`: title `My Registrations`.
- `/dashboard/activity`: title `My Activity`, supporting line `Events you attended and hours logged.`
- `/dashboard` organizer: title `Dashboard`, supporting line `Your events at a glance.`
- `/dashboard/events`: title `My Events`, with a lime `Create event` button in the header action slot.

Each empty state uses the existing empty-state style: a heading, one grey explanatory line, and one action. Never render `0` as a headline number on any of these pages — use an em dash where a value is genuinely absent.

## 10. Accessibility

The sidebar is a `nav` with an accessible name. The active item carries `aria-current="page"`. The user menu button uses `aria-expanded` and closes on Escape. Persona cards and the role toggle are real `<button>` elements, and the toggle options carry `aria-pressed`. Every icon-only button has an `aria-label`. The mobile drawer traps focus while open and returns focus to the hamburger on close.

## 11. Verify before reporting

- Logging in as a student shows a three-item sidebar; logging in as an organizer shows a two-item sidebar.
- Opening `/dashboard/events` as a student redirects to `/dashboard`.
- Opening any `/dashboard` route with no session redirects to `/login`.
- Switching role from the user menu changes the sidebar immediately without a full reload.
- Refreshing the page keeps you logged in.
- `Reset demo data` returns the app to a logged-out state.
- Check 1280px, 768px and 375px.

## Report back

1. Every file created or changed.
2. The result of searching `src/` for `localStorage`: it must appear in `session.js` only. List any other file containing it.
3. Confirmation that no `.ts`/`.tsx` file, no Tailwind class and no new dependency was added.
4. Any item above you could not implement, and why.
