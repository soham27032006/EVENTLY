// Seed data anchored to SEED_ANCHOR = '2026-09-01'.
// storage.js shifts every date forward by (today − anchor) days on first seed.
import concertString from '../imports/image-5.png'
import guitaristStage from '../imports/image-4.png'
import laptopCode from '../imports/image-3.png'
import designSketches from '../imports/image-2.png'
import campusEvening from '../imports/image-1.png'

const events = [
  // 1 published fest — ~3 days after anchor → 3 days from today
  {
    id: 'evt_001', slug: 'after-hours-fest',
    title: 'After Hours', summary: 'The biggest open-air music fest on campus. Three stages, twelve acts.',
    description: 'After Hours is the flagship annual music festival at the Open-air Amphitheatre. Indie, electronic, and folk acts through the evening.',
    coverImageUrl: concertString, category: 'fest', status: 'published',
    venue: { name: 'Open-air Amphitheatre', address: 'Central Campus', city: 'Mumbai' },
    startsAt: '2026-09-04T18:00:00.000Z', endsAt: '2026-09-04T23:00:00.000Z',
    registrationClosesAt: '2026-09-03T23:59:00.000Z',
    capacity: 20, registeredCount: 10, checkedInCount: 0,
    organizerId: 'usr_001', createdAt: '2026-08-20T10:00:00.000Z', updatedAt: '2026-08-20T10:00:00.000Z',
  },
  // 2 published hackathon — ~8 days after anchor, 100% full (8/8)
  {
    id: 'evt_002', slug: 'build-night',
    title: 'Build Night', summary: 'A 24-hour hackathon. Ship something real by sunrise.',
    description: 'Bring an idea or find a team on the spot. Industry mentors drop in through the night.',
    coverImageUrl: laptopCode, category: 'hackathon', status: 'published',
    venue: { name: 'Innovation Lab', address: 'Block C, Tech Wing', city: 'Delhi' },
    startsAt: '2026-09-09T09:00:00.000Z', endsAt: '2026-09-10T09:00:00.000Z',
    registrationClosesAt: '2026-09-08T23:59:00.000Z',
    capacity: 8, registeredCount: 8, checkedInCount: 0,
    organizerId: 'usr_002', createdAt: '2026-08-22T11:00:00.000Z', updatedAt: '2026-08-22T11:00:00.000Z',
  },
  // 3 published workshop — ~10 days after anchor, registration ALREADY CLOSED
  //   registrationClosesAt is 4 days BEFORE anchor → ~4 days before today after shift
  {
    id: 'evt_003', slug: 'design-jam',
    title: 'Design Jam', summary: 'Hands-on workshop for visual storytelling and product design.',
    description: 'Sketch, prototype, and pitch. Materials provided. Limited to 15 participants.',
    coverImageUrl: designSketches, category: 'workshop', status: 'published',
    venue: { name: 'Design Studio', address: 'Arts Block, Room 204', city: 'Chennai' },
    startsAt: '2026-09-11T10:00:00.000Z', endsAt: '2026-09-11T13:00:00.000Z',
    registrationClosesAt: '2026-08-28T23:59:00.000Z',
    capacity: 15, registeredCount: 6, checkedInCount: 0,
    organizerId: 'usr_001', createdAt: '2026-08-15T09:00:00.000Z', updatedAt: '2026-08-15T09:00:00.000Z',
  },
  // 4 published talk — ~14 days after anchor, nearly empty (3/50)
  {
    id: 'evt_004', slug: 'startup-stories',
    title: 'Startup Stories', summary: 'Founders share what they wish they knew before starting up.',
    description: 'Three founders, three stories of failure and recovery. Candid, no slides.',
    coverImageUrl: guitaristStage, category: 'talk', status: 'published',
    venue: { name: 'Seminar Hall A', address: 'Main Building, Ground Floor', city: 'Bengaluru' },
    startsAt: '2026-09-15T16:30:00.000Z', endsAt: '2026-09-15T18:30:00.000Z',
    registrationClosesAt: '2026-09-14T23:59:00.000Z',
    capacity: 50, registeredCount: 3, checkedInCount: 0,
    organizerId: 'usr_002', createdAt: '2026-08-25T14:00:00.000Z', updatedAt: '2026-08-25T14:00:00.000Z',
  },
  // 5 draft — must never appear in public listings
  {
    id: 'evt_005', slug: 'type-and-craft',
    title: 'Type & Craft', summary: 'Typography and zine-making for anyone who loves print.',
    description: 'Explore type history, pair fonts, and assemble a one-page zine to take home.',
    coverImageUrl: designSketches, category: 'workshop', status: 'draft',
    venue: { name: 'Design Studio', address: 'Arts Block, Room 204', city: 'Chennai' },
    startsAt: '2026-09-19T10:00:00.000Z', endsAt: '2026-09-19T13:00:00.000Z',
    registrationClosesAt: '2026-09-18T23:59:00.000Z',
    capacity: 20, registeredCount: 0, checkedInCount: 0,
    organizerId: 'usr_001', createdAt: '2026-08-28T12:00:00.000Z', updatedAt: '2026-08-28T12:00:00.000Z',
  },
  // 6 cancelled
  {
    id: 'evt_006', slug: 'neon-lights-fest',
    title: 'Neon Lights Fest', summary: 'Outdoor cultural evening with neon art and live music.',
    description: 'Cancelled due to venue unavailability.',
    coverImageUrl: concertString, category: 'fest', status: 'cancelled',
    venue: { name: 'Main Quad', address: 'Central Campus', city: 'Mumbai' },
    startsAt: '2026-09-17T18:00:00.000Z', endsAt: '2026-09-17T22:00:00.000Z',
    registrationClosesAt: '2026-09-16T23:59:00.000Z',
    capacity: 60, registeredCount: 0, checkedInCount: 0,
    organizerId: 'usr_002', createdAt: '2026-08-10T08:00:00.000Z', updatedAt: '2026-08-30T16:00:00.000Z',
  },
  // 7 completed — 7 days BEFORE anchor → 7 days in the past after shift
  {
    id: 'evt_007', slug: 'open-mic-night',
    title: 'Open Mic Night', summary: 'Students take the stage. Poetry, stand-up, originals — all welcome.',
    description: 'A safe, supportive space to share your work. Slots of 5 minutes each.',
    coverImageUrl: campusEvening, category: 'performance', status: 'completed',
    venue: { name: 'Student Commons', address: 'Campus Centre, Level 2', city: 'Pilani' },
    startsAt: '2026-08-25T19:00:00.000Z', endsAt: '2026-08-25T22:00:00.000Z',
    registrationClosesAt: '2026-08-24T23:59:00.000Z',
    capacity: 30, registeredCount: 10, checkedInCount: 8,
    organizerId: 'usr_001', createdAt: '2026-08-05T10:00:00.000Z', updatedAt: '2026-08-26T08:00:00.000Z',
  },
  // 8 completed — 14 days BEFORE anchor → 14 days in the past after shift
  {
    id: 'evt_008', slug: 'code-craft',
    title: 'Code Craft', summary: 'Clean code principles, refactoring exercises, and a legacy codebase to fix.',
    description: 'Pair up and navigate a deliberately messy codebase. Emerge with better instincts.',
    coverImageUrl: laptopCode, category: 'culture', status: 'completed',
    venue: { name: 'Innovation Lab', address: 'Block C, Tech Wing', city: 'Delhi' },
    startsAt: '2026-08-18T10:00:00.000Z', endsAt: '2026-08-18T13:00:00.000Z',
    registrationClosesAt: '2026-08-17T23:59:00.000Z',
    capacity: 20, registeredCount: 12, checkedInCount: 10,
    organizerId: 'usr_002', createdAt: '2026-07-30T09:00:00.000Z', updatedAt: '2026-08-19T08:00:00.000Z',
  },
]

export default events

export const categories = [
  'All events', 'Fests', 'Hackathons', 'Workshops', 'Talks', 'Performances',
]
