import * as activityRepository from '../repositories/activity.repository.js'
import { ApiError } from './api-error.js'

const uintMax = 4294967295

function invalid(message) {
  throw new ApiError(400, message, 'VALIDATION_ERROR')
}

function validId(value, field) {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || BigInt(value) < 1n) {
    invalid(`${field} must be a positive integer.`)
  }
  return value
}

function objectInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Request body must be a JSON object.')
  if (Object.hasOwn(input, 'currency')) invalid('Activity currency is inherited from its trip and cannot be set.')
  return input
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid('date must use YYYY-MM-DD format.')
  const parsed = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) invalid('date must be a valid date.')
  return value
}

function dayInfo(input, trip, current) {
  const hasDayInput = input.date !== undefined || input.dayNumber !== undefined || input.itineraryDayId !== undefined
  if (!hasDayInput) return current ? null : invalid('Provide date, dayNumber, or itineraryDayId for the activity.')

  const dayId = input.itineraryDayId === undefined
    ? null
    : validId(String(input.itineraryDayId), 'itineraryDayId')
  let date = input.date === undefined ? null : validDate(input.date)
  let dayNumber = input.dayNumber

  if (dayNumber !== undefined) {
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > uintMax) invalid('dayNumber must be a positive integer.')
    const start = new Date(`${trip.startDate}T00:00:00.000Z`)
    const derivedDate = new Date(start.getTime() + (dayNumber - 1) * 86400000).toISOString().slice(0, 10)
    if (date && date !== derivedDate) invalid('date and dayNumber must identify the same trip day.')
    date = derivedDate
  }

  if (date) {
    if (date < trip.startDate || date > trip.endDate) invalid('Activity date must fall within the trip dates.')
    const start = new Date(`${trip.startDate}T00:00:00.000Z`)
    const calculatedDay = Math.floor((new Date(`${date}T00:00:00.000Z`) - start) / 86400000) + 1
    if (dayNumber !== undefined && dayNumber !== calculatedDay) invalid('dayNumber does not match the trip date.')
    dayNumber = calculatedDay
  }

  if (!date && !dayId) invalid('Provide a valid date, dayNumber, or itineraryDayId.')
  return { itineraryDayId: dayId, date, dayNumber }
}

function nullableString(input, key, current, maxLength = null) {
  if (input[key] === undefined) return current ?? null
  const value = input[key]
  if (value === null) return null
  if (typeof value !== 'string') invalid(`${key} must be a string or null.`)
  if (maxLength !== null && value.length > maxLength) invalid(`${key} must be ${maxLength} characters or fewer.`)
  if (Buffer.byteLength(value, 'utf8') > 65535) invalid(`${key} is too long.`)
  return value
}

function requiredTitle(input, current) {
  const title = input.title === undefined ? current?.title : input.title
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 200) {
    invalid('title is required and must be 200 characters or fewer.')
  }
  return title.trim()
}

function nullableUnsigned(input, key, current, minimum = 0) {
  if (input[key] === undefined) return current ?? null
  const value = input[key]
  if (value === null) return null
  if (!Number.isInteger(value) || value < minimum || value > uintMax) {
    invalid(`${key} must be an integer from ${minimum} to ${uintMax}, or null.`)
  }
  return value
}

function nullableCost(input, key, current) {
  if (input[key] === undefined) return current ?? null
  const value = input[key]
  if (value === null) return null
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : value
  if (typeof text !== 'string' || !/^\d{1,10}(?:\.\d{1,2})?$/.test(text)) {
    invalid(`${key} must be a non-negative amount with at most two decimal places, or null.`)
  }
  return text
}

function nullableTime(input, current) {
  if (input.startTime === undefined) return current ?? null
  const value = input.startTime
  if (value === null) return null
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) {
    invalid('startTime must use HH:MM or HH:MM:SS format, or be null.')
  }
  return value.length === 5 ? `${value}:00` : value
}

