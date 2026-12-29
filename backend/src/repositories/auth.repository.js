import pool from '../config/database.js'

export async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1',
    [email],
  )
  return rows[0] || null
}

export async function createUser({ name, email, passwordHash }) {
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash],
  )
  return { id: String(result.insertId), name, email }
}

export async function replaceRefreshSession({ userId, tokenHash, expiresAt }) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    await connection.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [userId])
    const [result] = await connection.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, tokenHash, expiresAt],
    )
    await connection.commit()
    return String(result.insertId)
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function findActiveSession(sessionId, userId) {
  const [rows] = await pool.execute(
    `SELECT id FROM refresh_tokens
     WHERE id = ? AND user_id = ? AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP()
     LIMIT 1`,
    [sessionId, userId],
  )
  return rows[0] || null
}

export async function revokeSession(sessionId, userId) {
  const [result] = await pool.execute(
    `UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP()
     WHERE id = ? AND user_id = ? AND revoked_at IS NULL`,
    [sessionId, userId],
  )
  return result.affectedRows > 0
}
