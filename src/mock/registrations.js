// ~40 seed registrations across 8 events.
// Dates are relative to SEED_ANCHOR = '2026-09-01'; storage.js shifts them on seed.
// Attendee is an embedded snapshot — intentionally not a reference to the user record.

const attendees = {
  soham:   { fullName: 'Soham Sahu',    email: 'soham@bits.edu',    phone: '9876543210', organization: 'BITS Pilani',       yearOrDesignation: '3rd Year B.Tech' },
  priya:   { fullName: 'Priya Nair',    email: 'priya@iitm.edu',    phone: '9123456780', organization: 'IIT Madras',        yearOrDesignation: '2nd Year B.Tech' },
  kunal:   { fullName: 'Kunal Mehta',   email: 'kunal@nitk.edu',    phone: '9988776655', organization: 'NIT Surathkal',     yearOrDesignation: 'Final Year' },
  aisha:   { fullName: 'Aisha Khan',    email: 'aisha@du.edu',      phone: '9001234567', organization: 'Delhi University',  yearOrDesignation: 'M.Sc Student' },
  rohit:   { fullName: 'Rohit Menon',   email: 'rohit@iitb.edu',    phone: '9812345678', organization: 'IIT Bombay',        yearOrDesignation: '4th Year B.Tech' },
  meera:   { fullName: 'Meera Pillai',  email: 'meera@vit.edu',     phone: '8888123456', organization: 'VIT Vellore',       yearOrDesignation: '2nd Year B.Tech' },
  arjun:   { fullName: 'Arjun Singh',   email: 'arjun@iitk.edu',    phone: '9090909090', organization: 'IIT Kanpur',        yearOrDesignation: 'M.Tech Student' },
  divya:   { fullName: 'Divya Rao',     email: 'divya@manipal.edu', phone: '9191919191', organization: 'Manipal Institute', yearOrDesignation: '3rd Year B.Tech' },
  karan:   { fullName: 'Karan Shah',    email: 'karan@nmims.edu',   phone: '9292929292', organization: 'NMIMS Mumbai',      yearOrDesignation: 'MBA 1st Year' },
  priyanka:{ fullName: 'Priyanka Das',  email: 'priyanka@iiest.edu',phone: '9393939393', organization: 'IIEST Shibpur',     yearOrDesignation: '4th Year B.Tech' },
}

