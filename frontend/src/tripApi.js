import { apiRequest } from './apiClient.js'
import { getTrips, saveTrips } from './tripStore.js'
import { activityFromApi, activityToApi } from './activityApi.js'

function toTripPayload(trip) {
  return {
    name: trip.name,
    destination: { mode: 'specified' },
    destinations: (trip.destinations || []).map((destination) => {
      const [name, ...region] = String(destination).split(',')
      return { name: name.trim(), region: region.join(',').trim() || null }
    }),
    startDate: trip.startDate,
    endDate: trip.endDate,
    adults: trip.adults,
    children: trip.children,
    budgetLevel: trip.budget || trip.budgetLevel || null,
    currency: trip.currency || 'MYR',
    pace: trip.pace || null,
    interests: trip.interests || [],
    constraints: trip.constraints || { accessibility: [], dietary: [], mustDo: [], avoid: [] },
  }
}

function fromApiTrip(remote, local = null) {
  const destinations = remote.destinations.map(({ name, region }) => [name, region].filter(Boolean).join(', '))
  return {
    ...local,
    id: remote.id,
    name: remote.name,
    destinations,
    startDate: remote.startDate,
    endDate: remote.endDate,
    adults: remote.adults,
    children: remote.children,
    budget: (remote.budgetLevel || local?.budget || 'moderate').toLowerCase(),
    currency: remote.currency,
    interests: remote.interests || [],
    pace: remote.pace || 'balanced',
    status: remote.status,
    saved: true,
    createdAt: remote.createdAt,
    updatedAt: remote.updatedAt,
    ownerId: local?.ownerId,
  }
}

function cacheTrip(trip, userId) {
  const trips = getTrips(userId)
  const index = trips.findIndex((item) => String(item.id) === String(trip.id))
  if (index < 0) trips.unshift({ ...trip, ownerId: userId })
  else trips[index] = { ...trips[index], ...trip, ownerId: userId }
  saveTrips(trips, userId)
  return trip
}

function unwrapTrip(response) {
  return response?.data?.trip
}

export async function listUserTrips(userId) {
  const response = await apiRequest('trips')
  const cachedTrips = getTrips(userId)
  const unsavedTrips = cachedTrips.filter((trip) => !trip.saved)
  const trips = (response?.data?.trips || []).map((remote) => fromApiTrip(remote, cachedTrips.find((trip) => String(trip.id) === String(remote.id))))
  saveTrips([...unsavedTrips, ...trips], userId)
  return trips
}

export async function getUserTrip(userId, tripId) {
  const response = await apiRequest(`trips/${encodeURIComponent(tripId)}`)
  const remote = unwrapTrip(response)
  if (!remote) return null
  return cacheTrip(fromApiTrip(remote, getTrips(userId).find((trip) => String(trip.id) === String(remote.id))), userId)
}

export async function createUserTrip(userId, trip) {
  const response = await apiRequest('trips', { method: 'POST', body: toTripPayload(trip) })
  const saved = fromApiTrip(unwrapTrip(response), { ...trip, saved: true, status: 'saved' })
  const trips = getTrips(userId).filter((item) => String(item.id) !== String(trip.id))
  trips.unshift({ ...saved, ownerId: userId })
  saveTrips(trips, userId)
  return saved
}

export async function updateUserTrip(userId, trip) {
  const response = await apiRequest(`trips/${encodeURIComponent(trip.id)}`, { method: 'PUT', body: toTripPayload(trip) })
  return cacheTrip(fromApiTrip(unwrapTrip(response), trip), userId)
}

export async function applyUserItinerary(userId, trip) {
  const response = await apiRequest(`trips/${encodeURIComponent(trip.id)}/itinerary`, {
    method: 'PUT',
    body: {
      trip: toTripPayload(trip),
      days: (trip.days || []).map((day) => ({
        dayNumber: day.dayNumber,
        date: day.date,
        activities: (day.activities || []).map((activity) => activityToApi(activity, day)),
      })),
    },
  })
  const saved = fromApiTrip(response?.data?.trip, trip)
  const activities = (response?.data?.activities || []).map(activityFromApi)
  saved.days = (trip.days || []).map((day) => ({
    ...day,
    activities: activities.filter((activity) => Number(activity.dayNumber) === Number(day.dayNumber)),
  }))
  return cacheTrip(saved, userId)
}