function buildActivity(input, trip, current = null) {
  objectInput(input)
  const day = dayInfo(input, trip, current)
  return {
    day,
    title: requiredTitle(input, current),
    description: nullableString(input, 'description', current?.description),
    category: nullableString(input, 'category', current?.category, 50),
    location: nullableString(input, 'location', current?.location, 255),
    startTime: nullableTime(input, current?.startTime),
    durationMinutes: nullableUnsigned(input, 'durationMinutes', current?.durationMinutes, 0),
    estimatedCost: nullableCost(input, 'estimatedCost', current?.estimatedCost),
    imageUrl: nullableString(input, 'imageUrl', current?.imageUrl),
    reason: nullableString(input, 'reason', current?.reason),
    provenance: nullableString(input, 'provenance', current?.provenance, 50),
    transportMode: nullableString(input, 'transportMode', current?.transportMode, 50),
    transportDurationMinutes: nullableUnsigned(input, 'transportDurationMinutes', current?.transportDurationMinutes, 0),
    transportEstimatedCost: nullableCost(input, 'transportEstimatedCost', current?.transportEstimatedCost),
    sortOrder: nullableUnsigned(input, 'sortOrder', current?.sortOrder, 0),
  }
}

export function prepareItineraryActivity(input, trip) {
  return buildActivity(input, trip)
}

function mapDuplicate(error) {
  if (error.code === 'ER_DUP_ENTRY') {
    throw new ApiError(409, 'The requested activity order or itinerary day already exists.', 'CONFLICT')
  }
  throw error
}

export async function listActivities(userId, tripId) {
  const id = validId(tripId, 'tripId')
  const activities = await activityRepository.listActivities(userId, id)
  if (!activities) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  return activities
}

export async function getActivity(userId, tripId, activityId) {
  const trip = validId(tripId, 'tripId')
  const activity = await activityRepository.findActivityById(userId, trip, validId(activityId, 'activityId'))
  if (!activity) throw new ApiError(404, 'Activity not found.', 'NOT_FOUND')
  return activity
}

export async function createActivity(userId, tripId, input) {
  const id = validId(tripId, 'tripId')
  const trip = await activityRepository.findTripForActivities(userId, id)
  if (!trip) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
  const activity = buildActivity(input, trip)
  try {
    const activityId = await activityRepository.createActivity(userId, id, activity)
    if (activityId === null) throw new ApiError(404, 'Trip not found.', 'NOT_FOUND')
    if (activityId === false) throw new ApiError(409, 'An itinerary day with that day number already exists.', 'CONFLICT')
    return activityRepository.findActivityById(userId, id, activityId)
  } catch (error) {
    mapDuplicate(error)
  }
}

export async function updateActivity(userId, tripId, activityId, input) {
  const tripIdValue = validId(tripId, 'tripId')
  const activityIdValue = validId(activityId, 'activityId')
  const [trip, current] = await Promise.all([
    activityRepository.findTripForActivities(userId, tripIdValue),
    activityRepository.findActivityById(userId, tripIdValue, activityIdValue),
  ])
  if (!trip || !current) throw new ApiError(404, 'Activity not found.', 'NOT_FOUND')
  const activity = buildActivity(input, trip, current)
  try {
    const updated = await activityRepository.updateActivity(userId, tripIdValue, activityIdValue, activity)
    if (updated === null) throw new ApiError(404, 'Activity not found.', 'NOT_FOUND')
    if (updated === false) throw new ApiError(409, 'An itinerary day with that day number already exists.', 'CONFLICT')
    return activityRepository.findActivityById(userId, tripIdValue, activityIdValue)
  } catch (error) {
    mapDuplicate(error)
  }
}

export async function deleteActivity(userId, tripId, activityId) {
  const deleted = await activityRepository.deleteActivity(
    userId,
    validId(tripId, 'tripId'),
    validId(activityId, 'activityId'),
  )
  if (!deleted) throw new ApiError(404, 'Activity not found.', 'NOT_FOUND')
}
