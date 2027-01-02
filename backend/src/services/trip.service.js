import * as tripRepository from '../repositories/trip.repository.js'
import * as activityService from './activity.service.js'
import { ApiError } from './api-error.js'

const constraintKeys = ['accessibility', 'dietary', 'mustDo', 'avoid']
const tripStatuses = ['saved', 'confirmed']

function invalid(message) {
  throw new ApiError(400, message, 'VALIDATION_ERROR')
}

function objectInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Request body must be a JSON object.')
  return input
}

function validDate(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    invalid(`${field} must use YYYY-MM-DD format.`)
  }
  const parsed = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    invalid(`${field} must be a valid date.`)
  }
  return value
}

function stringList(value, field, maxLength) {
  if (!Array.isArray(value)) invalid(`${field} must be an array.`)
  const normalized = value.map((item) => {
    if (typeof item !== 'string' || !item.trim() || item.trim().length > maxLength) {
      invalid(`${field} items must be non-empty strings of at most ${maxLength} characters.`)
    }
    return item.trim()
  })
  if (new Set(normalized).size !== normalized.length) invalid(`${field} must not contain duplicates.`)
  return normalized
}

function normalizeDestinations(input, current) {
  if (input.destinations === undefined && input.destination === undefined && current) {
    return { mode: current.destination.mode, destinations: current.destinations }
  }
  const source = input.destinations ?? (input.destination?.query ? [input.destination.query] : [])
  if (!Array.isArray(source)) invalid('destinations must be an array.')
  const destinations = source.map((item) => {
    const value = typeof item === 'string' ? { name: item, region: null } : item
    if (!value || typeof value.name !== 'string' || !value.name.trim() || value.name.trim().length > 150) {
      invalid('Each destination must have a name of at most 150 characters.')
    }
    if (value.region != null && (typeof value.region !== 'string' || value.region.trim().length > 150)) {
      invalid('Destination region must be at most 150 characters.')
    }
    return { name: value.name.trim(), region: value.region?.trim() || null }
  })
  const mode = input.destination?.mode ?? input.destinationMode ?? current?.destination.mode ?? 'specified'
  if (!['specified', 'ideas'].includes(mode)) invalid('destination.mode must be specified or ideas.')
  if (mode === 'specified' && !destinations.length) invalid('Add at least one destination or choose ideas mode.')
  return { mode, destinations }
}

function normalizeConstraints(input, current) {
  const source = input.constraints ?? current?.constraints ?? {}
  if (!source || typeof source !== 'object' || Array.isArray(source)) invalid('constraints must be an object.')
  const constraints = {}
  for (const key of constraintKeys) {
    constraints[key] = source[key] === undefined
      ? (current?.constraints[key] ?? [])
      : stringList(source[key], `constraints.${key}`, 255)
  }
  return constraints
}

function buildTrip(input, current = null) {
  objectInput(input)
  const destination = normalizeDestinations(input, current)
  const startDate = validDate(input.startDate ?? current?.startDate, 'startDate')
  const endDate = validDate(input.endDate ?? current?.endDate, 'endDate')
  if (endDate < startDate) invalid('endDate must be on or after startDate.')

  const adults = input.adults ?? input.travellers ?? current?.adults ?? 1
  const children = input.children ?? current?.children ?? 0
  if (!Number.isInteger(adults) || adults < 1 || adults > 100) invalid('adults must be an integer from 1 to 100.')
  if (!Number.isInteger(children) || children < 0 || children > 100) invalid('children must be an integer from 0 to 100.')

  const name = input.name ?? current?.name ?? (destination.destinations[0]?.name ? `${destination.destinations[0].name} Trip` : 'New Trip')
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 150) invalid('name is required and must be at most 150 characters.')
  const budgetLevel = input.budgetLevel ?? input.constraints?.budgetLevel ?? current?.budgetLevel ?? null
  if (budgetLevel !== null && (typeof budgetLevel !== 'string' || budgetLevel.trim().length > 50)) invalid('budgetLevel must be at most 50 characters.')
  const currency = input.currency ?? current?.currency ?? 'MYR'
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) invalid('currency must be a three-letter uppercase code.')
  const pace = input.pace ?? current?.pace ?? null
  if (pace !== null && !['relaxed', 'balanced', 'packed'].includes(pace)) invalid('pace must be relaxed, balanced, or packed.')
  const status = input.status === undefined ? (current?.status ?? 'saved') : input.status
  if (!tripStatuses.includes(status)) invalid('status must be saved or confirmed.')
  if (!current && status !== 'saved') invalid('New trips must start with saved status.')

  return {
    name: name.trim(),
    destinationMode: destination.mode,
    destinations: destination.destinations,
    startDate,
    endDate,
    adults,
    children,
    budgetLevel: budgetLevel?.trim() ?? null,
    currency,
    pace,
    status,
    interests: input.interests === undefined
      ? (current?.interests ?? [])
      : stringList(input.interests, 'interests', 50),
    constraints: normalizeConstraints(input, current),
  }
}

