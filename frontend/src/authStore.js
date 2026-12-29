const USERS_KEY = 'tripwise.mockUsers.v1'
const SESSION_KEY = 'tripwise.mockSession.v1'
const PENDING_TRIP_KEY = 'tripwise.pendingSaveTrip.v1'

const demoAccount = {
  id: 'traveller@tripwise.ai',
  name: 'TripWise Traveller',
  email: 'traveller@tripwise.ai',
  password: 'wander123',
  createdAt: '2026-01-01T00:00:00.000Z',
}

function readUsers() {
  try {
    const stored = localStorage.getItem(USERS_KEY)
    if (stored !== null) return JSON.parse(stored)
    const initial = [demoAccount]
    localStorage.setItem(USERS_KEY, JSON.stringify(initial))
    return initial
  } catch {
    return [demoAccount]
  }
}

function makeSession(user) {
  return { userId: user.id, name: user.name, email: user.email, signedInAt: new Date().toISOString() }
}

function persistSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    return false
  }
  return true
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function signInMock(email, password) {
  const normalizedEmail = email.trim().toLowerCase()
  const user = readUsers().find((item) => item.email.toLowerCase() === normalizedEmail && item.password === password)
  if (!user) return { ok: false, error: 'We couldn’t match that email and password. Try again or create a mock account.' }
  const session = makeSession(user)
  if (!persistSession(session)) return { ok: false, error: 'This browser could not save a mock session. Check local storage and try again.' }
  return { ok: true, session }
}

export function signUpMock({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const users = readUsers()
  if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: 'An account with that email already exists. Sign in instead.' }
  }
  const user = { id: normalizedEmail, name: name.trim(), email: normalizedEmail, password, createdAt: new Date().toISOString() }
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]))
  } catch {
    return { ok: false, error: 'This browser could not save a mock account. Check local storage and try again.' }
  }
  const session = makeSession(user)
  if (!persistSession(session)) return { ok: false, error: 'Your mock account was created, but this browser could not save the session.' }
  return { ok: true, session }
}

export function signOutMock() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    return false
  }
  return true
}

export function setPendingTripId(tripId) {
  try {
    localStorage.setItem(PENDING_TRIP_KEY, tripId)
    return true
  } catch {
    return false
  }
}

export function getPendingTripId() {
  try {
    return localStorage.getItem(PENDING_TRIP_KEY)
  } catch {
    return null
  }
}

export function clearPendingTripId() {
  try {
    localStorage.removeItem(PENDING_TRIP_KEY)
  } catch {
    return false
  }
  return true
}

export function getSafeNextPath(value, fallback = '/dashboard') {
  return value?.startsWith('/') && !value.startsWith('//') ? value : fallback
}
