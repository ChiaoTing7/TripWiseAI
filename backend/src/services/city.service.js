import { env } from '../config/env.js'
import { ApiError } from './api-error.js'
import { fetchGeoapifyJson } from './geoapify.service.js'

function invalid(message) {
  throw new ApiError(400, message, 'INVALID_CITY_SELECTION')
}

function countryCodeValue(value) {
  if (typeof value !== 'string' || !/^[A-Z]{2}$/.test(value)) invalid('Select a valid country.')
  return value
}

function cityKey(value) {
  return String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, "'").trim().toLocaleLowerCase('en')
}

export async function searchCities(countryCode, query) {
  const code = countryCodeValue(countryCode)
  if (typeof query !== 'string' || query.trim().length < 2 || query.trim().length > 100) {
    invalid('City search must contain between 2 and 100 characters.')
  }
  const apiKey = env.geoapifyApiKey?.trim()
  if (!apiKey) throw new ApiError(503, 'City search is unavailable. Configure GEOAPIFY_API_KEY on the backend.', 'CITY_SEARCH_UNAVAILABLE')
  const url = new URL('https://api.geoapify.com/v1/geocode/search')
  url.searchParams.set('text', query.trim())
  url.searchParams.set('type', 'city')
  url.searchParams.set('filter', `countrycode:${code.toLowerCase()}`)
  url.searchParams.set('format', 'json')
  url.searchParams.set('lang', 'en')
  url.searchParams.set('limit', '10')
  url.searchParams.set('apiKey', apiKey)
  const result = await fetchGeoapifyJson(url, 'city search')
  if (!result.ok) throw new ApiError(503, 'City search is temporarily unavailable. Please try again.', 'CITY_SEARCH_UNAVAILABLE')
  const seen = new Set()
  return (result.payload?.results || []).flatMap((item) => {
    const name = item.city || item.name
    if (!name || !item.place_id || String(item.country_code).toUpperCase() !== code || seen.has(item.place_id)) return []
    seen.add(item.place_id)
    return [{ name, region: item.state || item.county || null, country: item.country, countryCode: code, placeId: item.place_id }]
  })
}

export async function validateCitySelection(countryCode, destinations) {
  const code = countryCodeValue(countryCode)
  if (!Array.isArray(destinations) || destinations.length < 1 || destinations.length > 3) invalid('Select between 1 and 3 cities.')
  const seen = new Set()
  for (const city of destinations) {
    if (!city || typeof city.name !== 'string' || !city.name.trim() || city.name.trim().length > 100 || city.countryCode !== code) {
      invalid('Every city must belong to the selected country.')
    }
    const key = cityKey(city.name)
    if (seen.has(key)) invalid('Selected cities must be unique.')
    seen.add(key)
  }
  return Promise.all(destinations.map(async (city) => {
    const matches = await searchCities(code, city.name)
    const match = matches.find((item) => cityKey(item.name) === cityKey(city.name) && (!city.placeId || item.placeId === city.placeId))
    if (!match) invalid('A selected city could not be verified in the selected country. Search for it again.')
    return match
  }))
}