export async function setUserTripStatus(userId, tripId, status) {
  const response = await apiRequest(`trips/${encodeURIComponent(tripId)}/status`, { method: 'PATCH', body: { status } })
  const existing = getTrips(userId).find((trip) => String(trip.id) === String(tripId))
  return cacheTrip(fromApiTrip(unwrapTrip(response), existing), userId)
}

export async function deleteUserTrip(userId, tripId) {
  await apiRequest(`trips/${encodeURIComponent(tripId)}`, { method: 'DELETE' })
  saveTrips(getTrips(userId).filter((trip) => String(trip.id) !== String(tripId)), userId)
}

export async function duplicateUserTrip(userId, trip) {
  return createUserTrip(userId, { ...trip, name: `Copy of ${trip.name}`, status: 'saved' })
}

export async function searchCityOptions(countryCode, query, signal) {
  const params = new URLSearchParams({ countryCode, query })
  const response = await apiRequest('ai/cities?' + params, { auth: false, signal })
  return response?.data?.cities || []
}

export async function generateAiItinerary({ destination, countryCode, destinations, startDate, endDate, currency, budgetLevel, preferences }) {
  const response = await apiRequest('ai/itineraries/generate', {
    method: 'POST',
    body: { destination, countryCode, destinations, startDate, endDate, currency, budgetLevel, preferences },
  })
  return response?.data?.itinerary
}

export async function modifyAiItinerary(itinerary, instructions) {
  const compactItinerary = {
    name: itinerary.name,
    destinations: itinerary.destinations,
    startDate: itinerary.startDate,
    endDate: itinerary.endDate,
    adults: itinerary.adults,
    children: itinerary.children,
    budget: itinerary.budget,
    budgetLevel: itinerary.budgetLevel,
    currency: itinerary.currency,
    interests: itinerary.interests || [],
    pace: itinerary.pace || 'balanced',
    status: itinerary.status,
    saved: itinerary.saved,
    days: (itinerary.days || []).map((day) => ({
      dayNumber: day.dayNumber,
      date: day.date,
      destination: day.destination,
      title: day.title,
      activities: (day.activities || []).map((activity) => ({
        id: activity.id,
        title: activity.title,
        description: activity.description || '',
        category: activity.category || 'Explore',
        location: activity.location || '',
        placeId: activity.place?.placeId || activity.placeId || null,
        placeSearchQuery: activity.placeSearchQuery || '',
        startTime: activity.startTime,
        durationMinutes: activity.durationMinutes,
        estimatedCost: activity.estimatedCost,
        transportAfter: activity.transportAfter ? {
          mode: activity.transportAfter.mode || '',
          duration: activity.transportAfter.duration || '',
          estimatedCost: activity.transportAfter.estimatedCost || 0,
        } : null,
        mealSlot: activity.mealSlot || null,
      })),
    })),
  }
  const response = await apiRequest('ai/itineraries/modify', {
    method: 'POST',
    body: { itinerary: compactItinerary, instructions },
  })
  const modified = response?.data?.itinerary
  if (!modified?.days) return modified

  return {
    ...modified,
    days: modified.days.map((day) => {
      const originalDay = (itinerary.days || []).find((item) => Number(item.dayNumber) === Number(day.dayNumber))
        || (itinerary.days || []).find((item) => item.date === day.date)
      if (!originalDay) return day
      return {
        ...originalDay,
        ...day,
        activities: (day.activities || []).map((activity) => {
          const originalActivity = (originalDay.activities || []).find((item) => String(item.id) === String(activity.id))
          const originalMeal = activity.mealSlot
            ? (originalDay.activities || []).find((item) => item.mealSlot === activity.mealSlot)
            : null
          if (originalMeal) {
            return {
              ...activity,
              ...originalMeal,
              id: originalMeal.id,
              title: activity.title,
              startTime: activity.startTime,
              durationMinutes: activity.durationMinutes,
            }
          }
          const samePlace = originalActivity
            && originalActivity.title?.trim().toLowerCase() === activity.title?.trim().toLowerCase()
            && (originalActivity.location || '') === (activity.location || '')
          return samePlace
            ? { ...activity, place: originalActivity.place, placeVerification: originalActivity.placeVerification }
            : activity
        }),
      }
    }),
  }
}
