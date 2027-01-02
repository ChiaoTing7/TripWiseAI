import * as tripService from '../services/trip.service.js'

export async function createTrip(request, response) {
  const trip = await tripService.createTrip(request.user.userId, request.body)
  response.status(201).json({ data: { trip } })
}

export async function listTrips(request, response) {
  const trips = await tripService.listTrips(request.user.userId)
  response.status(200).json({ data: { trips } })
}

export async function getTrip(request, response) {
  const trip = await tripService.getTrip(request.user.userId, request.params.tripId)
  response.status(200).json({ data: { trip } })
}

export async function updateTrip(request, response) {
  const trip = await tripService.updateTrip(request.user.userId, request.params.tripId, request.body)
  response.status(200).json({ data: { trip } })
}

export async function applyItinerary(request, response) {
  const result = await tripService.applyItinerary(request.user.userId, request.params.tripId, request.body)
  response.status(200).json({ data: result })
}

export async function updateTripStatus(request, response) {
  const trip = await tripService.updateTripStatus(
    request.user.userId,
    request.params.tripId,
    request.body?.status,
  )
  response.status(200).json({ data: { trip } })
}

export async function deleteTrip(request, response) {
  await tripService.deleteTrip(request.user.userId, request.params.tripId)
  response.status(204).end()
}
