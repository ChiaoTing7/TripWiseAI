import {
  apiRequest,
  clearAccessToken,
  getAccessToken,
  hasValidAccessToken,
  onAuthExpired,
  setAccessToken,
} from './apiClient.js'

const SESSION_KEY = 'tripwise.authSession.v1'
const PENDING_TRIP_KEY = 'tripwise.pendingSaveTrip.v1'

try {
  localStorage.removeItem('tripwise.mockUsers.v1')
  localStorage.removeItem('tripwise.mockSession.v1')
} catch {
  // Ignore unavailable browser storage; real authentication never reads mock data.
}

function makeSession(user) {
  return {
    userId: String(user.id),
    name: user.name,
    email: user.email,
    signedInAt: new Date().toISOString(),
  }
}

function persistSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    return true
  } catch {
    return false
  }
}

function clearPersistedSession() {
  clearAccessToken()
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    return false
  }
  return true
}

onAuthExpired(clearPersistedSession)

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) {
      clearAccessToken()
      return null
    }
    if (!hasValidAccessToken()) {
      clearPersistedSession()
      return null
    }
    return JSON.parse(raw)
  } catch {
    clearPersistedSession()
    return null
  }
}

function saveAuthenticatedUser(data) {
  if (!data?.user?.id || !data.user.name || !data.user.email || !data.accessToken) {
    throw new Error('The authentication response was incomplete. Please try again.')
  }
  if (!setAccessToken(data.accessToken)) {
    clearPersistedSession()
    throw new Error('Browser session storage is unavailable, so your sign-in could not be kept after a page refresh.')
  }
  const session = makeSession(data.user)
  if (!persistSession(session)) {
    clearPersistedSession()
    throw new Error('This browser could not save your sign-in session. Check browser storage and try again.')
  }
  return session
}

export async function signIn(email, password) {
  const response = await apiRequest('auth/login', {
    method: 'POST',
    auth: false,
    body: { email: email.trim(), password },
  })
  return saveAuthenticatedUser(response?.data)
}

export async function signUp({ name, email, password }) {
  await apiRequest('auth/register', {
    method: 'POST',
    auth: false,
    body: { name: name.trim(), email: email.trim(), password },
  })
  try {
    return await signIn(email, password)
  } catch (error) {
    throw new Error(`Your account was created, but sign-in could not finish. ${error.message}`, { cause: error })
  }
}

export async function signOut() {
  const hasToken = Boolean(getAccessToken())
  let logoutError = null
  try {
    if (hasToken) await apiRequest('auth/logout', { method: 'POST' })
  } catch (error) {
    logoutError = error
  } finally {
    clearPersistedSession()
  }
  return logoutError ? { ok: false, error: logoutError.message } : { ok: true }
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
    return true
  } catch {
    return false
  }
}

export function getSafeNextPath(value, fallback = '/dashboard') {
  return value?.startsWith('/') && !value.startsWith('//') ? value : fallback
}
