import { Router } from 'express'
import { createActivity, deleteActivity, getActivity, listActivities, updateActivity } from '../controllers/activity.controller.js'

const activityRouter = Router({ mergeParams: true })

activityRouter.route('/')
  .get(listActivities)
  .post(createActivity)
activityRouter.route('/:activityId')
  .get(getActivity)
  .patch(updateActivity)
  .delete(deleteActivity)

export default activityRouter