function validId(id) {
  if (typeof id !== 'string' || !/^\d+$/.test(id) || BigInt(id) < 1n) {
    throw new ApiError(400, 'Trip ID must be a positive integer.', 'VALIDATION_ERROR')
  }
  return id
}

export async function listTrips(userId) {
  return tripRepository.listTrips(userId)
}

export async function getTrip(userId, tripId) {
  const trip = await tripRepository.findTripById(userId, validId(tripId))
  if (!trip) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  return trip
}

export async function createTrip(userId, input) {
  return tripRepository.createTrip(userId, buildTrip(input))
}

export async function updateTrip(userId, tripId, input) {
  const id = validId(tripId)
  const current = await tripRepository.findTripById(userId, id)
  if (!current) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  const updated = await tripRepository.updateTrip(userId, id, buildTrip(input, current))
  if (!updated) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  return updated
}

export async function applyItinerary(userId, tripId, input) {
  const id = validId(tripId)
  objectInput(input)
  if (!Array.isArray(input.days) || !input.days.length) invalid('days must contain at least one itinerary day.')
  const current = await tripRepository.findTripById(userId, id)
  if (!current) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  const trip = buildTrip(input.trip, current)
  if (trip.startDate !== current.startDate || trip.endDate !== current.endDate) {
    throw new ApiError(409, 'Changing trip dates through AI Apply is not supported. The saved itinerary was not changed.', 'ITINERARY_DATE_CHANGE_UNSUPPORTED')
  }
  const expectedDays = Math.round((Date.parse(`${trip.endDate}T00:00:00Z`) - Date.parse(`${trip.startDate}T00:00:00Z`)) / 86400000) + 1
  if (input.days.length !== expectedDays) invalid('days must match the saved trip date range.')
  const days = input.days.map((day, index) => {
    if (!day || day.dayNumber !== index + 1 || day.date !== new Date(Date.parse(`${trip.startDate}T00:00:00Z`) + index * 86400000).toISOString().slice(0, 10) || !Array.isArray(day.activities)) {
      invalid('Each itinerary day must match the saved trip date range and order.')
    }
    return {
      dayNumber: day.dayNumber,
      date: day.date,
      activities: day.activities.map((activity) => activityService.prepareItineraryActivity({
        ...activity,
        date: day.date,
        dayNumber: day.dayNumber,
        sortOrder: undefined,
      }, trip)),
    }
  })
  const result = await tripRepository.applyItinerary(userId, id, trip, days)
  if (result.notFound) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  if (result.dateChanged) throw new ApiError(409, 'The trip dates changed before AI Apply. Reload the itinerary and try again.', 'ITINERARY_DATE_CHANGE_UNSUPPORTED')
  const updatedTrip = await tripRepository.findTripById(userId, id)
  const activities = await activityService.listActivities(userId, id)
  return { trip: updatedTrip, activities }
}

export async function updateTripStatus(userId, tripId, status) {
  if (typeof status !== 'string') invalid('status is required and must be saved or confirmed.')
  return updateTrip(userId, tripId, { status })
}

export async function deleteTrip(userId, tripId) {
  const deleted = await tripRepository.deleteTrip(userId, validId(tripId))
  if (!deleted) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
}
