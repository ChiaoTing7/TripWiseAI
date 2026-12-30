import { Router } from 'express'
import { generateItinerary, modifyItinerary } from '../controllers/ai.controller.js'
import { optionalAuthentication, requireAuthentication } from '../middleware/auth.middleware.js'
import { limitGuestAiGeneration } from '../middleware/guest-ai-generation.middleware.js'

const aiRouter = Router()

aiRouter.post('/itineraries/generate', optionalAuthentication, limitGuestAiGeneration, generateItinerary)
aiRouter.post('/itineraries/modify', requireAuthentication, modifyItinerary)

export default aiRouter
