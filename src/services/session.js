// session.js delegates all localStorage access to storage.js — never reads
// localStorage directly. This keeps the one-file rule intact.

import { storageGet, storageSet, storageRemove, KEYS } from './storage.js'

// MOCK_TOKEN is a deliberate stub — not real authentication; replaced by a real JWT later
const MOCK_TOKEN = 'mock.jwt.token'

export function getSession() {
  return storageGet(KEYS.session)
}

export function setSession({ userId, role }) {
  storageSet(KEYS.session, { userId, role, token: MOCK_TOKEN, issuedAt: Date.now() })
}

export function clearSession() {
  storageRemove(KEYS.session)
}
