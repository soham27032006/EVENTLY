// Event dates are display strings like "Fri, 20 Sep 2026" (en-GB, with the
// seed's "Sep" instead of en-GB's "Sept"). Same style as toDisplayDate in
// OrgCreateEvent.
export const formatEventDate = (d) =>
  d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep')
