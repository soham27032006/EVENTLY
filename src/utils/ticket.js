// Self-contained ticket payload shared by the QR generator (QRTicketModal) and
// the organiser scanner (OrgCheckIn). The QR carries everything check-in needs,
// so a scanner on another device does not need the student's registration.
//
// Format: EVTL1.<base64url(UTF-8 JSON)>.<checksum>
// JSON keys (kept short so the QR stays scannable off a phone screen):
//   v, eid, etitle, edate, rid, name, email, code, iat (unix seconds)
// clip/base64url/checksum are also used by certificate.js.

export const TICKET_PREFIX = 'EVTL1'
export const LEGACY_PREFIX = 'EVENTLY:'

// Title and name are capped by characters (code points, so emoji and accents are
// never split) and by UTF-8 bytes, so non-Latin text can't make the QR too dense.
export const MAX_TEXT_CHARS = 40
export const MAX_TEXT_BYTES = 60

const TICKET_VERSION = 1
const CHECKSUM_SALT = 'evently-ticket|'

export function clip(s) {
  const encoder = new TextEncoder()
  let out = ''
  let chars = 0
  let bytes = 0
  for (const ch of String(s ?? '').trim()) {
    const size = encoder.encode(ch).length
    if (chars + 1 > MAX_TEXT_CHARS || bytes + size > MAX_TEXT_BYTES) break
    out += ch
    chars += 1
    bytes += size
  }
  return out
}

export function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

// Tamper-detection only, NOT security. The salt is in the public client bundle,
// so anyone can mint a valid checksum. It exists to reject hand-edited or
// corrupted QR codes. Real protection needs a server-side signature (out of scope).
// The hash covers the transmitted base64url text, which encodes every field, so a
// one-character edit anywhere in the payload is rejected.
export function checksum(text) {
  const input = CHECKSUM_SALT + text
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

export function encodeTicket({
  eventId,
  eventTitle,
  eventDate,
  registrationId,
  name,
  email,
  ticketCode,
  issuedAt = Date.now(),
}) {
  const json = JSON.stringify({
    v: TICKET_VERSION,
    eid: String(eventId ?? '').trim(),
    etitle: clip(eventTitle),
    edate: String(eventDate ?? '').trim(),
    rid: String(registrationId ?? '').trim(),
    name: clip(name),
    email: String(email ?? '').trim().toLowerCase(),
    code: String(ticketCode ?? '').trim().toUpperCase(),
    iat: Math.floor(issuedAt / 1000),
  })
  const body = `${TICKET_PREFIX}.${toBase64Url(json)}`
  return `${body}.${checksum(body)}`
}

export const isNonEmptyString = (x) => typeof x === 'string' && x.length > 0

export function validateTicketFields(obj) {
  return (
    !!obj &&
    typeof obj === 'object' &&
    obj.v === TICKET_VERSION &&
    isNonEmptyString(obj.eid) &&
    isNonEmptyString(obj.rid) &&
    isNonEmptyString(obj.name) &&
    isNonEmptyString(obj.email) &&
    isNonEmptyString(obj.code) &&
    typeof obj.etitle === 'string' &&
    typeof obj.edate === 'string' &&
    Number.isFinite(obj.iat)
  )
}

export function decodeTicket(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return { ok: false, error: 'empty' }

  const legacy = /^EVENTLY:([^:]+):(.+)$/.exec(text)
  if (legacy) {
    return {
      ok: true,
      format: 'legacy',
      ticket: { ticketCode: legacy[1].trim().toUpperCase(), eventId: legacy[2].trim() },
    }
  }

  const parts = text.split('.')
  if (parts.length !== 3) {
    return { ok: false, error: /^EVTL\d+\./.test(text) ? 'malformed' : 'unrecognised' }
  }
  const [prefix, b64, sum] = parts
  if (prefix !== TICKET_PREFIX) {
    return { ok: false, error: /^EVTL\d+$/.test(prefix) ? 'unsupported-version' : 'unrecognised' }
  }
  if (!/^[A-Za-z0-9_-]+$/.test(b64)) return { ok: false, error: 'malformed' }
  if (sum !== checksum(`${prefix}.${b64}`)) return { ok: false, error: 'tampered' }

  let obj
  try {
    obj = JSON.parse(fromBase64Url(b64))
  } catch {
    return { ok: false, error: 'malformed' }
  }
  if (!validateTicketFields(obj)) return { ok: false, error: 'malformed' }

  return {
    ok: true,
    format: 'v1',
    ticket: {
      version: obj.v,
      eventId: obj.eid,
      eventTitle: obj.etitle,
      eventDate: obj.edate,
      registrationId: obj.rid,
      name: obj.name,
      email: obj.email,
      ticketCode: obj.code,
      issuedAt: obj.iat * 1000,
    },
  }
}

export function isValidTicket(raw) {
  return decodeTicket(raw).ok
}
