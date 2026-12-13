// Runnable self-check for eventDate.js: `node src/utils/eventDate.check.js`.
// Not imported by the app, so Vite never bundles it.
import assert from 'node:assert/strict'
import { eventStartMinutes, isRegistrationClosed } from './eventDate.js'

assert.equal(eventStartMinutes('6:00 PM – 9:00 PM'), 18 * 60)
assert.equal(eventStartMinutes('12:00 PM – 6:00 PM'), 12 * 60)
assert.equal(eventStartMinutes('12:30 AM - 2:00 AM'), 30)
assert.equal(eventStartMinutes('6:30 AM – 8:00 AM'), 6 * 60 + 30)
assert.equal(eventStartMinutes('TBC'), null)
assert.equal(eventStartMinutes(undefined), null)

const now = Date.parse('Mon, 14 Dec 2026') + 10 * 3600_000 // 10:00 AM, 14 Dec 2026
// The past Oct events from the bug report: closed.
assert.equal(isRegistrationClosed({ date: 'Fri, 30 Oct 2026', time: '6:00 PM – 9:00 PM' }, now), true)
assert.equal(isRegistrationClosed({ date: 'Fri, 30 Oct 2026', time: '1:00 PM – 8:00 PM' }, now), true)
assert.equal(isRegistrationClosed({ date: 'Sat, 31 Oct 2026', time: '6:00 PM – 9:00 PM' }, now), true)
// Upcoming Dec events: open.
assert.equal(isRegistrationClosed({ date: 'Fri, 18 Dec 2026', time: '6:30 AM – 8:00 AM' }, now), false)
assert.equal(isRegistrationClosed({ date: 'Mon, 21 Dec 2026', time: '2:00 PM – 5:00 PM' }, now), false)
// Same day: closes at the start time.
assert.equal(isRegistrationClosed({ date: 'Mon, 14 Dec 2026', time: '11:00 AM – 1:00 PM' }, now), false)
assert.equal(isRegistrationClosed({ date: 'Mon, 14 Dec 2026', time: '9:00 AM – 1:00 PM' }, now), true)
// No readable time: closes when the event day ends. No readable date: open.
assert.equal(isRegistrationClosed({ date: 'Mon, 14 Dec 2026', time: 'TBC' }, now), false)
assert.equal(isRegistrationClosed({ date: 'Sun, 13 Dec 2026' }, now), true)
assert.equal(isRegistrationClosed({ date: 'TBC', time: '6:00 PM – 9:00 PM' }, now), false)

console.log('eventDate checks passed')
