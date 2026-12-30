import { Router } from 'express'
import { generateItinerary, modifyItinerary } from '../controllers/ai.controller.js'
import { optionalAuthentication, requireAuthentication } from '../middleware/auth.middleware.js'

const aiRouter = Router()

aiRouter.post('/itineraries/generate', optionalAuthentication, generateItinerary)
aiRouter.post('/itineraries/modify', requireAuthentication, modifyItinerary)

export default aiRouter
