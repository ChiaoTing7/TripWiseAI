export function errorHandler(error, _request, response, _next) {
  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500
  const message = statusCode >= 500 ? 'An unexpected server error occurred.' : error.message
  const body = { error: { message } }
  if (statusCode < 500 && error.code) body.error.code = error.code
  if (statusCode === 500) console.error('Unhandled API error:', error)
  response.status(statusCode).json(body)
}
