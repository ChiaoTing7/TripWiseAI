import { randomBytes, createHash } from 'node:crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import * as authRepository from '../repositories/auth.repository.js'
import { ApiError } from './api-error.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordRounds = 12

function cleanEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function validateCredentials({ name, email, password }, registering = false) {
  if (registering && (typeof name !== 'string' || !name.trim())) {
    throw new ApiError(400, 'Name is required.', 'VALIDATION_ERROR')
  }
  if (registering && name.trim().length > 100) {
    throw new ApiError(400, 'Name must be 100 characters or fewer.', 'VALIDATION_ERROR')
  }
  const normalizedEmail = cleanEmail(email)
  if (!normalizedEmail || normalizedEmail.length > 255 || !emailPattern.test(normalizedEmail)) {
    throw new ApiError(400, 'Enter a valid email address.', 'VALIDATION_ERROR')
  }
  if (typeof password !== 'string' || !password) {
    throw new ApiError(400, 'Password is required.', 'VALIDATION_ERROR')
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new ApiError(400, 'Password must be no more than 72 UTF-8 bytes.', 'VALIDATION_ERROR')
  }
  if (registering && password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.', 'VALIDATION_ERROR')
  }
  return { name: registering ? name.trim() : undefined, email: normalizedEmail, password }
}

function requireJwtConfiguration() {
  if (!env.jwtAccessSecret || env.jwtAccessSecret.length < 32) {
    throw new ApiError(503, 'Authentication is not configured.', 'AUTH_NOT_CONFIGURED')
  }
  if (!Number.isInteger(env.refreshTokenTtlDays) || env.refreshTokenTtlDays < 1) {
    throw new ApiError(503, 'Authentication is not configured.', 'AUTH_NOT_CONFIGURED')
  }
}

export async function register(input = {}) {
  const credentials = validateCredentials(input, true)
  const passwordHash = await bcrypt.hash(credentials.password, passwordRounds)
  try {
    const user = await authRepository.createUser({
      name: credentials.name,
      email: credentials.email,
      passwordHash,
    })
    return user
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_ALREADY_EXISTS')
    }
    throw error
  }
}

export async function login(input = {}) {
  const credentials = validateCredentials(input)
  const user = await authRepository.findUserByEmail(credentials.email)
  if (!user || !(await bcrypt.compare(credentials.password, user.password_hash))) {
    throw new ApiError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS')
  }
  requireJwtConfiguration()

  const refreshToken = randomBytes(64).toString('base64url')
  const tokenHash = createHash('sha256').update(refreshToken).digest('hex')
  const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 86400000)
  const sessionId = await authRepository.replaceRefreshSession({
    userId: String(user.id),
    tokenHash,
    expiresAt,
  })

  try {
    const accessToken = jwt.sign(
      { sid: sessionId },
      env.jwtAccessSecret,
      { subject: String(user.id), expiresIn: env.jwtAccessExpiresIn },
    )
    return {
      user: { id: String(user.id), name: user.name, email: user.email },
      accessToken,
      tokenType: 'Bearer',
      expiresIn: env.jwtAccessExpiresIn,
      refreshToken,
    }
  } catch {
    await authRepository.revokeSession(sessionId, String(user.id))
    throw new ApiError(503, 'Authentication is not configured.', 'AUTH_NOT_CONFIGURED')
  }
}

export async function verifyAccessToken(token) {
  let payload
  try {
    payload = jwt.verify(token, env.jwtAccessSecret)
  } catch {
    throw new ApiError(401, 'Access token is invalid or expired.', 'UNAUTHENTICATED')
  }
  if (!payload || typeof payload !== 'object' || !payload.sub || !payload.sid) {
    throw new ApiError(401, 'Access token is invalid or expired.', 'UNAUTHENTICATED')
  }
  const activeSession = await authRepository.findActiveSession(String(payload.sid), String(payload.sub))
  if (!activeSession) {
    throw new ApiError(401, 'Session is no longer active.', 'SESSION_REVOKED')
  }
  return { userId: String(payload.sub), sessionId: String(payload.sid) }
}

export async function logout({ userId, sessionId }) {
  await authRepository.revokeSession(sessionId, userId)
}
