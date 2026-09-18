const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
]

export function dayNumber(iso) {
  return new Date(iso).getDate()
}

export function monthShort(iso) {
  return MONTHS[new Date(iso).getMonth()]
}

function formatClock(iso) {
  const d = new Date(iso)
  let h = d.getHours()
  const m = d.getMinutes()
  const suffix = h >= 12 ? 'PM' : 'AM'
  h = h % 12
  if (h === 0) h = 12
  const mm = m === 0 ? '' : `:${String(m).padStart(2, '0')}`
  return `${h}${mm} ${suffix}`
}

export function timeRange(startIso, endIso) {
  return `${formatClock(startIso)} – ${formatClock(endIso)}`
}