const registrations = [
  // ── evt_001 After Hours Fest (published, 10/20) ──────────────────────────
  { id:'reg_001', eventId:'evt_001', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-001', qrPayload:'evently:reg_001:TKT-001', status:'confirmed', checkedInAt:null, createdAt:'2026-08-22T10:00:00.000Z', updatedAt:'2026-08-22T10:00:00.000Z' },
  { id:'reg_002', eventId:'evt_001', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-002', qrPayload:'evently:reg_002:TKT-002', status:'confirmed', checkedInAt:null, createdAt:'2026-08-22T11:00:00.000Z', updatedAt:'2026-08-22T11:00:00.000Z' },
  { id:'reg_003', eventId:'evt_001', userId:'usr_005', attendee: attendees.kunal,    ticketCode:'TKT-003', qrPayload:'evently:reg_003:TKT-003', status:'confirmed', checkedInAt:null, createdAt:'2026-08-23T09:00:00.000Z', updatedAt:'2026-08-23T09:00:00.000Z' },
  { id:'reg_004', eventId:'evt_001', userId:'usr_006', attendee: attendees.aisha,    ticketCode:'TKT-004', qrPayload:'evently:reg_004:TKT-004', status:'confirmed', checkedInAt:null, createdAt:'2026-08-23T14:00:00.000Z', updatedAt:'2026-08-23T14:00:00.000Z' },
  { id:'reg_005', eventId:'evt_001', userId:'usr_007', attendee: attendees.rohit,    ticketCode:'TKT-005', qrPayload:'evently:reg_005:TKT-005', status:'confirmed', checkedInAt:null, createdAt:'2026-08-24T08:00:00.000Z', updatedAt:'2026-08-24T08:00:00.000Z' },
  { id:'reg_006', eventId:'evt_001', userId:'usr_008', attendee: attendees.meera,    ticketCode:'TKT-006', qrPayload:'evently:reg_006:TKT-006', status:'confirmed', checkedInAt:null, createdAt:'2026-08-24T15:00:00.000Z', updatedAt:'2026-08-24T15:00:00.000Z' },
  { id:'reg_007', eventId:'evt_001', userId:'usr_009', attendee: attendees.arjun,    ticketCode:'TKT-007', qrPayload:'evently:reg_007:TKT-007', status:'waitlisted', checkedInAt:null, createdAt:'2026-08-25T10:00:00.000Z', updatedAt:'2026-08-25T10:00:00.000Z' },
  { id:'reg_008', eventId:'evt_001', userId:'usr_010', attendee: attendees.divya,    ticketCode:'TKT-008', qrPayload:'evently:reg_008:TKT-008', status:'confirmed', checkedInAt:null, createdAt:'2026-08-26T09:00:00.000Z', updatedAt:'2026-08-26T09:00:00.000Z' },
  { id:'reg_009', eventId:'evt_001', userId:'usr_011', attendee: attendees.karan,    ticketCode:'TKT-009', qrPayload:'evently:reg_009:TKT-009', status:'confirmed', checkedInAt:null, createdAt:'2026-08-26T16:00:00.000Z', updatedAt:'2026-08-26T16:00:00.000Z' },
  { id:'reg_010', eventId:'evt_001', userId:'usr_012', attendee: attendees.priyanka, ticketCode:'TKT-010', qrPayload:'evently:reg_010:TKT-010', status:'confirmed', checkedInAt:null, createdAt:'2026-08-27T11:00:00.000Z', updatedAt:'2026-08-27T11:00:00.000Z' },

  // ── evt_002 Build Night (published, 8/8 full) ────────────────────────────
  { id:'reg_011', eventId:'evt_002', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-011', qrPayload:'evently:reg_011:TKT-011', status:'confirmed', checkedInAt:null, createdAt:'2026-08-23T10:00:00.000Z', updatedAt:'2026-08-23T10:00:00.000Z' },
  { id:'reg_012', eventId:'evt_002', userId:'usr_005', attendee: attendees.kunal,    ticketCode:'TKT-012', qrPayload:'evently:reg_012:TKT-012', status:'confirmed', checkedInAt:null, createdAt:'2026-08-23T11:00:00.000Z', updatedAt:'2026-08-23T11:00:00.000Z' },
  { id:'reg_013', eventId:'evt_002', userId:'usr_007', attendee: attendees.rohit,    ticketCode:'TKT-013', qrPayload:'evently:reg_013:TKT-013', status:'confirmed', checkedInAt:null, createdAt:'2026-08-24T09:00:00.000Z', updatedAt:'2026-08-24T09:00:00.000Z' },
  { id:'reg_014', eventId:'evt_002', userId:'usr_008', attendee: attendees.meera,    ticketCode:'TKT-014', qrPayload:'evently:reg_014:TKT-014', status:'confirmed', checkedInAt:null, createdAt:'2026-08-24T14:00:00.000Z', updatedAt:'2026-08-24T14:00:00.000Z' },
  { id:'reg_015', eventId:'evt_002', userId:'usr_009', attendee: attendees.arjun,    ticketCode:'TKT-015', qrPayload:'evently:reg_015:TKT-015', status:'confirmed', checkedInAt:null, createdAt:'2026-08-25T08:00:00.000Z', updatedAt:'2026-08-25T08:00:00.000Z' },
  { id:'reg_016', eventId:'evt_002', userId:'usr_010', attendee: attendees.divya,    ticketCode:'TKT-016', qrPayload:'evently:reg_016:TKT-016', status:'confirmed', checkedInAt:null, createdAt:'2026-08-25T15:00:00.000Z', updatedAt:'2026-08-25T15:00:00.000Z' },
  { id:'reg_017', eventId:'evt_002', userId:'usr_011', attendee: attendees.karan,    ticketCode:'TKT-017', qrPayload:'evently:reg_017:TKT-017', status:'confirmed', checkedInAt:null, createdAt:'2026-08-27T10:00:00.000Z', updatedAt:'2026-08-27T10:00:00.000Z' },
  { id:'reg_018', eventId:'evt_002', userId:'usr_012', attendee: attendees.priyanka, ticketCode:'TKT-018', qrPayload:'evently:reg_018:TKT-018', status:'confirmed', checkedInAt:null, createdAt:'2026-08-28T09:00:00.000Z', updatedAt:'2026-08-28T09:00:00.000Z' },

  // ── evt_003 Design Jam (published, 6/15, reg closed) ────────────────────
  { id:'reg_019', eventId:'evt_003', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-019', qrPayload:'evently:reg_019:TKT-019', status:'confirmed', checkedInAt:null, createdAt:'2026-08-20T10:00:00.000Z', updatedAt:'2026-08-20T10:00:00.000Z' },
  { id:'reg_020', eventId:'evt_003', userId:'usr_006', attendee: attendees.aisha,    ticketCode:'TKT-020', qrPayload:'evently:reg_020:TKT-020', status:'confirmed', checkedInAt:null, createdAt:'2026-08-21T09:00:00.000Z', updatedAt:'2026-08-21T09:00:00.000Z' },
  { id:'reg_021', eventId:'evt_003', userId:'usr_007', attendee: attendees.rohit,    ticketCode:'TKT-021', qrPayload:'evently:reg_021:TKT-021', status:'confirmed', checkedInAt:null, createdAt:'2026-08-22T14:00:00.000Z', updatedAt:'2026-08-22T14:00:00.000Z' },
  { id:'reg_022', eventId:'evt_003', userId:'usr_008', attendee: attendees.meera,    ticketCode:'TKT-022', qrPayload:'evently:reg_022:TKT-022', status:'confirmed', checkedInAt:null, createdAt:'2026-08-23T11:00:00.000Z', updatedAt:'2026-08-23T11:00:00.000Z' },
  { id:'reg_023', eventId:'evt_003', userId:'usr_010', attendee: attendees.divya,    ticketCode:'TKT-023', qrPayload:'evently:reg_023:TKT-023', status:'confirmed', checkedInAt:null, createdAt:'2026-08-24T10:00:00.000Z', updatedAt:'2026-08-24T10:00:00.000Z' },
  { id:'reg_024', eventId:'evt_003', userId:'usr_012', attendee: attendees.priyanka, ticketCode:'TKT-024', qrPayload:'evently:reg_024:TKT-024', status:'cancelled',  checkedInAt:null, createdAt:'2026-08-22T16:00:00.000Z', updatedAt:'2026-08-27T10:00:00.000Z' },

  // ── evt_004 Startup Stories (published, 3/50 nearly empty) ───────────────
  { id:'reg_025', eventId:'evt_004', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-025', qrPayload:'evently:reg_025:TKT-025', status:'confirmed', checkedInAt:null, createdAt:'2026-08-27T09:00:00.000Z', updatedAt:'2026-08-27T09:00:00.000Z' },
  { id:'reg_026', eventId:'evt_004', userId:'usr_009', attendee: attendees.arjun,    ticketCode:'TKT-026', qrPayload:'evently:reg_026:TKT-026', status:'confirmed', checkedInAt:null, createdAt:'2026-08-28T11:00:00.000Z', updatedAt:'2026-08-28T11:00:00.000Z' },
  { id:'reg_027', eventId:'evt_004', userId:'usr_011', attendee: attendees.karan,    ticketCode:'TKT-027', qrPayload:'evently:reg_027:TKT-027', status:'confirmed', checkedInAt:null, createdAt:'2026-08-29T10:00:00.000Z', updatedAt:'2026-08-29T10:00:00.000Z' },

  // ── evt_006 Neon Lights Fest (cancelled — all registrations cancelled) ───
  { id:'reg_028', eventId:'evt_006', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-028', qrPayload:'evently:reg_028:TKT-028', status:'cancelled',  checkedInAt:null, createdAt:'2026-08-12T10:00:00.000Z', updatedAt:'2026-08-30T16:00:00.000Z' },

  // ── evt_007 Open Mic Night (completed, 10 regs, 8 checked in, 2 not) ────
  { id:'reg_029', eventId:'evt_007', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-029', qrPayload:'evently:reg_029:TKT-029', status:'confirmed', checkedInAt:'2026-08-25T18:50:00.000Z', createdAt:'2026-08-10T10:00:00.000Z', updatedAt:'2026-08-25T18:50:00.000Z' },
  { id:'reg_030', eventId:'evt_007', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-030', qrPayload:'evently:reg_030:TKT-030', status:'confirmed', checkedInAt:'2026-08-25T18:52:00.000Z', createdAt:'2026-08-11T09:00:00.000Z', updatedAt:'2026-08-25T18:52:00.000Z' },
  { id:'reg_031', eventId:'evt_007', userId:'usr_005', attendee: attendees.kunal,    ticketCode:'TKT-031', qrPayload:'evently:reg_031:TKT-031', status:'confirmed', checkedInAt:'2026-08-25T19:05:00.000Z', createdAt:'2026-08-12T11:00:00.000Z', updatedAt:'2026-08-25T19:05:00.000Z' },
  { id:'reg_032', eventId:'evt_007', userId:'usr_006', attendee: attendees.aisha,    ticketCode:'TKT-032', qrPayload:'evently:reg_032:TKT-032', status:'confirmed', checkedInAt:'2026-08-25T19:10:00.000Z', createdAt:'2026-08-13T14:00:00.000Z', updatedAt:'2026-08-25T19:10:00.000Z' },
  { id:'reg_033', eventId:'evt_007', userId:'usr_007', attendee: attendees.rohit,    ticketCode:'TKT-033', qrPayload:'evently:reg_033:TKT-033', status:'confirmed', checkedInAt:'2026-08-25T19:15:00.000Z', createdAt:'2026-08-14T10:00:00.000Z', updatedAt:'2026-08-25T19:15:00.000Z' },
  { id:'reg_034', eventId:'evt_007', userId:'usr_008', attendee: attendees.meera,    ticketCode:'TKT-034', qrPayload:'evently:reg_034:TKT-034', status:'confirmed', checkedInAt:'2026-08-25T19:20:00.000Z', createdAt:'2026-08-15T09:00:00.000Z', updatedAt:'2026-08-25T19:20:00.000Z' },
  { id:'reg_035', eventId:'evt_007', userId:'usr_009', attendee: attendees.arjun,    ticketCode:'TKT-035', qrPayload:'evently:reg_035:TKT-035', status:'confirmed', checkedInAt:'2026-08-25T19:30:00.000Z', createdAt:'2026-08-16T11:00:00.000Z', updatedAt:'2026-08-25T19:30:00.000Z' },
  { id:'reg_036', eventId:'evt_007', userId:'usr_010', attendee: attendees.divya,    ticketCode:'TKT-036', qrPayload:'evently:reg_036:TKT-036', status:'confirmed', checkedInAt:'2026-08-25T19:45:00.000Z', createdAt:'2026-08-17T14:00:00.000Z', updatedAt:'2026-08-25T19:45:00.000Z' },
  { id:'reg_037', eventId:'evt_007', userId:'usr_011', attendee: attendees.karan,    ticketCode:'TKT-037', qrPayload:'evently:reg_037:TKT-037', status:'confirmed', checkedInAt:null, createdAt:'2026-08-18T10:00:00.000Z', updatedAt:'2026-08-18T10:00:00.000Z' },
  { id:'reg_038', eventId:'evt_007', userId:'usr_012', attendee: attendees.priyanka, ticketCode:'TKT-038', qrPayload:'evently:reg_038:TKT-038', status:'confirmed', checkedInAt:null, createdAt:'2026-08-19T09:00:00.000Z', updatedAt:'2026-08-19T09:00:00.000Z' },

  // ── evt_008 Code Craft (completed, 12 regs, 10 checked in, 2 not) ────────
  { id:'reg_039', eventId:'evt_008', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-039', qrPayload:'evently:reg_039:TKT-039', status:'confirmed', checkedInAt:'2026-08-18T09:55:00.000Z', createdAt:'2026-08-01T10:00:00.000Z', updatedAt:'2026-08-18T09:55:00.000Z' },
  { id:'reg_040', eventId:'evt_008', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-040', qrPayload:'evently:reg_040:TKT-040', status:'confirmed', checkedInAt:'2026-08-18T10:00:00.000Z', createdAt:'2026-08-02T09:00:00.000Z', updatedAt:'2026-08-18T10:00:00.000Z' },
  { id:'reg_041', eventId:'evt_008', userId:'usr_005', attendee: attendees.kunal,    ticketCode:'TKT-041', qrPayload:'evently:reg_041:TKT-041', status:'confirmed', checkedInAt:'2026-08-18T10:02:00.000Z', createdAt:'2026-08-03T11:00:00.000Z', updatedAt:'2026-08-18T10:02:00.000Z' },
  { id:'reg_042', eventId:'evt_008', userId:'usr_006', attendee: attendees.aisha,    ticketCode:'TKT-042', qrPayload:'evently:reg_042:TKT-042', status:'confirmed', checkedInAt:'2026-08-18T10:05:00.000Z', createdAt:'2026-08-04T14:00:00.000Z', updatedAt:'2026-08-18T10:05:00.000Z' },
  { id:'reg_043', eventId:'evt_008', userId:'usr_007', attendee: attendees.rohit,    ticketCode:'TKT-043', qrPayload:'evently:reg_043:TKT-043', status:'confirmed', checkedInAt:'2026-08-18T10:10:00.000Z', createdAt:'2026-08-05T10:00:00.000Z', updatedAt:'2026-08-18T10:10:00.000Z' },
  { id:'reg_044', eventId:'evt_008', userId:'usr_008', attendee: attendees.meera,    ticketCode:'TKT-044', qrPayload:'evently:reg_044:TKT-044', status:'confirmed', checkedInAt:'2026-08-18T10:12:00.000Z', createdAt:'2026-08-06T09:00:00.000Z', updatedAt:'2026-08-18T10:12:00.000Z' },
  { id:'reg_045', eventId:'evt_008', userId:'usr_009', attendee: attendees.arjun,    ticketCode:'TKT-045', qrPayload:'evently:reg_045:TKT-045', status:'confirmed', checkedInAt:'2026-08-18T10:15:00.000Z', createdAt:'2026-08-07T11:00:00.000Z', updatedAt:'2026-08-18T10:15:00.000Z' },
  { id:'reg_046', eventId:'evt_008', userId:'usr_010', attendee: attendees.divya,    ticketCode:'TKT-046', qrPayload:'evently:reg_046:TKT-046', status:'confirmed', checkedInAt:'2026-08-18T10:20:00.000Z', createdAt:'2026-08-08T14:00:00.000Z', updatedAt:'2026-08-18T10:20:00.000Z' },
  { id:'reg_047', eventId:'evt_008', userId:'usr_011', attendee: attendees.karan,    ticketCode:'TKT-047', qrPayload:'evently:reg_047:TKT-047', status:'confirmed', checkedInAt:'2026-08-18T10:25:00.000Z', createdAt:'2026-08-09T10:00:00.000Z', updatedAt:'2026-08-18T10:25:00.000Z' },
  { id:'reg_048', eventId:'evt_008', userId:'usr_012', attendee: attendees.priyanka, ticketCode:'TKT-048', qrPayload:'evently:reg_048:TKT-048', status:'confirmed', checkedInAt:'2026-08-18T10:30:00.000Z', createdAt:'2026-08-10T09:00:00.000Z', updatedAt:'2026-08-18T10:30:00.000Z' },
  { id:'reg_049', eventId:'evt_008', userId:'usr_003', attendee: attendees.soham,    ticketCode:'TKT-049', qrPayload:'evently:reg_049:TKT-049', status:'confirmed', checkedInAt:null, createdAt:'2026-08-11T10:00:00.000Z', updatedAt:'2026-08-11T10:00:00.000Z' },
  { id:'reg_050', eventId:'evt_008', userId:'usr_004', attendee: attendees.priya,    ticketCode:'TKT-050', qrPayload:'evently:reg_050:TKT-050', status:'confirmed', checkedInAt:null, createdAt:'2026-08-12T09:00:00.000Z', updatedAt:'2026-08-12T09:00:00.000Z' },
]

export default registrations
