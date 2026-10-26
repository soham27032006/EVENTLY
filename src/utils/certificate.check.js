// Runnable self-check for certificate.js: `node src/utils/certificate.check.js`.
// Not imported by the app, so Vite never bundles it.
import assert from 'node:assert/strict'
import { encodeCertificate, decodeCertificate, buildVerifyUrl, CERT_PREFIX } from './certificate.js'
import { encodeTicket, toBase64Url, checksum } from './ticket.js'

const base = {
  eventId: '2',
  eventTitle: 'Build Night — Hackathon',
  eventDate: 'Sat, 21 Sep 2026',
  category: 'Tech',
  name: 'Sara Mehta',
  email: 'Sara.Mehta@College.edu.in',
  ticketCode: 'evt-c3wbhz',
  checkedInAt: '2026-10-26T12:01:30.789Z',
  issuedAt: Date.parse('2026-10-26T13:00:00.456Z'),
  issuerName: 'Soham Sahu',
}

// (a) round-trip
const p = encodeCertificate(base)
const d = decodeCertificate(p)
assert.equal(d.ok, true)
assert.deepEqual(d.cert, {
  version: 1,
  cid: d.cert.cid,
  eventId: '2',
  eventTitle: 'Build Night — Hackathon',
  eventDate: 'Sat, 21 Sep 2026',
  category: 'Tech',
  name: 'Sara Mehta',
  email: 'sara.mehta@college.edu.in',
  ticketCode: 'EVT-C3WBHZ',
  checkedInAt: Date.parse('2026-10-26T12:01:30.000Z'),
  issuedAt: Date.parse('2026-10-26T13:00:00.000Z'),
  issuer: 'Soham Sahu',
})
assert.match(d.cert.cid, /^EVC-[0-9A-Z]{7}$/)

// (b) tampering: one character changed anywhere is rejected
const [pre, b64, sum] = p.split('.')
const flip = (s, i) => s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1)
const mid = Math.floor(b64.length / 2)
assert.equal(decodeCertificate(`${pre}.${flip(b64, mid)}.${sum}`).reason, 'tampered')
assert.equal(decodeCertificate(`${pre}.${flip(b64, b64.length - 1)}.${sum}`).reason, 'tampered')
assert.equal(decodeCertificate(`${pre}.${b64}.${flip(sum, sum.length - 1)}`).reason, 'tampered')

// (c) other rejections
const ticket = encodeTicket({ eventId: '2', eventTitle: 'x', eventDate: 'y', registrationId: 'r', name: 'n', email: 'e@x.edu.in', ticketCode: 'EVT-1' })
assert.equal(decodeCertificate(ticket).reason, 'unrecognised')
assert.equal(decodeCertificate('').reason, 'empty')
assert.equal(decodeCertificate(undefined).reason, 'empty')
assert.equal(decodeCertificate('EVCT2.x.y').reason, 'unsupported-version')
assert.equal(decodeCertificate('E'.repeat(1025)).reason, 'malformed')
assert.equal(decodeCertificate(`${pre}.${b64}`).reason, 'malformed')

// (d) correct checksum but cid not matching eid+code is malformed
const forged = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'))
forged.cid = 'EVC-0000000'
const forgedBody = `${CERT_PREFIX}.${toBase64Url(JSON.stringify(forged))}`
assert.equal(decodeCertificate(`${forgedBody}.${checksum(forgedBody)}`).reason, 'malformed')

// (d2) correct checksum and cid but an over-long free-text field is malformed
const longName = { ...forged, cid: d.cert.cid, name: 'A'.repeat(300) }
const longBody = `${CERT_PREFIX}.${toBase64Url(JSON.stringify(longName))}`
assert.equal(decodeCertificate(`${longBody}.${checksum(longBody)}`).reason, 'malformed')
// a genuine cut that ends on a space still decodes
assert.equal(decodeCertificate(encodeCertificate({ ...base, eventTitle: 'x'.repeat(39) + ' tail' })).ok, true)

// (e) Hindi and emoji names truncate on code-point boundaries and still decode
const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/
for (const name of ['अनन्या कृष्णमूर्ति वेंकटरमन सुब्रमण्यम', '🎉'.repeat(30)]) {
  const r = decodeCertificate(encodeCertificate({ ...base, name }))
  assert.equal(r.ok, true)
  const got = r.cert.name
  assert.ok([...got].length <= 40, 'max 40 code points')
  assert.ok(Buffer.byteLength(got, 'utf8') <= 60, 'max 60 UTF-8 bytes')
  assert.ok(name.trim().startsWith(got), 'prefix of input')
  assert.ok(got.length > 0)
  assert.ok(!loneSurrogate.test(got), 'no lone surrogate')
}
assert.equal(decodeCertificate(encodeCertificate({ ...base, name: '🎉'.repeat(30) })).cert.name, '🎉'.repeat(15))

// (f) cid is stable per eventId + ticketCode; payload changes with issuedAt
const p2 = encodeCertificate({ ...base, issuedAt: base.issuedAt + 60_000 })
assert.notEqual(p2, p)
assert.equal(decodeCertificate(p2).cert.cid, d.cert.cid)
assert.notEqual(decodeCertificate(encodeCertificate({ ...base, ticketCode: 'EVT-OTHER1' })).cert.cid, d.cert.cid)

// (g) verify URL
assert.equal(buildVerifyUrl(p, 'https://x.test'), 'https://x.test/verify#c=' + p)

console.log('certificate.js self-check passed')
