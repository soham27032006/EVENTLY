import { formatEventDate } from '../utils/eventDate.js'

// Seed dates are computed when the app loads so the demo always has a mix of
// upcoming and past events:
//   upcoming: Build Night (id 2) +7, Design Jam (id 3) +9, Sunrise Yoga (id 5) +4 (still full)
//   past:     After Hours DJ Night (id 1) -6, Campus Culture Festival (id 4) -3, Open Mic Night (id 6) -10
// Build Night stays upcoming so the cross-device register → check-in →
// certificate test (docs/qr-check-in.md, docs/certificates.md) always works.
// Ids, slugs and titles never change, so stored records keep resolving.
const daysFromToday = (n) => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return formatEventDate(d)
}

export const EVENTS = [
  {
    id: '1',
    slug: 'after-hours-dj-night',
    title: 'After Hours DJ Night',
    category: 'Music',
    date: daysFromToday(-6),
    time: '9:00 PM – 1:00 AM',
    location: 'The Rooftop, Block C',
    capacity: 120,
    registered: 108,
    description: 'An electrifying rooftop DJ set featuring student artists.',
    longDescription: "Join us for a night under the stars with the best student DJs on campus. Expect deep house, techno, and everything in between. Limited rooftop capacity — don't miss out.",
    coverPhoto: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&q=80',
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'Campus Music Society',
    tags: ['DJ', 'Rooftop', 'Nightlife'],
    status: 'almost-full',
  },
  {
    id: '2',
    slug: 'build-night-hackathon',
    title: 'Build Night — Hackathon',
    category: 'Tech',
    date: daysFromToday(7),
    time: '10:00 AM – 10:00 PM',
    location: 'Innovation Lab, Floor 3',
    capacity: 60,
    registered: 28,
    description: 'Build anything. Ship it. Win prizes.',
    longDescription: '12 hours, open themes, prizes for best UI, best idea, and most technically impressive project. Food and drinks provided. Teams of 1–4.',
    coverPhoto: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&q=80',
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&q=80',
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'CS & Engineering Club',
    tags: ['Hackathon', 'Coding', 'Prizes'],
    status: 'open',
  },
  {
    id: '3',
    slug: 'design-jam',
    title: 'Design Jam: Visual Futures',
    category: 'Arts',
    date: daysFromToday(9),
    time: '2:00 PM – 5:00 PM',
    location: 'Arts Studio, Building A',
    capacity: 40,
    registered: 18,
    description: 'A hands-on design sprint exploring AI-assisted visual creation.',
    longDescription: 'Work in pairs to create a visual piece using any medium — digital, print, or mixed. Expert mentors from top design studios will be on hand. All skill levels welcome.',
    coverPhoto: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800&q=80',
      'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'Design & UX Society',
    tags: ['Design', 'AI', 'Creative'],
    status: 'open',
  },
  {
    id: '4',
    slug: 'campus-culture-festival',
    title: 'Campus Culture Festival',
    category: 'Social',
    date: daysFromToday(-3),
    time: '12:00 PM – 6:00 PM',
    location: 'Central Quad',
    capacity: 500,
    registered: 312,
    description: 'Celebrate the diversity of our campus community.',
    longDescription: 'Food stalls, performances, art installations, and community booths representing cultures from across the world. Free entry for all students with valid ID.',
    coverPhoto: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80',
      'https://images.unsplash.com/photo-1496337589254-7e19d01cec44?w=800&q=80',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'Student Union',
    tags: ['Culture', 'Food', 'Live Music'],
    status: 'open',
  },
  {
    id: '5',
    slug: 'morning-yoga-session',
    title: 'Sunrise Yoga Session',
    category: 'Sports',
    date: daysFromToday(4),
    time: '6:30 AM – 8:00 AM',
    location: 'Sports Lawn, Block D',
    capacity: 30,
    registered: 30,
    description: 'Start your day right with an outdoor yoga session.',
    longDescription: 'Guided by certified instructor Priya Shah, this session covers sun salutations, flow yoga, and breathwork. Mats provided. Best done on an empty stomach.',
    coverPhoto: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80',
      'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'Wellness Club',
    tags: ['Yoga', 'Wellness', 'Morning'],
    status: 'full',
  },
  {
    id: '6',
    slug: 'open-mic-night',
    title: 'Open Mic Night',
    category: 'Music',
    date: daysFromToday(-10),
    time: '7:00 PM – 10:00 PM',
    location: 'Café Commons, Level 1',
    capacity: 80,
    registered: 24,
    description: 'Got a song, a poem, or a story? Take the stage.',
    longDescription: 'A warm, supportive open mic for performers of all kinds. Sign-up slots available on arrival. Audience always welcome.',
    coverPhoto: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=1200&q=85',
    photos: [
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80',
      'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=800&q=80',
    ],
    price: 'Free',
    organizer: 'Arts & Culture Club',
    tags: ['Open Mic', 'Performance', 'Poetry'],
    status: 'open',
  },
]

export const CATEGORIES = ['All', 'Music', 'Tech', 'Arts', 'Sports', 'Social', 'Food']

export const statusConfig = {
  open: { label: 'Open', variant: 'success' },
  'almost-full': { label: 'Almost Full', variant: 'warning' },
  full: { label: 'Full', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
}
