// ~12 feedback records across evt_007 (Open Mic Night) and evt_008 (Code Craft).
// Dates relative to SEED_ANCHOR = '2026-09-01'; storage.js shifts them on seed.
// reg_037 and reg_050 have no checkedInAt — confirming non-attendees can respond.

const feedback = [
  // ── evt_007 Open Mic Night — 7 responses ────────────────────────────────
  { id:'fbk_001', eventId:'evt_007', registrationId:'reg_029', rating:5, npsScore:10, comment:'Best open mic I have been to. The vibe was electric.', tags:['crowd','venue'], attended:true,  createdAt:'2026-08-27T10:00:00.000Z', updatedAt:'2026-08-27T10:00:00.000Z' },
  { id:'fbk_002', eventId:'evt_007', registrationId:'reg_030', rating:4, npsScore:8,  comment:'Great acts, though the timing ran over by 30 minutes.', tags:['speakers','timing'], attended:true,  createdAt:'2026-08-27T11:00:00.000Z', updatedAt:'2026-08-27T11:00:00.000Z' },
  { id:'fbk_003', eventId:'evt_007', registrationId:'reg_031', rating:5, npsScore:9,  comment:'Loved the poetry sets. Will come again.',              tags:['speakers'],        attended:true,  createdAt:'2026-08-27T12:00:00.000Z', updatedAt:'2026-08-27T12:00:00.000Z' },
  { id:'fbk_004', eventId:'evt_007', registrationId:'reg_032', rating:3, npsScore:6,  comment:'Sound system kept cutting out in the second half.',     tags:['venue','organization'], attended:true,  createdAt:'2026-08-28T09:00:00.000Z', updatedAt:'2026-08-28T09:00:00.000Z' },
  { id:'fbk_005', eventId:'evt_007', registrationId:'reg_033', rating:4, npsScore:8,  comment:null,                                                   tags:['crowd'],           attended:true,  createdAt:'2026-08-28T10:00:00.000Z', updatedAt:'2026-08-28T10:00:00.000Z' },
  { id:'fbk_006', eventId:'evt_007', registrationId:'reg_034', rating:2, npsScore:4,  comment:'Seating was terrible and it was overcrowded.',           tags:['venue','crowd'],   attended:true,  createdAt:'2026-08-28T11:00:00.000Z', updatedAt:'2026-08-28T11:00:00.000Z' },
  // reg_037 has no checkedInAt (did not attend) — valid response
  { id:'fbk_007', eventId:'evt_007', registrationId:'reg_037', rating:3, npsScore:5,  comment:'Could not make it but heard mixed things from friends.', tags:['organization'],    attended:false, createdAt:'2026-08-29T08:00:00.000Z', updatedAt:'2026-08-29T08:00:00.000Z' },

  // ── evt_008 Code Craft — 5 responses ────────────────────────────────────
  { id:'fbk_008', eventId:'evt_008', registrationId:'reg_039', rating:5, npsScore:10, comment:'Exactly what I needed. The legacy codebase exercise was brutal but great.', tags:['sessions','value'], attended:true,  createdAt:'2026-08-20T10:00:00.000Z', updatedAt:'2026-08-20T10:00:00.000Z' },
  { id:'fbk_009', eventId:'evt_008', registrationId:'reg_040', rating:4, npsScore:9,  comment:'Really practical content. Food queue was slow though.',  tags:['sessions','food'], attended:true,  createdAt:'2026-08-20T11:00:00.000Z', updatedAt:'2026-08-20T11:00:00.000Z' },
  { id:'fbk_010', eventId:'evt_008', registrationId:'reg_041', rating:5, npsScore:9,  comment:null,                                                   tags:['speakers','value'],attended:true,  createdAt:'2026-08-20T12:00:00.000Z', updatedAt:'2026-08-20T12:00:00.000Z' },
  { id:'fbk_011', eventId:'evt_008', registrationId:'reg_042', rating:4, npsScore:7,  comment:'Good workshop, could have used more time for Q&A.',      tags:['timing','speakers'],attended:true,  createdAt:'2026-08-21T09:00:00.000Z', updatedAt:'2026-08-21T09:00:00.000Z' },
  // reg_050 has no checkedInAt (did not attend) — valid response
  { id:'fbk_012', eventId:'evt_008', registrationId:'reg_050', rating:3, npsScore:6,  comment:'Scheduling conflict meant I missed it. Felt the comms were last minute.', tags:['organization','timing'], attended:false, createdAt:'2026-08-21T10:00:00.000Z', updatedAt:'2026-08-21T10:00:00.000Z' },
]

export default feedback
