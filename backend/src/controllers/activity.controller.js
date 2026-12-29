import * as activityService from '../services/activity.service.js'

export async function createActivity(request, response) {
  const activity = await activityService.createActivity(request.user.userId, request.params.tripId, request.body)
  response.status(201).json({ data: { activity } })
}

export async function listActivities(request, response) {
  const activities = await activityService.listActivities(request.user.userId, request.params.tripId)
  response.status(200).json({ data: { activities } })
}

export async function getActivity(request, response) {
  const activity = await activityService.getActivity(request.user.userId, request.params.tripId, request.params.activityId)
  response.status(200).json({ data: { activity } })
}

export async function updateActivity(request, response) {
  const activity = await activityService.updateActivity(
    request.user.userId,
    request.params.tripId,
    request.params.activityId,
    request.body,
  )
  response.status(200).json({ data: { activity } })
}

export async function deleteActivity(request, response) {
  await activityService.deleteActivity(request.user.userId, request.params.tripId, request.params.activityId)
  response.status(204).end()
}
