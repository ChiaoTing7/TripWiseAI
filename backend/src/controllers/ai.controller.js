import * as aiItineraryService from '../services/ai-itinerary.service.js'
import { searchCities } from '../services/city.service.js'

export async function getCities(request, response) {
  const cities = await searchCities(request.query.countryCode, request.query.query)
  response.status(200).json({ data: { cities } })
}

export async function generateItinerary(request, response) {
  try {
    const itinerary = await aiItineraryService.generateItinerary(request.body)
    response.status(200).json({ data: { itinerary } })
  } catch (error) {
    if (['AI_CONFIGURATION_ERROR', 'GOOGLE_PLACES_CONFIGURATION_ERROR'].includes(error.code)) {
      response.status(error.statusCode).json({ error: { code: error.code, message: error.message } })
      return
    }
    throw error
  }
}

export async function modifyItinerary(request, response) {
  try {
    const itinerary = await aiItineraryService.modifyItinerary(request.body)
    response.status(200).json({ data: { itinerary } })
  } catch (error) {
    if (error.code === 'AI_CONFIGURATION_ERROR') {
      response.status(error.statusCode).json({ error: { code: error.code, message: error.message } })
      return
    }
    throw error
  }
}
