const GUEST_STORAGE_KEY = 'tripwise.guestTrips.v1'
const LEGACY_STORAGE_KEY = 'tripwise.trips.v1'
const USER_STORAGE_PREFIX = 'tripwise.userTrips.v1:'
const unsavedTripsByOwner = new Map()

function ownerKey(userId = null) {
  return userId ? String(userId) : 'guest'
}

function getUnsavedTrips(userId = null) {
  return unsavedTripsByOwner.get(ownerKey(userId)) || []
}

const budgetPerPerson = {
  MYR: { budget: 180, moderate: 420, luxury: 950 },
  USD: { budget: 45, moderate: 110, luxury: 260 },
  EUR: { budget: 42, moderate: 100, luxury: 240 },
  GBP: { budget: 36, moderate: 86, luxury: 210 },
  JPY: { budget: 6500, moderate: 15500, luxury: 38000 },
  CAD: { budget: 62, moderate: 145, luxury: 350 },
  AUD: { budget: 68, moderate: 160, luxury: 380 },
}

const destinationImages = [
  { match: ['japan', 'kyoto', 'osaka', 'tokyo'], image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=85' },
  { match: ['switzerland', 'swiss', 'lucerne', 'alps'], image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1000&q=85' },
  { match: ['italy', 'amalfi', 'rome', 'florence'], image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=85' },
  { match: ['thailand', 'chiang mai', 'bangkok'], image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1000&q=85' },
  { match: ['iceland'], image: 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?auto=format&fit=crop&w=1000&q=85' },
  { match: ['morocco', 'marrakech'], image: 'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=1000&q=85' },
]

const activityThemes = {
  Nature: { title: 'Take the scenic route', category: 'Nature', minutes: 120, image: 'photo-1476514525535-07fb3b4ae5f1' },
  Food: { title: 'Follow the local flavours', category: 'Food', minutes: 90, image: 'photo-1504674900247-0877df9cc836' },
  Shopping: { title: 'Browse a neighbourhood market', category: 'Shopping', minutes: 100, image: 'photo-1488459716781-31db52582fe9' },
  Culture: { title: 'Spend time with local culture', category: 'Culture', minutes: 110, image: 'photo-1518998053901-5348d3961a04' },
  Adventure: { title: 'Choose an active afternoon', category: 'Adventure', minutes: 150, image: 'photo-1551632811-561732d1e306' },
  History: { title: 'Explore stories from the past', category: 'History', minutes: 105, image: 'photo-1564399579883-451a5d44ec08' },
  Relaxation: { title: 'Leave room to unwind', category: 'Relaxation', minutes: 120, image: 'photo-1540541338287-41700207dee6' },
}

const transportChoices = [
  { mode: 'Walk', duration: '15 min', share: 0.02 },
  { mode: 'Local transit', duration: '20 min', share: 0.035 },
  { mode: 'Taxi or rideshare', duration: '12 min', share: 0.07 },
]

function offsetDate(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

function daysBetween(startDate, endDate) {
  if (!startDate || !endDate) return 1
  const start = new Date(`${startDate}T12:00:00`)
  const end = new Date(`${endDate}T12:00:00`)
  return Math.max(1, Math.round((end - start) / 86400000) + 1)
}

function getImage(destination = '') {
  const lowered = destination.toLowerCase()
  return destinationImages.find((item) => item.match.some((term) => lowered.includes(term)))?.image
    || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=85'
}

function makeId(prefix = 'trip') {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`
}

function makeActivity(destination, interest, dayIndex, activityIndex, travellers, dailyBudget, variation = 0) {
  const theme = activityThemes[interest] || activityThemes.Culture
  const suffixes = ['a relaxed first look', 'a local favourite', 'a scenic pause']
  const destinationLabel = destination.split(',')[0].trim()
  const transport = activityIndex < 2 ? transportChoices[(dayIndex + activityIndex) % transportChoices.length] : null
  const estimatedCost = Math.max(0, Math.round((dailyBudget * [0.2, 0.24, 0.13][activityIndex]) * travellers))
  const title = variation % 2 === 0
    ? `${theme.title} in ${destinationLabel}`
    : `${['Find a new favourite in', 'Make time for', 'Take a slower look at'][activityIndex]} ${destinationLabel}`

  return {
    id: makeId('activity'),
    title,
    description: `A sample ${theme.category.toLowerCase()} idea for ${suffixes[activityIndex]} in ${destinationLabel}. Tailor it to what feels right when you travel.`,
    category: theme.category,
    location: `${destinationLabel} · ${['Old quarter', 'Riverside', 'Garden district'][activityIndex]}`,
    durationMinutes: theme.minutes + (dayIndex % 2) * 15,
    estimatedCost,
    image: `https://images.unsplash.com/${theme.image}?auto=format&fit=crop&w=760&q=80`,
    transportAfter: transport ? { mode: transport.mode, duration: transport.duration, estimatedCost: Math.round(dailyBudget * transport.share * travellers) } : null,
    provenance: 'mock',
  }
}

function makeDays(preferences, totalDays, dailyBudget) {
  const interests = preferences.interests?.length ? preferences.interests : ['Culture', 'Food', 'Nature']
  const destinations = preferences.destinations?.length ? preferences.destinations : ['A destination to discover']
  const start = new Date(`${preferences.startDate}T12:00:00`)

  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const destination = destinations[index % destinations.length]
    const themes = [interests[index % interests.length], interests[(index + 1) % interests.length], interests[(index + 2) % interests.length]]
    const activities = themes.map((interest, activityIndex) => makeActivity(destination, interest, index, activityIndex, preferences.adults + preferences.children, dailyBudget))
    return {
      dayNumber: index + 1,
      date: date.toISOString().slice(0, 10),
      destination,
      title: `${destination.split(',')[0]} · day ${index + 1}`,
      activities,
    }
  })
}

export function createTripFromPreferences(preferences, existingId, userId = null) {
  const existing = existingId ? getTripById(existingId, userId) : null
  const totalDays = daysBetween(preferences.startDate, preferences.endDate)
  const travellers = (preferences.adults || 1) + (preferences.children || 0)
  const dailyBudget = budgetPerPerson[preferences.currency]?.[preferences.budget] || budgetPerPerson.MYR.moderate
  const destinations = preferences.destinations || []
  const name = destinations.length > 1
    ? `${destinations[0].split(',')[0]} & ${destinations[destinations.length - 1].split(',')[0]} journey`
    : `${(destinations[0] || 'Your next').split(',')[0]} escape`
  const now = new Date().toISOString()
  const trip = {
    id: existing?.id || makeId(),
    name: existing?.name || name,
    destinations,
    startDate: preferences.startDate,
    endDate: preferences.endDate,
    adults: preferences.adults || 1,
    children: preferences.children || 0,
    budget: preferences.budget || 'moderate',
    currency: preferences.currency || 'MYR',
    budgetPerPersonDay: dailyBudget,
    estimatedBudget: dailyBudget * travellers * totalDays,
    interests: preferences.interests || [],
    pace: preferences.pace || 'balanced',
    days: makeDays(preferences, totalDays, dailyBudget),
    saved: existing?.saved || false,
    status: existing?.status || 'saved',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    provenance: 'mock',
    ownerId: userId,
  }
  upsertTrip(trip, userId)
  return trip
}

const VALID_TRIP_STATUSES = new Set(['saved', 'confirmed'])

function normalizeTrip(trip) {
  const hasValidStatus = VALID_TRIP_STATUSES.has(trip.status)
  const status = hasValidStatus ? trip.status : 'saved'
  const legacyUnsavedStatus = ['draft', 'planning'].includes(String(trip.status).toLowerCase())
  const saved = trip.saved === undefined ? !legacyUnsavedStatus : trip.saved
  if (status === trip.status && saved === trip.saved) return trip
  return { ...trip, status, saved }
}

function makeSeedTrip({ id, name, destinations, startOffset, duration, budget, currency, interests, pace, status = 'saved' }) {
  const startDate = offsetDate(startOffset)
  const endDate = offsetDate(startOffset + duration - 1)
  return {
    ...createTripData({ destinations, startDate, endDate, adults: 2, children: 0, budget, currency, interests, pace }),
    id,
    name,
    saved: true,
    status,
    createdAt: new Date(Date.now() - (Math.max(1, 18 - Math.abs(startOffset)) * 86400000)).toISOString(),
    updatedAt: new Date(Date.now() - (Math.max(1, 5 - Math.abs(startOffset % 5)) * 86400000)).toISOString(),
    isSample: true,
  }
}

function createTripData(preferences) {
  const totalDays = daysBetween(preferences.startDate, preferences.endDate)
  const travellers = (preferences.adults || 1) + (preferences.children || 0)
  const dailyBudget = budgetPerPerson[preferences.currency]?.[preferences.budget] || budgetPerPerson.MYR.moderate
  return {
    destinations: preferences.destinations,
    startDate: preferences.startDate,
    endDate: preferences.endDate,
    adults: preferences.adults,
    children: preferences.children,
    budget: preferences.budget,
    currency: preferences.currency,
    budgetPerPersonDay: dailyBudget,
    estimatedBudget: dailyBudget * travellers * totalDays,
    interests: preferences.interests,
    pace: preferences.pace,
    days: makeDays(preferences, totalDays, dailyBudget),
    provenance: 'mock',
  }
}

function getSampleTrips() {
  return [
    makeSeedTrip({ id: 'sample-alpine', name: 'Alpine air & lake days', destinations: ['Lucerne, Switzerland', 'Interlaken, Switzerland'], startOffset: 39, duration: 6, budget: 'moderate', currency: 'MYR', interests: ['Nature', 'Relaxation', 'Food'], pace: 'relaxed', status: 'upcoming' }),
    makeSeedTrip({ id: 'sample-italy', name: 'A slow week in Italy', destinations: ['Amalfi Coast, Italy'], startOffset: -74, duration: 8, budget: 'luxury', currency: 'EUR', interests: ['Food', 'Culture', 'History'], pace: 'balanced', status: 'completed' }),
    makeSeedTrip({ id: 'sample-kyoto', name: 'Kyoto, one more time', destinations: ['Kyoto, Japan', 'Osaka, Japan'], startOffset: 96, duration: 7, budget: 'budget', currency: 'JPY', interests: ['Food', 'Shopping', 'Culture'], pace: 'packed', status: 'saved' }),
  ]
}

function getGuestTrips() {
  try {
    const stored = localStorage.getItem(GUEST_STORAGE_KEY)
    if (stored !== null) {
      const trips = JSON.parse(stored)
      const migrated = trips.map(normalizeTrip).filter((trip) => trip.saved)
      if (migrated.length !== trips.length || migrated.some((trip, index) => trip !== trips[index])) localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(migrated))
      return migrated
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy !== null) {
      const previousTrips = JSON.parse(legacy)
      const migrated = previousTrips.map(normalizeTrip).filter((trip) => trip.saved)
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(migrated))
      return migrated
    }
    return []
  } catch {
    return []
  }
}

function getUserStorageKey(userId) {
  return `${USER_STORAGE_PREFIX}${encodeURIComponent(userId)}`
}

export function getTrips(userId = null) {
  if (!userId) return [...getUnsavedTrips(), ...getGuestTrips()]
  try {
    const key = getUserStorageKey(userId)
    const stored = localStorage.getItem(key)
    if (stored !== null) {
      const trips = JSON.parse(stored)
      const migrated = trips.map(normalizeTrip).filter((trip) => trip.saved)
      if (migrated.length !== trips.length || migrated.some((trip, index) => trip !== trips[index])) localStorage.setItem(key, JSON.stringify(migrated))
      return [...getUnsavedTrips(userId), ...migrated]
    }
    const samples = getSampleTrips()
    localStorage.setItem(key, JSON.stringify(samples))
    return [...getUnsavedTrips(userId), ...samples]
  } catch {
    return getUnsavedTrips(userId)
  }
}

export function saveTrips(trips, userId = null) {
  try {
    const savedTrips = trips.filter((trip) => trip.saved)
    const unsavedTrips = trips.filter((trip) => !trip.saved)
    if (unsavedTrips.length) unsavedTripsByOwner.set(ownerKey(userId), unsavedTrips)
    else unsavedTripsByOwner.delete(ownerKey(userId))
    localStorage.setItem(userId ? getUserStorageKey(userId) : GUEST_STORAGE_KEY, JSON.stringify(savedTrips))
    return true
  } catch {
    return false
  }
}

export function upsertTrip(trip, userId = null) {
  const trips = getTrips(userId)
  const index = trips.findIndex((item) => item.id === trip.id)
  const ownedTrip = { ...trip, ownerId: userId || null }
  if (index < 0) trips.unshift(ownedTrip)
  else trips[index] = ownedTrip
  saveTrips(trips, userId)
  return ownedTrip
}

export function storeUnsavedTrip(trip, userId = null) {
  const now = new Date().toISOString()
  return upsertTrip({
    ...trip,
    id: trip.id || makeId(),
    saved: false,
    status: 'saved',
    createdAt: trip.createdAt || now,
    updatedAt: trip.updatedAt || now,
  }, userId)
}

export function getTripById(id, userId = null) {
  return getTrips(userId).find((trip) => trip.id === id) || null
}

export function claimGuestTrip(id, userId) {
  const guestTrip = getTripById(id)
  if (!guestTrip || !userId) return null
  const savedTrip = { ...guestTrip, ownerId: userId, saved: true, status: 'saved', updatedAt: new Date().toISOString() }
  upsertTrip(savedTrip, userId)
  saveTrips(getTrips().filter((trip) => trip.id !== id))
  return savedTrip
}

export function setTripSaved(id, saved, userId = null) {
  const trip = getTripById(id, userId)
  if (!trip) return null
  trip.saved = saved
  trip.status = 'saved'
  trip.updatedAt = new Date().toISOString()
  return upsertTrip(trip, userId)
}

export function setTripStatus(id, status, userId = null) {
  if (!VALID_TRIP_STATUSES.has(status)) return null
  const trip = getTripById(id, userId)
  if (!trip) return null
  return upsertTrip({ ...trip, status, saved: true }, userId)
}

export function updateTrip(id, updates, userId = null) {
  const trip = getTripById(id, userId)
  if (!trip) return null
  const updated = { ...trip, ...updates, updatedAt: new Date().toISOString() }
  return upsertTrip(updated, userId)
}

export function duplicateTrip(id, userId = null) {
  const original = getTripById(id, userId)
  if (!original) return null
  const copy = {
    ...original,
    id: makeId(),
    name: `Copy of ${original.name}`,
    saved: true,
    status: 'saved',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isSample: false,
    days: original.days.map((day) => ({ ...day, activities: day.activities.map((activity) => ({ ...activity, id: makeId('activity') })) })),
  }
  return upsertTrip(copy, userId)
}

export function deleteTrip(id, userId = null) {
  saveTrips(getTrips(userId).filter((trip) => trip.id !== id), userId)
}

export function getDestinationImage(destinations = []) {
  return getImage(destinations[0])
}

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return 'Dates to be decided'
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', options)
}

export function formatMoney(amount, currency = 'MYR') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount || 0)
  } catch {
    return `${currency} ${Math.round(amount || 0)}`
  }
}

export function getTripDuration(trip) {
  return daysBetween(trip.startDate, trip.endDate)
}

export function getDayEstimate(day) {
  return day.activities.reduce((sum, activity) => sum + activity.estimatedCost + (activity.transportAfter?.estimatedCost || 0), 0)
}

export function makeActivityForTrip(trip, dayIndex, ordinal = 0, variation = 0) {
  const interest = trip.interests?.[(ordinal + variation) % (trip.interests.length || 1)] || 'Culture'
  const destination = trip.days[dayIndex]?.destination || trip.destinations[0] || 'Your destination'
  return makeActivity(destination, interest, dayIndex, ordinal % 3, trip.adults + trip.children, trip.budgetPerPersonDay, variation)
}
