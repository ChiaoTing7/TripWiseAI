import { Router } from 'express'
import { applyItinerary, createTrip, deleteTrip, getTrip, listTrips, updateTrip, updateTripStatus } from '../controllers/trip.controller.js'
import { requireAuthentication } from '../middleware/auth.middleware.js'
import activityRouter from './activity.routes.js'

const tripRouter = Router()

tripRouter.use(requireAuthentication)
tripRouter.use('/:tripId/activities', activityRouter)
tripRouter.route('/')
  .get(listTrips)
  .post(createTrip)
tripRouter.patch('/:tripId/status', updateTripStatus)
tripRouter.put('/:tripId/itinerary', applyItinerary)
tripRouter.route('/:tripId')
  .get(getTrip)
  .put(updateTrip)
  .delete(deleteTrip)

export default tripRouter
