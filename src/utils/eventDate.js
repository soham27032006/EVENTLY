// Event dates are display strings like "Fri, 20 Sep 2026" (en-GB, with the
// seed's "Sep" instead of en-GB's "Sept"). Same style as toDisplayDate in
// OrgCreateEvent.
export const formatEventDate = (d) =>
  d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep')

// Past = the event day has ended (same rule as isActiveEvent in
// subscription.js). An unparseable date ("TBC") never counts as past.
export function hasEventPassed(event, now = Date.now()) {
  const t = Date.parse(event?.date)
  return Number.isFinite(t) && t + 86_400_000 <= now
}

// Start time from strings like "6:00 PM – 9:00 PM" or "10:00 AM-10:00 PM",
// as minutes after midnight. Returns null when there is no readable start.
export function eventStartMinutes(time) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i.exec(String(time ?? '').split(/\s*[–—-]\s*/)[0])
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2] ?? 0)
  const ap = m[3]?.toUpperCase()
  if (ap === 'PM' && h < 12) h += 12
  if (ap === 'AM' && h === 12) h = 0
  return h < 24 && min < 60 ? h * 60 + min : null
}

// Registration closes when the event starts. Without a readable start time it
// falls back to the end of the event day (hasEventPassed). "TBC" stays open.
export function isRegistrationClosed(event, now = Date.now()) {
  const day = Date.parse(event?.date)
  if (!Number.isFinite(day)) return false
  const start = eventStartMinutes(event?.time)
  return start === null ? hasEventPassed(event, now) : day + start * 60_000 <= now
}

// Status badge shown instead of the stored status once registration closed.
export const closedStatus = { label: 'Closed', variant: 'danger' }