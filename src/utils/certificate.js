// Self-contained attendance certificate, issued on the organiser's device from a
// real check-in record and carried to the student as a verify link / QR.
//
// Format: EVCT1.<base64url(UTF-8 JSON)>.<checksum>
// JSON keys (short, so the verify QR stays scannable):
//   v, cid, eid, etitle, edate, ecat, name, email, code (ticket code),
//   cin (checked-in, unix seconds), iss (issued, unix seconds), by (issuing organiser)
//
// Integrity check only, NOT proof of authenticity. The checksum detects edited or
// corrupted payloads, but its salt ships in the client bundle, so anyone can mint
// a valid-looking certificate. Real signed verification is a future server
// feature (Phase 3). The checksum input includes the EVCT1 prefix, so a ticket
// body can never validate as a certificate.
import { clip, toBase64Url, fromBase64Url, checksum, isNonEmptyString } from './ticket.js'

export const CERT_PREFIX = 'EVCT1'
const CERT_VERSION = 1
// Real payloads are ~350 chars; anything far longer is rejected before parsing.
export const MAX_PAYLOAD_CHARS = 1024

const toSeconds = (x) => Math.floor(new Date(x).getTime() / 1000)

// Deterministic: one id per "this ticket attended this event", so re-issuing (even
// from another organiser device) gives the same cid and student-side dedupe works.
// ponytail: 32-bit hash, collisions become plausible past ~10k certificates.
// Phase 3 server would assign ids.
export function certificateId(eventId, ticketCode) {
  const eid = String(eventId ?? '').trim()
  const code = String(ticketCode ?? '').trim().toUpperCase()
  return `EVC-${checksum(`cert|${eid}|${code}`).toUpperCase()}`
}

// Award / personalised certificates (optional keys t:'award', aw, an, dsg).
// One award per attendee per event, so re-issuing replaces it (same cid).
// Payloads without `t` are attendance certificates, so older links still verify.
export function awardCertificateId(eventId, ticketCode) {
  const eid = String(eventId ?? '').trim()
  const code = String(ticketCode ?? '').trim().toUpperCase()
  return `EVA-${checksum(`award|${eid}|${code}`).toUpperCase()}`
}

export const AWARD_PRESETS = ['1st place', '2nd place', '3rd place', 'Winner', 'Runner-up', 'Best Design', 'Special mention']

// Seal colour for an award title: gold, silver, bronze, or purple.
export function awardTier(title) {
  const t = String(title ?? '').toLowerCase()
  if (/\b(1st|first)\b|winner|champion|gold/.test(t)) return 'gold'
  if (/\b(2nd|second)\b|runner|silver/.test(t)) return 'silver'
  if (/\b(3rd|third)\b|bronze/.test(t)) return 'bronze'
  return 'purple'
}

const DESIGN_ID_RE = /^[A-Za-z0-9-]{1,40}$/

export function encodeCertificate({
  eventId,
  eventTitle,
  eventDate,
  category,
  name,
  email,
  ticketCode,
  checkedInAt,
  issuedAt = Date.now(),
  issuerName,
  awardTitle,
  awardNote,
  designId,
}) {
  const eid = String(eventId ?? '').trim()
  const code = String(ticketCode ?? '').trim().toUpperCase()
  const aw = clip(awardTitle)
  const award = aw
    ? {
        t: 'award',
        aw,
        ...(clip(awardNote) ? { an: clip(awardNote) } : {}),
        ...(DESIGN_ID_RE.test(String(designId ?? '')) ? { dsg: String(designId) } : {}),
      }
    : {}
  const json = JSON.stringify({
    v: CERT_VERSION,
    cid: aw ? awardCertificateId(eid, code) : certificateId(eid, code),
    eid,
    etitle: clip(eventTitle),
    edate: String(eventDate ?? '').trim(),
    ecat: clip(category),
    name: clip(name),
    email: String(email ?? '').trim().toLowerCase(),
    code,
    cin: toSeconds(checkedInAt),
    iss: toSeconds(issuedAt),
    by: clip(issuerName),
    ...award,
  })
  const body = `${CERT_PREFIX}.${toBase64Url(json)}`
  return `${body}.${checksum(body)}`
}

// Free-text fields must be within clip()'s caps, so a minted payload can't carry
// a 900-char name. Compared with trim() because clip() of a genuine (already
// clipped) value only drops trailing whitespace left at the cut.
const fitsClip = (s) => typeof s === 'string' && clip(s) === s.trim()

function validFields(o) {
  return (
    !!o &&
    typeof o === 'object' &&
    o.v === CERT_VERSION &&
    isNonEmptyString(o.cid) &&
    isNonEmptyString(o.eid) &&
    isNonEmptyString(o.name) &&
    isNonEmptyString(o.email) &&
    isNonEmptyString(o.code) &&
    fitsClip(o.name) &&
    fitsClip(o.etitle) &&
    typeof o.edate === 'string' &&
    fitsClip(o.ecat) &&
    fitsClip(o.by) &&
    Number.isFinite(o.cin) &&
    Number.isFinite(o.iss) &&
    validKind(o)
  )
}

function validKind(o) {
  if (o.t === undefined) return o.cid === certificateId(o.eid, o.code)
  return (
    o.t === 'award' &&
    isNonEmptyString(o.aw) &&
    fitsClip(o.aw) &&
    (o.an === undefined || (isNonEmptyString(o.an) && fitsClip(o.an))) &&
    (o.dsg === undefined || (typeof o.dsg === 'string' && DESIGN_ID_RE.test(o.dsg))) &&
    o.cid === awardCertificateId(o.eid, o.code)
  )
}

// Input is untrusted (it comes from a URL). Returns { ok: true, cert } or
// { ok: false, reason: 'empty' | 'malformed' | 'unrecognised' | 'unsupported-version' | 'tampered' }.
export function decodeCertificate(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return { ok: false, reason: 'empty' }
  if (text.length > MAX_PAYLOAD_CHARS) return { ok: false, reason: 'malformed' }

  const parts = text.split('.')
  if (parts.length !== 3) {
    return { ok: false, reason: /^EVCT\d+\./.test(text) ? 'malformed' : 'unrecognised' }
  }
  const [prefix, b64, sum] = parts
  if (prefix !== CERT_PREFIX) {
    return { ok: false, reason: /^EVCT\d+$/.test(prefix) ? 'unsupported-version' : 'unrecognised' }
  }
  if (!/^[A-Za-z0-9_-]+$/.test(b64)) return { ok: false, reason: 'malformed' }
  if (sum !== checksum(`${prefix}.${b64}`)) return { ok: false, reason: 'tampered' }

  let o
  try {
    o = JSON.parse(fromBase64Url(b64))
  } catch {
    return { ok: false, reason: 'malformed' }
  }
  if (!validFields(o)) return { ok: false, reason: 'malformed' }

  return {
    ok: true,
    cert: {
      version: o.v,
      cid: o.cid,
      eventId: o.eid,
      eventTitle: o.etitle,
      eventDate: o.edate,
      category: o.ecat,
      name: o.name,
      email: o.email.toLowerCase(),
      ticketCode: o.code,
      checkedInAt: o.cin * 1000,
      issuedAt: o.iss * 1000,
      issuer: o.by,
      type: o.t === 'award' ? 'award' : 'attendance',
      awardTitle: o.aw ?? '',
      awardNote: o.an ?? '',
      designId: o.dsg ?? '',
    },
  }
}

// Hash fragment: the payload never reaches server logs and needs no server routing.
export function buildVerifyUrl(payload, origin = window.location.origin) {
  return `${origin}/verify#c=${payload}`
}
