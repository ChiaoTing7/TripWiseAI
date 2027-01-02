import { ApiError } from '../services/api-error.js'

export function errorHandler(error, _request, response, _next) {
  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500
  const isSafeApiError = error instanceof ApiError
  const message = statusCode >= 500 && !isSafeApiError ? 'An unexpected server error occurred.' : error.message
  const body = { error: { message } }
  if ((statusCode < 500 || isSafeApiError) && error.code) body.error.code = error.code
  if (statusCode >= 500 && !isSafeApiError) console.error('Unhandled API error:', error)
  response.status(statusCode).json(body)
}
