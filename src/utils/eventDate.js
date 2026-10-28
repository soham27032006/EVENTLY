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
