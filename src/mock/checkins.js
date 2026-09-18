// CheckIn records matching registrations that have checkedInAt set.
// Dates relative to SEED_ANCHOR; storage.js shifts on seed.

const checkins = [
  // ── evt_007 Open Mic Night — 8 check-ins ────────────────────────────────
  { id:'chk_001', eventId:'evt_007', registrationId:'reg_029', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T18:50:00.000Z', createdAt:'2026-08-25T18:50:00.000Z', updatedAt:'2026-08-25T18:50:00.000Z' },
  { id:'chk_002', eventId:'evt_007', registrationId:'reg_030', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T18:52:00.000Z', createdAt:'2026-08-25T18:52:00.000Z', updatedAt:'2026-08-25T18:52:00.000Z' },
  { id:'chk_003', eventId:'evt_007', registrationId:'reg_031', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:05:00.000Z', createdAt:'2026-08-25T19:05:00.000Z', updatedAt:'2026-08-25T19:05:00.000Z' },
  { id:'chk_004', eventId:'evt_007', registrationId:'reg_032', method:'manual', scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:10:00.000Z', createdAt:'2026-08-25T19:10:00.000Z', updatedAt:'2026-08-25T19:10:00.000Z' },
  { id:'chk_005', eventId:'evt_007', registrationId:'reg_033', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:15:00.000Z', createdAt:'2026-08-25T19:15:00.000Z', updatedAt:'2026-08-25T19:15:00.000Z' },
  { id:'chk_006', eventId:'evt_007', registrationId:'reg_034', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:20:00.000Z', createdAt:'2026-08-25T19:20:00.000Z', updatedAt:'2026-08-25T19:20:00.000Z' },
  { id:'chk_007', eventId:'evt_007', registrationId:'reg_035', method:'qr',     scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:30:00.000Z', createdAt:'2026-08-25T19:30:00.000Z', updatedAt:'2026-08-25T19:30:00.000Z' },
  { id:'chk_008', eventId:'evt_007', registrationId:'reg_036', method:'manual', scannedByUserId:'usr_001', scannedAt:'2026-08-25T19:45:00.000Z', createdAt:'2026-08-25T19:45:00.000Z', updatedAt:'2026-08-25T19:45:00.000Z' },

  // ── evt_008 Code Craft — 10 check-ins ───────────────────────────────────
  { id:'chk_009', eventId:'evt_008', registrationId:'reg_039', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T09:55:00.000Z', createdAt:'2026-08-18T09:55:00.000Z', updatedAt:'2026-08-18T09:55:00.000Z' },
  { id:'chk_010', eventId:'evt_008', registrationId:'reg_040', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:00:00.000Z', createdAt:'2026-08-18T10:00:00.000Z', updatedAt:'2026-08-18T10:00:00.000Z' },
  { id:'chk_011', eventId:'evt_008', registrationId:'reg_041', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:02:00.000Z', createdAt:'2026-08-18T10:02:00.000Z', updatedAt:'2026-08-18T10:02:00.000Z' },
  { id:'chk_012', eventId:'evt_008', registrationId:'reg_042', method:'manual', scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:05:00.000Z', createdAt:'2026-08-18T10:05:00.000Z', updatedAt:'2026-08-18T10:05:00.000Z' },
  { id:'chk_013', eventId:'evt_008', registrationId:'reg_043', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:10:00.000Z', createdAt:'2026-08-18T10:10:00.000Z', updatedAt:'2026-08-18T10:10:00.000Z' },
  { id:'chk_014', eventId:'evt_008', registrationId:'reg_044', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:12:00.000Z', createdAt:'2026-08-18T10:12:00.000Z', updatedAt:'2026-08-18T10:12:00.000Z' },
  { id:'chk_015', eventId:'evt_008', registrationId:'reg_045', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:15:00.000Z', createdAt:'2026-08-18T10:15:00.000Z', updatedAt:'2026-08-18T10:15:00.000Z' },
  { id:'chk_016', eventId:'evt_008', registrationId:'reg_046', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:20:00.000Z', createdAt:'2026-08-18T10:20:00.000Z', updatedAt:'2026-08-18T10:20:00.000Z' },
  { id:'chk_017', eventId:'evt_008', registrationId:'reg_047', method:'manual', scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:25:00.000Z', createdAt:'2026-08-18T10:25:00.000Z', updatedAt:'2026-08-18T10:25:00.000Z' },
  { id:'chk_018', eventId:'evt_008', registrationId:'reg_048', method:'qr',     scannedByUserId:'usr_002', scannedAt:'2026-08-18T10:30:00.000Z', createdAt:'2026-08-18T10:30:00.000Z', updatedAt:'2026-08-18T10:30:00.000Z' },
]

export default checkins
