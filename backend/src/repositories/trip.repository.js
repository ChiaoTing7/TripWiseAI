import pool from '../config/database.js'

const tripColumns = `id, user_id, name, destination_mode, start_date, end_date,
  adults, children, budget_level, currency, pace, status, created_at, updated_at`

function dateOnly(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value
}

function normalizeStatus(status) {
  const value = String(status || '').toLowerCase()
  return value === 'confirmed' || value === 'upcoming' || value === 'completed'
    ? 'confirmed'
    : 'saved'
}

function mapTrip(row, destinations, interests, constraints) {
  const tripId = String(row.id)
  const tripDestinations = destinations
    .filter((item) => String(item.trip_id) === tripId)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item) => ({ name: item.destination_name, region: item.destination_region }))
  const tripConstraints = constraints.filter((item) => String(item.trip_id) === tripId)
  const constraintValues = {
    accessibility: [],
    dietary: [],
    mustDo: [],
    avoid: [],
  }
  for (const item of tripConstraints) {
    const key = item.constraint_type === 'must_do' ? 'mustDo' : item.constraint_type
    constraintValues[key].push(item.constraint_value)
  }
  return {
    id: tripId,
    name: row.name,
    destination: {
      mode: row.destination_mode,
      query: tripDestinations.map((item) => [item.name, item.region].filter(Boolean).join(', ')).join(' · ') || null,
    },
    destinations: tripDestinations,
    startDate: dateOnly(row.start_date),
    endDate: dateOnly(row.end_date),
    adults: Number(row.adults),
    children: Number(row.children),
    travellers: Number(row.adults) + Number(row.children),
    budgetLevel: row.budget_level,
    currency: row.currency,
    pace: row.pace,
    status: normalizeStatus(row.status),
    interests: interests
      .filter((item) => String(item.trip_id) === tripId)
      .sort((a, b) => a.interest.localeCompare(b.interest))
      .map((item) => item.interest),
    constraints: constraintValues,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  }
}

async function fetchTripRows(executor, userId, tripId) {
  const condition = tripId === undefined ? 'user_id = ?' : 'user_id = ? AND id = ?'
  const values = tripId === undefined ? [userId] : [userId, tripId]
  const [trips] = await executor.execute(
    `SELECT ${tripColumns} FROM trips WHERE ${condition} ORDER BY updated_at DESC, id DESC`,
    values,
  )
  if (!trips.length) return []

  const ids = trips.map((trip) => String(trip.id))
  const placeholders = ids.map(() => '?').join(', ')
  const [[destinations], [interests], [constraints]] = await Promise.all([
    executor.execute(
      `SELECT trip_id, destination_name, destination_region, sort_order
       FROM trip_destinations WHERE trip_id IN (${placeholders})`,
      ids,
    ),
    executor.execute(
      `SELECT trip_id, interest FROM trip_interests WHERE trip_id IN (${placeholders})`,
      ids,
    ),
    executor.execute(
      `SELECT trip_id, constraint_type, constraint_value
       FROM trip_constraints WHERE trip_id IN (${placeholders})`,
      ids,
    ),
  ])
  return trips.map((trip) => mapTrip(trip, destinations, interests, constraints))
}

export async function listTrips(userId) {
  return fetchTripRows(pool, userId)
}

export async function findTripById(userId, tripId) {
  const trips = await fetchTripRows(pool, userId, tripId)
  return trips[0] || null
}

async function insertChildren(connection, tripId, trip) {
  for (const [index, destination] of trip.destinations.entries()) {
    await connection.execute(
      `INSERT INTO trip_destinations
       (trip_id, destination_name, destination_region, sort_order) VALUES (?, ?, ?, ?)`,
      [tripId, destination.name, destination.region, index + 1],
    )
  }
  for (const interest of trip.interests) {
    await connection.execute(
      'INSERT INTO trip_interests (trip_id, interest) VALUES (?, ?)',
      [tripId, interest],
    )
  }
  for (const [type, values] of Object.entries(trip.constraints)) {
    const databaseType = type === 'mustDo' ? 'must_do' : type
    for (const value of values) {
      await connection.execute(
        'INSERT INTO trip_constraints (trip_id, constraint_type, constraint_value) VALUES (?, ?, ?)',
        [tripId, databaseType, value],
      )
    }
  }
}

function tripValues(userId, trip) {
  return [
    userId,
    trip.name,
    trip.destinationMode,
    trip.startDate,
    trip.endDate,
    trip.adults,
    trip.children,
    trip.budgetLevel,
    trip.currency,
    trip.pace,
    trip.status,
  ]
}

export async function createTrip(userId, trip) {
  const connection = await pool.getConnection()
  let tripId
  try {
    await connection.beginTransaction()
    const [result] = await connection.execute(
      `INSERT INTO trips
       (user_id, name, destination_mode, start_date, end_date, adults, children,
        budget_level, currency, pace, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      tripValues(userId, trip),
    )
    tripId = String(result.insertId)
    await insertChildren(connection, tripId, trip)
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return findTripById(userId, tripId)
}

export async function updateTrip(userId, tripId, trip) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [ownedRows] = await connection.execute(
      'SELECT id FROM trips WHERE id = ? AND user_id = ? FOR UPDATE',
      [tripId, userId],
    )
    if (!ownedRows.length) {
      await connection.rollback()
      return null
    }
    await connection.execute(
      `UPDATE trips SET name = ?, destination_mode = ?, start_date = ?, end_date = ?,
       adults = ?, children = ?, budget_level = ?, currency = ?, pace = ?, status = ?
       WHERE id = ? AND user_id = ?`,
      [
        trip.name,
        trip.destinationMode,
        trip.startDate,
        trip.endDate,
        trip.adults,
        trip.children,
        trip.budgetLevel,
        trip.currency,
        trip.pace,
        trip.status,
        tripId,
        userId,
      ],
    )
    await connection.execute('DELETE FROM trip_destinations WHERE trip_id = ?', [tripId])
    await connection.execute('DELETE FROM trip_interests WHERE trip_id = ?', [tripId])
    await connection.execute('DELETE FROM trip_constraints WHERE trip_id = ?', [tripId])
    await insertChildren(connection, tripId, trip)
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return findTripById(userId, tripId)
}

export async function deleteTrip(userId, tripId) {
  const [result] = await pool.execute(
    'DELETE FROM trips WHERE id = ? AND user_id = ?',
    [tripId, userId],
  )
  return result.affectedRows > 0
}
