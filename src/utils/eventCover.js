// Per-category photo pools. Each event picks from its category's pool
// deterministically by slug hash, so the same event always gets the same image
// but two events in the same category look different.
const CATEGORY_POOLS = {
  Music: [
    'https://images.unsplash.com/photo-1501386761578-eaa54b0de7a0?w=1200&q=85',
    'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=85',
    'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=85',
    'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=1200&q=85',
    'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=1200&q=85',
    'https://images.unsplash.com/photo-1493676304819-0d7a8d026dcf?w=1200&q=85',
  ],
  Tech: [
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=85',
    'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&q=85',
    'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=1200&q=85',
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&q=85',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=85',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=85',
  ],
  Arts: [
    'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85',
    'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&q=85',
    'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=1200&q=85',
    'https://images.unsplash.com/photo-1542744094-3a31f272c490?w=1200&q=85',
    'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=1200&q=85',
    'https://images.unsplash.com/photo-1545987796-200677ee1011?w=1200&q=85',
  ],
  Sports: [
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=85',
    'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1200&q=85',
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&q=85',
    'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=1200&q=85',
    'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=1200&q=85',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=85',
  ],
  Social: [
    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=85',
    'https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=1200&q=85',
    'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=1200&q=85',
    'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=1200&q=85',
    'https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?w=1200&q=85',
    'https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=1200&q=85',
  ],
  Food: [
    'https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=85',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=85',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=85',
    'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=1200&q=85',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=85',
    'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=1200&q=85',
  ],
}

// The old single-URL category defaults that map identically for every event.
// When detected, we replace them with a pool pick so events look different.
const STALE_DEFAULTS = new Set([
  'https://images.unsplash.com/photo-1501386761578-eaa54b0de7a0?w=1200&q=85',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=85',
  'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=85',
  'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=85',
  'https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=85',
])

// Locally hosted covers (public/events/, credits in public/events/CREDITS.md)
// for events whose original images were replaced. Seed events are keyed by
// slug; organiser-created events (stored in browser localStorage) by title,
// because their slugs are generated per event.
const LOCAL_COVER = (file) => `${import.meta.env.BASE_URL}events/${file}`
const COVER_BY_SLUG = {
  'build-night-hackathon': LOCAL_COVER('build-night-hackathon.jpg'),
  'morning-yoga-session': LOCAL_COVER('sunrise-yoga.jpg'),
  'open-mic-night': LOCAL_COVER('open-mic-night.jpg'),
  'design-jam': LOCAL_COVER('design-jam.jpg'),
}
const COVER_BY_TITLE = {
  'dj night': LOCAL_COVER('dj-night.jpg'),
  '24 hr hackathon': LOCAL_COVER('hackathon-24hr.jpg'),
  '8 hr hackathon': LOCAL_COVER('hackathon-8hr.jpg'),
}
const normTitle = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
function strHash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/**
 * Returns the best cover image URL for an event.
 * Priority:
 *   0. A locally hosted replacement cover (COVER_BY_SLUG / COVER_BY_TITLE)
 *   1. User-uploaded data URL (base64)
 *   2. A unique curated URL already on the event (not a stale category default)
 *   3. A pool photo chosen deterministically by event slug/id/title
 */
export function getEventCover(event) {
  // Replaced covers win over whatever image the event stored.
  const local = COVER_BY_SLUG[event?.slug] ?? COVER_BY_TITLE[normTitle(event?.title)]
  if (local) return local
  const photo = event?.coverPhoto ?? ''
  // Keep user uploads exactly as-is
  if (photo.startsWith('data:')) return photo
  // Keep unique curated URLs (seed events already have good photos)
  if (photo && !STALE_DEFAULTS.has(photo)) return photo
  // Pick from pool: same event always gets the same image
  const pool = CATEGORY_POOLS[event?.category] ?? CATEGORY_POOLS.Social
  const key = event?.slug ?? event?.id ?? event?.title ?? 'ev'
  return pool[strHash(key) % pool.length]
}

// For registration objects (which store a subset of event fields)
export function getRegCover(reg) {
  return getEventCover({
    coverPhoto: reg?.eventCoverPhoto ?? '',
    category: reg?.eventCategory ?? 'Social',
    slug: reg?.eventSlug ?? reg?.eventId ?? '',
    id: reg?.eventId ?? '',
    title: reg?.eventTitle ?? '',
  })
}
