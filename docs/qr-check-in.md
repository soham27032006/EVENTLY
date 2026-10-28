# QR check-in

A student shows the ticket QR on their phone. An organiser scans it with a different phone and the attendee is checked in. There is no backend, so the QR itself carries everything check-in needs.

## Payload format

`EVTL1.<base64url(UTF-8 JSON)>.<checksum>`

| Key | Meaning |
| --- | --- |
| `v` | Payload version (`1`) |
| `eid` | Event id |
| `etitle` | Event title (trimmed, max 40 characters and 60 UTF-8 bytes) |
| `edate` | Event date as shown in the app |
| `rid` | Registration id |
| `name` | Attendee name (trimmed, max 40 characters and 60 UTF-8 bytes) |
| `email` | Attendee email (lowercased) |
| `code` | Ticket code, e.g. `EVT-AB12CD` |
| `iat` | Issued-at time, Unix seconds |

Example (281 characters):

```
EVTL1.eyJ2IjoxLCJlaWQiOiIyIiwiZXRpdGxlIjoiQnVpbGQgTmlnaHQg4oCUIEhhY2thdGhvbiIsImVkYXRlIjoiU2F0LCAyMSBTZXAgMjAyNiIsInJpZCI6InJlZy0xNzI2ODUxMjM0NTY3IiwibmFtZSI6IlNhcmEgTWVodGEiLCJlbWFpbCI6InNhcmEubWVodGFAY29sbGVnZS5lZHUuaW4iLCJjb2RlIjoiRVZULUFCMTJDRCIsImlhdCI6MTcyNjg1MTIzNH0.0lo0ugc
```

The QR uses error correction level M. Level H made the code too dense to scan reliably off a phone screen.

Title and name are cut to 40 characters and 60 UTF-8 bytes, so non-Latin names (2–3 bytes per character) can't push the QR to a much denser version. When the event exists on the scanning device, the scanner stores and shows its full title and date instead of the clipped `etitle`.

Encode, decode and validate live in `src/utils/ticket.js`, which both `QRTicketModal` and the scanner use.

### Integrity check

The checksum is FNV-1a (32-bit) over a fixed salt plus `EVTL1.<base64url>`. It rejects hand-edited or corrupted QRs. It is **not** security: the salt ships in the client bundle, so anyone can produce a valid checksum. Real signing needs a server and is out of scope.

### Old tickets

QRs in the old `EVENTLY:<code>:<eventId>` format are still accepted, but only when the matching registration exists on the scanning device. Otherwise the scanner shows "Old ticket format" and asks the attendee to reopen their ticket, which regenerates the new QR.

## Scanner

- `/org/check-in` scans tickets for any event. It opens from "Scan Ticket" on the organiser dashboard.
- `/org/events/:id/check-in` only accepts tickets for that event. It opens from "Scan tickets" on the manage-event page.

Both routes are guarded by `OrgRoute`. The camera uses `getUserMedia` with the rear camera, decodes with the native `BarcodeDetector` when available and falls back to `jsqr`. The stream and frame loop stop after a scan and when leaving the page.

The scanner shows guidance for: insecure context (no HTTPS), browser without camera support, permission denied, no camera, camera busy, invalid or tampered QR, ticket for another event, and already checked in (with the original time).

Manual entry accepts a ticket code but only works for tickets registered on the scanning device.

## Check-in records

Stored on the scanning device in `localStorage['evently-checkins']` by `src/context/CheckInsContext.jsx`:

```js
{ ticketCode, registrationId, eventId, eventTitle, eventDate, name, email,
  checkedInAt /* ISO string */, method /* 'qr' | 'manual' | 'legacy' */ }
```

Records are unique per `eventId` + `ticketCode`. `useCheckIns()` exposes `checkIns`, `addCheckIn`, `getCheckIn`, `isCheckedIn(eventId, ticketCode)`, `getCheckInsForEvent(eventId)` and `getCheckInsForEmail(email)`. Certificates are issued from these records; see `docs/certificates.md`.

## Testing on two phones over HTTPS

Phone browsers only allow the camera on HTTPS (or `localhost`), so plain `http://<LAN-IP>` won't work. `npm run dev:https` uses `@vitejs/plugin-basic-ssl` to serve with a self-signed certificate. The plugin is loaded only by that command; `npm run dev` and `npm run build` don't use it.

1. Connect the PC and both phones to the same Wi-Fi.
2. Run `npm run dev:https`. If port 8443 is busy, run `$env:PORT='8444'; npm run dev:https` in PowerShell.
3. Find the PC's LAN IP with `ipconfig` (e.g. `10.30.77.245`) and open `https://<ip>:<port>` on each phone, using the port you started on (8443 by default). Accept the certificate warning.
4. On phone A, sign in as a student, register for an upcoming seed event (e.g. "Build Night — Hackathon"; past events can't be registered) and open the ticket.
5. On phone B, sign in as an organiser, open **My Events → Scan Ticket** (or **Manage → Scan tickets**), allow the camera, and scan phone A's screen.
6. If the phones can't reach the PC, allow Node.js through Windows Firewall on private networks.

Use a seed event for the test. Events created by an organiser exist only on that organiser's device, so a student on another phone can't see them.

The deployed site is already served over HTTPS, so no extra setup is needed there.

## Limitations

- The integrity check is client-side tamper detection only. Tickets can be forged by anyone who reads the code.
- The payload is base64, not encrypted. Anyone who scans or photographs a ticket QR, or gets the downloaded PNG, can read the attendee's name and email.
- Check-ins stay on the scanning device until a backend exists. Two organiser phones don't share check-ins.
- Organiser-created events are stored only on the organiser's device.
- Checking in does not mark the student's registration as "Attended" on their own device.
- Manual entry works only for registrations stored on the scanning device.
