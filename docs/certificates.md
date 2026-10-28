# Certificates and Activity Passport

Only attendees who were checked in can get a certificate. The organiser issues it on the scanning device, where the check-in lives, and sends it to the student as a link or QR. The student opens it on their own device, verifies it and adds it to their Activity Passport. There is no backend and no sync between devices.

## Payload format

`EVCT1.<base64url(UTF-8 JSON)>.<checksum>`, built with the same helpers as the ticket (`clip`, `toBase64Url`, `fromBase64Url`, `checksum` exported from `src/utils/ticket.js`).

| Key | Meaning |
| --- | --- |
| `v` | Payload version (`1`) |
| `cid` | Certificate id, `EVC-` + 7 base36 characters (see below) |
| `eid` | Event id |
| `etitle` | Event title (trimmed, max 40 characters and 60 UTF-8 bytes) |
| `edate` | Event date as shown in the app |
| `ecat` | Event category (same 40/60 cap) |
| `name` | Attendee name (same 40/60 cap) |
| `email` | Attendee email (lowercased) |
| `code` | Ticket code (uppercased), e.g. `EVT-C3WBHZ` |
| `cin` | Checked-in time, Unix seconds |
| `iss` | Issued time, Unix seconds |
| `by` | Issuing organiser's name (same 40/60 cap) |

Truncation cuts on code-point boundaries, so emoji and Devanagari are never split into broken characters.

Example (338 characters):

```
EVCT1.eyJ2IjoxLCJjaWQiOiJFVkMtMTJZMVI3WSIsImVpZCI6IjIiLCJldGl0bGUiOiJCdWlsZCBOaWdodCDigJQgSGFja2F0aG9uIiwiZWRhdGUiOiJTYXQsIDIxIFNlcCAyMDI2IiwiZWNhdCI6IlRlY2giLCJuYW1lIjoiU2FyYSBNZWh0YSIsImVtYWlsIjoic2FyYS5tZWh0YUBjb2xsZWdlLmVkdS5pbiIsImNvZGUiOiJFVlQtQzNXQkhaIiwiY2luIjoxNzkzMDE2MDYwLCJpc3MiOjE3OTMwMTc4MDAsImJ5IjoiU29oYW0gU2FodSJ9.041cnii
```

The verify QR encodes the whole verify URL (about 370–380 characters with a typical origin), which is QR version 15 at error correction level M.

`src/utils/certificate.js` exposes `encodeCertificate`, `decodeCertificate` (returns `{ ok: true, cert }` or `{ ok: false, reason }` with `empty`, `malformed`, `unrecognised`, `unsupported-version` or `tampered`) and `buildVerifyUrl(payload)`. `decodeCertificate` treats its input as untrusted: it rejects anything over 1024 characters, checks the base64url charset and the checksum before parsing, validates every field's type, rejects free-text fields (`etitle`, `name`, `ecat`, `by`) longer than the 40/60 cap, and rejects a payload whose `cid` doesn't match its `eid` + `code`.

### Certificate id

`cid = 'EVC-' + checksum('cert|' + eid + '|' + CODE)`. It is deterministic: one attendance (this ticket at this event) always gets the same id, even if the organiser clears storage or a second organiser device issues it. That makes student-side dedupe work without coordination. Re-issuing on the same device returns the stored certificate, so the link and QR stay identical. A fresh encode of the same attendance has the same `cid` but a different payload string, because `iss` changes.

The id is a 32-bit hash, so collisions become plausible past roughly 10,000 certificates. A Phase 3 server would assign ids.

## Verify URL

`${window.location.origin}/verify#c=<payload>`

The payload sits in the hash fragment, so browsers never send it to the server: it doesn't show up in server logs, and the host only has to serve the app shell for `/verify`.

## Flow

1. **Check in (organiser device).** The organiser scans the student's ticket as described in `docs/qr-check-in.md`.
2. **Issue (organiser device).** Manage event → **Check-ins** tab. Each checked-in row has **Issue certificate**, and the header has **Issue to all checked-in**. Both are offered only when `useCheckIns().isCheckedIn(eventId, ticketCode)` is true, and `issueCertificate` itself refuses anyone without a check-in record. The **Attendees** tab never offers issuing. Issued certificates are stored in `localStorage['evently-issued-certificates']` as `{ cid, eventId, ticketCode, payload, issuedAt }`, one per event + ticket.
3. **Share.** The certificate modal shows a preview (event, name, date, category, check-in time, issuer, cid), the verify QR and the link. Buttons: **Copy link**, **Share** (only where `navigator.share` exists), **Download PNG** (the verify QR, 720 px) and **Show QR full-screen**, so the student can scan it at the venue. The read-only link field is the fallback where the clipboard API isn't available (plain `http://` on a LAN IP is not a secure context).
4. **Verify (any device, no login).** `/verify` is public. It decodes the hash and shows one of:
   - **Valid:** certificate details and "Integrity check passed".
   - **Confirmed:** additionally "Confirmed by issuer's check-in record", when this device holds the matching check-in (same email) and an issued-certificate record whose stored payload is identical to the one in the link. In practice only the issuing organiser device can show it. An edited payload with a recomputed checksum keeps its `cid`, so the full-payload comparison is what stops it showing as Confirmed.
   - **Invalid:** a clear error for a missing, unreadable, unrecognised, newer-version or tampered payload.

   Every state shows the note that the certificate is integrity-checked, not cryptographically signed yet. **Print certificate** prints it on A4.
