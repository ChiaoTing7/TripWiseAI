import mysql from 'mysql2/promise'
import { env } from './env.js'

const localDatabaseHosts = new Set(['localhost', '127.0.0.1', '::1'])
const allowLocalPublicKeyRetrieval = localDatabaseHosts.has(String(env.database.host || '').toLowerCase())

const pool = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  database: env.database.name,
  user: env.database.user,
  password: env.database.password,
  allowPublicKeyRetrieval: allowLocalPublicKeyRetrieval,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
  supportBigNumbers: true,
  bigNumberStrings: true,
})

export default pool
