import { apiRequest } from './apiClient.js'

const tripActivityLoads = new Map()
const ACTIVITY_META_PREFIX = 'tripwise-meta:'

function activityReason(activity) {
  const metadata = {
    place: activity.place || null,
    placeVerification: activity.placeVerification || null,
    conflictAcknowledgement: activity.conflictAcknowledgement || null,
    mealSlot: activity.mealSlot || null,
    mealOptions: Array.isArray(activity.mealOptions) ? activity.mealOptions : [],
    selectedRestaurantId: activity.selectedRestaurantId || null,
    mealSkipped: Boolean(activity.mealSkipped),
  }
  if (!metadata.place && !metadata.placeVerification && !metadata.conflictAcknowledgement && !metadata.mealSlot && !metadata.mealOptions.length && !metadata.selectedRestaurantId && !metadata.mealSkipped) return activity.reason || null
  return `${ACTIVITY_META_PREFIX}${JSON.stringify({ reason: activity.reason || null, ...metadata })}`
}

function parseActivityReason(reason) {
  if (typeof reason !== 'string' || !reason.startsWith(ACTIVITY_META_PREFIX)) return { reason: reason || null }
  try {
    const metadata = JSON.parse(reason.slice(ACTIVITY_META_PREFIX.length))
    return metadata && typeof metadata === 'object' ? metadata : { reason }
  } catch { return { reason } }
}

function endpoint(tripId, activityId = null) {
  const base = `trips/${encodeURIComponent(tripId)}/activities`
  return activityId === null ? base : `${base}/${encodeURIComponent(activityId)}`
}

function durationValue(value) {
  if (Number.isFinite(value)) return value
  const minutes = Number.parseInt(String(value || ''), 10)
  return Number.isFinite(minutes) ? minutes : null
}

export function activityToApi(activity, day) {
  const transport = activity.transportAfter
  return {
    title: activity.title,
    description: activity.description || null,
    category: activity.category || null,
    location: activity.location || null,
    date: day.date,
    dayNumber: day.dayNumber,
    startTime: activity.startTime || null,
    durationMinutes: activity.durationMinutes ?? null,
    estimatedCost: activity.estimatedCost ?? null,
    reason: activityReason(activity),
    provenance: activity.provenance || null,
    transportMode: transport?.mode || null,
    transportDurationMinutes: durationValue(transport?.durationMinutes ?? transport?.duration),
    transportEstimatedCost: transport?.estimatedCost ?? null,
    sortOrder: activity.sortOrder ?? null,
  }
}

export function activityFromApi(activity) {
  const metadata = parseActivityReason(activity.reason)
  return {
    ...metadata,
    id: activity.id,
    dayNumber: activity.dayNumber,
    date: activity.date,
    title: activity.title,
    description: activity.description || '',
    category: activity.category || 'Explore',
    location: activity.location || '',
    startTime: activity.startTime || '',
    durationMinutes: activity.durationMinutes ?? 0,
    estimatedCost: activity.estimatedCost ?? 0,
    provenance: activity.provenance || 'user',
    transportAfter: activity.transportMode ? {
      mode: activity.transportMode,
      duration: activity.transportDurationMinutes ? `${activity.transportDurationMinutes} min` : '',
      durationMinutes: activity.transportDurationMinutes,
      estimatedCost: activity.transportEstimatedCost ?? 0,
    } : null,
    sortOrder: activity.sortOrder,
  }
}

function unwrapActivity(response) {
  return activityFromApi(response?.data?.activity)
}

export async function listTripActivities(tripId) {
  const response = await apiRequest(endpoint(tripId))
  return (response?.data?.activities || []).map(activityFromApi)
}

export async function saveItineraryActivities(tripId, days) {
  const existing = await listTripActivities(tripId)
  const created = []
  const matchedIds = new Set()
  for (const day of days || []) {
    for (const activity of day.activities || []) {
      const match = existing.find((item) => Number(item.dayNumber) === Number(day.dayNumber)
        && !matchedIds.has(String(item.id))
        && item.title.trim().toLowerCase() === activity.title.trim().toLowerCase())
      if (match) {
        matchedIds.add(String(match.id))
        created.push({ dayNumber: day.dayNumber, activity: match })
        continue
      }
      const stored = await createTripActivity(tripId, activity, day)
      existing.push({ ...stored, dayNumber: day.dayNumber, date: day.date })
      created.push({ dayNumber: day.dayNumber, activity: stored })
    }
  }
  return (days || []).map((day) => ({
    ...day,
    activities: created.filter((entry) => Number(entry.dayNumber) === Number(day.dayNumber)).map((entry) => entry.activity),
  }))
}

export function loadOrCreateTripActivities(tripId, days) {
  if (tripActivityLoads.has(String(tripId))) return tripActivityLoads.get(String(tripId))
  const load = (async () => {
    const existing = await listTripActivities(tripId)
    if (existing.length) return existing.map((activity) => ({ dayNumber: activity.dayNumber, activity }))
    if (!days?.length) return []
    const created = []
    for (const day of days) {
      for (const activity of day.activities || []) {
        created.push({ dayNumber: day.dayNumber, activity: await createTripActivity(tripId, activity, day) })
      }
    }
    return created
  })()
  tripActivityLoads.set(String(tripId), load)
  return load.finally(() => tripActivityLoads.delete(String(tripId)))
}

export async function createTripActivity(tripId, activity, day) {
  const response = await apiRequest(endpoint(tripId), { method: 'POST', body: activityToApi(activity, day) })
  return unwrapActivity(response)
}

export async function updateTripActivity(tripId, activity, day) {
  const response = await apiRequest(endpoint(tripId, activity.id), { method: 'PATCH', body: activityToApi(activity, day) })
  return unwrapActivity(response)
}

export async function deleteTripActivity(tripId, activityId) {
  await apiRequest(endpoint(tripId, activityId), { method: 'DELETE' })
}