5. **Import (student device).** **Add to my Activity Passport**:
   - Signed out: goes to student login, then straight back to the same verify URL with the hash intact.
   - Signed in as the student whose email matches `cert.email` (case-insensitive): imports it.
   - Signed in with another email: blocked, naming the account the certificate belongs to.
   - Organiser account: the button is hidden.
   - Already imported: "In your passport" with a link to the Passport.

   Imported certificates are stored in `localStorage['evently-certificates']` as `{ ownerEmail, cid, payload, importedAt }`, deduped by owner + cid. The raw payload is stored and re-validated with `decodeCertificate` on every load; only payloads that pass are stored or shown.
6. **Passport (student device).** `/passport`, linked from the sidebar ("Passport") and from the Profile card in Settings. It lists attended events from imported certificates only (title, date, category, check-in time, a Verify link per row), with a summary: total attended, breakdown by category, first and latest event. **Awaiting certificate** lists past registrations (event date before today) that have no imported certificate, labelled "Not verified", with the hint "Ask the organiser for your certificate link". **Print transcript** prints the certificate-backed part only; the Awaiting section is never printed.

The Passport is a separate page rather than part of Settings because Settings is shared by both roles and is account-only, and printing the transcript should print only the transcript. It isn't part of Activity because Activity's stats are registration-based.

### Login return

The Verify page navigates to `/login/student` with `state: { from: pathname + hash }`. `StudentLogin` returns there after sign-in, but only for same-origin paths (starting with `/`, not `//`). Router state can't be set from a crafted link, so this isn't an open redirect. Pressing Back to the role chooser drops the return target.

## Trust model

- The checksum is FNV-1a (32-bit) over a fixed salt plus `EVCT1.<base64url>`. It detects edited or corrupted payloads. It is **not** proof of authenticity: the salt ships in the client bundle, so anyone who reads the code can mint a certificate that passes. The UI says so on the certificate modal and on every Verify state.
- "Confirmed" is stronger, but only on the issuing device, because it compares the link's payload byte-for-byte against the payload that device issued (and the check-in record's email). If the organiser cleared storage and re-issued, an old link shows only "Valid" there.
- Real signed verification (a server-held key, a public verify endpoint) is a future server feature, Phase 3.
- The payload is base64, not encrypted. Anyone with the link or QR can read the attendee's name, email and ticket code.
- There is no revocation or editing. A certificate link stays valid as long as it decodes.

## Deep links on the deployed site

`main/make/deploy` runs `pnpm run build`, then `figma make deploy --build-dir dist`, so the site is hosted by Figma. `main/make/site.json` only has `title`, `description`, `robots` and `accessibility`, and the `figmaSiteConfiguration` plugin in `vite.config.js` reads only title, description, icons, openGraph, language, analytics, custom scripts and robots. There is no rewrite or redirect setting to add, and no file in this repo that the host is known to read for one, so no `_redirects`, `404.html` or `vercel.json` was added.

- Vite dev and `vite preview` serve `index.html` for `/verify` (checked: 200 on the dev server).
- The deployed site can't be checked from here: the `figma` CLIs aren't installed locally. `main/make/analyze-routes` runs `figma-analyze routes`, which suggests the platform discovers client routes, but a [Figma forum thread](https://forum.figma.com/ask-the-community-7/subpages-return-404-when-accessed-directly-figma-make-static-site-42498) reports 404s on direct subpage loads of Figma Make sites.
- The app already relies on deep links (`/events/:slug`, `/login/student`), so `/verify` behaves like those. After deploying, open a `/verify#c=…` link directly. If it 404s, the host needs an SPA fallback that this repo can't configure. The payload is in the hash, so it never reaches the server either way.

## Testing

Payload logic:

```
node src/utils/certificate.check.js
```

It checks the round-trip, tampering (one changed character anywhere), the other rejection reasons, a forged cid with a valid checksum, Hindi and emoji names surviving truncation, cid stability and the verify URL.

Two devices (or two isolated browser profiles), using a seed event such as "Build Night — Hackathon":

1. Student device: sign in as a student, register for the event, open the ticket.
2. Organiser device: sign in as an organiser, check the ticket in (see `docs/qr-check-in.md`), then Manage → Check-ins → **Issue certificate**.
3. Student device: scan the certificate QR (or open the link) → Verify page shows "Integrity check passed" → **Add to my Activity Passport** → it appears in **Passport**.
4. Organiser device: open the same link → "Confirmed by issuer's check-in record".

Seed event dates are set relative to the day the app loads (`src/data/events.js`). Upcoming: Build Night +7 days, Design Jam +9, Sunrise Yoga +4. Past: After Hours DJ Night −6, Campus Culture Festival −3, Open Mic Night −10. Build Night is therefore always upcoming for this test.

Past events can't be registered. Check-in and issuing don't depend on the date, so an existing registration for a past event can still be checked in and certified, and the Passport lists it. Awaiting certificate shows past registrations that have no certificate.

For phones on the LAN, use `npm run dev:https` as described in the HTTPS section of `docs/qr-check-in.md`.

## Limitations

- No cross-device sync: check-ins and issued certificates stay on the organiser device, imported certificates on the student device.
- No revoking or editing certificates.
- The integrity check is client-side; certificates can be forged by anyone who reads the code.
- The cid is a 32-bit hash (collisions plausible past about 10,000 certificates).
- "Awaiting certificate" is built from the student's own registrations and is not verified attendance.
