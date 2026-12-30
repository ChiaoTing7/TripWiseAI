import { ApiError } from '../services/api-error.js'

const GUEST_GENERATION_WINDOW_MS = 24 * 60 * 60 * 1000
const guestGenerations = new Map()

export function limitGuestAiGeneration(request, response, next) {
  if (request.user) return next()

  const key = request.ip || request.socket.remoteAddress || 'unknown'
  const now = Date.now()
  let record = guestGenerations.get(key)
  if (record && record.expiresAt <= now) {
    guestGenerations.delete(key)
    record = null
  }
  if (record?.used || record?.pending) {
    return next(new ApiError(429, 'Guests can generate one itinerary per 24 hours. Sign in to keep planning.', 'GUEST_GENERATION_LIMIT'))
  }

  record = { pending: true, used: false, expiresAt: now + GUEST_GENERATION_WINDOW_MS }
  guestGenerations.set(key, record)
  response.on('finish', () => {
    record.pending = false
    if (response.statusCode >= 200 && response.statusCode < 300) {
      record.used = true
      record.expiresAt = Date.now() + GUEST_GENERATION_WINDOW_MS
    } else if (guestGenerations.get(key) === record) {
      guestGenerations.delete(key)
    }
  })
  return next()
}
