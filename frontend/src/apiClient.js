const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, '')
export const AUTH_EXPIRED_EVENT = 'tripwise:auth-expired'

const ACCESS_TOKEN_KEY = 'tripwise.accessToken.v1'
let memoryAccessToken = null

export class ApiError extends Error {
  constructor(message, { status, code, payload } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.payload = payload
  }
}

export function setAccessToken(token) {
  if (typeof token !== 'string' || !token.trim()) {
    clearAccessToken()
    return
  }
  memoryAccessToken = token
  try {
    window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
    return true
  } catch {
    return false
  }
}

export function getAccessToken() {
  if (memoryAccessToken) return memoryAccessToken
  try {
    memoryAccessToken = window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
  return memoryAccessToken
}

export function hasValidAccessToken() {
  const token = getAccessToken()
  if (!token) return false
  try {
    const encodedPayload = token.split('.')[1]
    if (!encodedPayload) return false
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(window.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    return Number.isFinite(payload.exp) && payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

export function clearAccessToken() {
  memoryAccessToken = null
  try {
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    // Storage may be disabled; the in-memory token has still been cleared.
  }
}

export function onAuthExpired(listener) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(AUTH_EXPIRED_EVENT, listener)
  return () => window.removeEventListener(AUTH_EXPIRED_EVENT, listener)
}

async function readResponse(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function makeUrl(path) {
  if (/^https?:\/\//i.test(path)) return path
  return `${API_BASE_URL}/${String(path).replace(/^\/+/, '')}`
}

export async function apiRequest(path, options = {}) {
  const {
    auth = true,
    body,
    headers: suppliedHeaders,
    ...fetchOptions
  } = options
  const headers = new Headers(suppliedHeaders || {})
  headers.set('Accept', 'application/json')

  let requestBody = body
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }
  const accessToken = auth ? getAccessToken() : null
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  let response
  try {
    response = await fetch(makeUrl(path), {
      ...fetchOptions,
      method: fetchOptions.method || (requestBody === undefined ? 'GET' : 'POST'),
      headers,
      body: requestBody,
    })
  } catch (error) {
    throw new ApiError('Could not connect to the TripWise AI API.', {
      code: 'NETWORK_ERROR',
      payload: error,
    })
  }

  const payload = await readResponse(response)
  if (!response.ok) {
    const apiError = payload?.error
    const error = new ApiError(
      apiError?.message || `API request failed with status ${response.status}.`,
      { status: response.status, code: apiError?.code || 'API_ERROR', payload },
    )
    if (response.status === 401 && accessToken) {
      clearAccessToken()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, { detail: error }))
      }
    }
    throw error
  }
  return payload
}
