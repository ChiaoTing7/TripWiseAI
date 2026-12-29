import pool from '../config/database.js'

function dateOnly(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value
}

function mapActivity(row) {
  return {
    id: String(row.id),
    tripId: String(row.trip_id),
    itineraryDayId: String(row.itinerary_day_id),
    dayNumber: Number(row.day_number),
    date: dateOnly(row.activity_date),
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes === null ? null : Number(row.duration_minutes),
    estimatedCost: row.estimated_cost === null ? null : Number(row.estimated_cost),
    imageUrl: row.image_url,
    reason: row.reason,
    provenance: row.provenance,
    transportMode: row.transport_mode,
    transportDurationMinutes: row.transport_duration_minutes === null ? null : Number(row.transport_duration_minutes),
    transportEstimatedCost: row.transport_estimated_cost === null ? null : Number(row.transport_estimated_cost),
    sortOrder: Number(row.sort_order),
    currency: row.trip_currency,
  }
}

const activitySelect = `SELECT a.id, d.trip_id, a.itinerary_day_id, d.day_number,
  d.date AS activity_date, a.title, a.description, a.category, a.location,
  a.start_time, a.duration_minutes, a.estimated_cost, a.image_url, a.reason,
  a.provenance, a.transport_mode, a.transport_duration_minutes,
  a.transport_estimated_cost, a.sort_order, t.currency AS trip_currency
  FROM activities a
  JOIN itinerary_days d ON d.id = a.itinerary_day_id
  JOIN trips t ON t.id = d.trip_id`

async function ownedTrip(executor, userId, tripId, lock = false) {
  const [rows] = await executor.execute(
    `SELECT id, start_date, end_date, currency FROM trips WHERE id = ? AND user_id = ?${lock ? ' FOR UPDATE' : ''}`,
    [tripId, userId],
  )
  if (!rows[0]) return null
  return {
    id: String(rows[0].id),
    startDate: dateOnly(rows[0].start_date),
    endDate: dateOnly(rows[0].end_date),
    currency: rows[0].currency,
  }
}

async function findDayById(executor, tripId, dayId) {
  const [rows] = await executor.execute(
    'SELECT id, day_number, date FROM itinerary_days WHERE trip_id = ? AND id = ? LIMIT 1',
    [tripId, dayId],
  )
  return rows[0] || null
}

async function resolveDay(executor, trip, day) {
  if (day.itineraryDayId) {
    const existing = await findDayById(executor, trip.id, day.itineraryDayId)
    if (!existing) return null
    if (day.date && dateOnly(existing.date) !== day.date) return null
    return existing
  }

  const [byDate] = await executor.execute(
    'SELECT id, day_number, date FROM itinerary_days WHERE trip_id = ? AND date = ? LIMIT 1',
    [trip.id, day.date],
  )
  if (byDate[0]) return byDate[0]

  const [byNumber] = await executor.execute(
    'SELECT id, day_number, date FROM itinerary_days WHERE trip_id = ? AND day_number = ? LIMIT 1',
    [trip.id, day.dayNumber],
  )
  if (byNumber[0]) return null

  const [result] = await executor.execute(
    'INSERT INTO itinerary_days (trip_id, day_number, date) VALUES (?, ?, ?)',
    [trip.id, day.dayNumber, day.date],
  )
  return { id: String(result.insertId), day_number: day.dayNumber, date: day.date }
}

async function nextSortOrder(executor, dayId) {
  const [rows] = await executor.execute(
    'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM activities WHERE itinerary_day_id = ?',
    [dayId],
  )
  return Number(rows[0].next_order)
}

export async function listActivities(userId, tripId) {
  const trip = await ownedTrip(pool, userId, tripId)
  if (!trip) return null
  const [rows] = await pool.execute(
    `${activitySelect} WHERE t.id = ? AND t.user_id = ? ORDER BY d.day_number, a.sort_order, a.id`,
    [tripId, userId],
  )
  return rows.map(mapActivity)
}

export async function findTripForActivities(userId, tripId) {
  return ownedTrip(pool, userId, tripId)
}

export async function findActivityById(userId, tripId, activityId) {
  const [rows] = await pool.execute(
    `${activitySelect} WHERE t.id = ? AND t.user_id = ? AND a.id = ? LIMIT 1`,
    [tripId, userId, activityId],
  )
  return rows[0] ? mapActivity(rows[0]) : null
}

export async function createActivity(userId, tripId, activity) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const trip = await ownedTrip(connection, userId, tripId, true)
    if (!trip) {
      await connection.rollback()
      return null
    }
    const day = await resolveDay(connection, trip, activity.day)
    if (!day) {
      await connection.rollback()
      return false
    }
    const sortOrder = activity.sortOrder ?? await nextSortOrder(connection, day.id)
    const [result] = await connection.execute(
      `INSERT INTO activities
       (itinerary_day_id, title, description, category, location, start_time,
        duration_minutes, estimated_cost, image_url, reason, provenance,
        transport_mode, transport_duration_minutes, transport_estimated_cost, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        day.id, activity.title, activity.description, activity.category, activity.location,
        activity.startTime, activity.durationMinutes, activity.estimatedCost, activity.imageUrl,
        activity.reason, activity.provenance, activity.transportMode,
        activity.transportDurationMinutes, activity.transportEstimatedCost, sortOrder,
      ],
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

export async function updateActivity(userId, tripId, activityId, activity) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const trip = await ownedTrip(connection, userId, tripId, true)
    if (!trip) {
      await connection.rollback()
      return null
    }
    const [rows] = await connection.execute(
      `${activitySelect} WHERE t.id = ? AND t.user_id = ? AND a.id = ? FOR UPDATE`,
      [tripId, userId, activityId],
    )
    if (!rows[0]) {
      await connection.rollback()
      return null
    }
    const current = mapActivity(rows[0])
    const targetDay = activity.day
      ? await resolveDay(connection, trip, activity.day)
      : { id: current.itineraryDayId }
    if (!targetDay) {
      await connection.rollback()
      return false
    }
    const dayChanged = String(targetDay.id) !== current.itineraryDayId
    const sortOrder = activity.sortOrder ?? (dayChanged ? await nextSortOrder(connection, targetDay.id) : current.sortOrder)
    await connection.execute(
      `UPDATE activities SET itinerary_day_id = ?, title = ?, description = ?, category = ?,
       location = ?, start_time = ?, duration_minutes = ?, estimated_cost = ?, image_url = ?,
       reason = ?, provenance = ?, transport_mode = ?, transport_duration_minutes = ?,
       transport_estimated_cost = ?, sort_order = ? WHERE id = ?`,
      [
        targetDay.id, activity.title, activity.description, activity.category, activity.location,
        activity.startTime, activity.durationMinutes, activity.estimatedCost, activity.imageUrl,
        activity.reason, activity.provenance, activity.transportMode,
        activity.transportDurationMinutes, activity.transportEstimatedCost, sortOrder, activityId,
      ],
    )
    await connection.commit()
    return true
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function deleteActivity(userId, tripId, activityId) {
  const [result] = await pool.execute(
    `DELETE a FROM activities a
     JOIN itinerary_days d ON d.id = a.itinerary_day_id
     JOIN trips t ON t.id = d.trip_id
     WHERE t.id = ? AND t.user_id = ? AND a.id = ?`,
    [tripId, userId, activityId],
  )
  return result.affectedRows > 0
}
