import { verifyAccessToken } from '../services/auth.service.js'
import { ApiError } from '../services/api-error.js'

export async function requireAuthentication(request, _response, next) {
  const authorization = request.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) return next(new ApiError(401, 'A Bearer access token is required.', 'UNAUTHENTICATED'))
  try {
    request.user = await verifyAccessToken(match[1])
    return next()
  } catch (error) {
    return next(error)
  }
}

export async function optionalAuthentication(request, _response, next) {
  const authorization = request.get('authorization') || ''
  if (!authorization) return next()
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) return next(new ApiError(401, 'A Bearer access token is required.', 'UNAUTHENTICATED'))
  try {
    request.user = await verifyAccessToken(match[1])
    return next()
  } catch (error) {
    return next(error)
  }
}
