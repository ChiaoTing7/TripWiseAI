import { useEffect, useMemo, useRef, useState } from 'react'
import { LngLatBounds, Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { getSession, signOut } from './authStore.js'
import { GuestAuthModal } from './AuthPages.jsx'
import {
  formatDate,
  formatMoney,
  getDayEstimate,
  getDestinationImage,
  deleteTrip,
  getTripById,
  getTrips,
  updateTrip,
} from './tripStore.js'
import { navigateTo } from './navigation.js'
import './TravelPages.css'
import { createUserTrip, deleteUserTrip, duplicateUserTrip, getUserTrip, listUserTrips, modifyAiItinerary, setUserTripStatus, updateUserTrip } from './tripApi.js'
import { createTripActivity, deleteTripActivity, loadOrCreateTripActivities, saveItineraryActivities, updateTripActivity } from './activityApi.js'
import { getBudgetPerPersonDay } from './budget.js'

setWorkerUrl(mapWorkerUrl)

function Icon({ name, size = 18 }) {
  const attrs = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h.01" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    left: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    right: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    car: <><path d="m5 11 1.5-5h11L19 11M4 11h16l1 7H3l1-7ZM6 18v2m12-2v2" /><circle cx="7" cy="15" r="1" /><circle cx="17" cy="15" r="1" /></>,
    walk: <><circle cx="13" cy="5" r="2" /><path d="m7 21 3-7 2-3 3 2 3 1m-8 0 3 2-1 5m2-8 2-4 2 2" /></>,
    train: <><rect x="5" y="3" width="14" height="16" rx="3" /><path d="M5 11h14M8 19l-2 2m10-2 2 2M9 15h.01M15 15h.01" /></>,
    up: <><path d="m7 14 5-5 5 5" /></>,
    down: <><path d="m7 10 5 5 5-5" /></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15m6-12v15" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  }
  return <svg {...attrs}>{paths[name] || paths.spark}</svg>
}

function Brand() {
  return <a className="workspace-brand" href="/" aria-label="TripWise AI home"><span className="workspace-brand-mark"><Icon name="compass" size={25} /><i /></span><span>tripwise<span>ai</span></span></a>
}

export function WorkspaceHeader({ active = '' }) {
  const session = getSession()
  return <header className="workspace-header"><div className="workspace-header-inner"><Brand />{session ? <><nav className="workspace-nav" aria-label="Workspace navigation"><a className={active === 'dashboard' ? 'active' : ''} href="/dashboard">Dashboard</a><a className={active === 'trips' ? 'active' : ''} href="/trips">My Trips</a></nav><span className="workspace-user-name">{session.name}</span></> : <nav className="workspace-nav workspace-guest-nav" aria-label="Guest navigation"><a href="/signin">Sign In</a></nav>}<a className="workspace-new-trip" href="/planner"><Icon name="plus" size={16} /> New trip</a>{session && <button className="workspace-sign-out" type="button" onClick={async () => { await signOut(); window.location.assign('/') }}>Sign Out</button>}</div></header>
}

function PageIntro({ eyebrow, title, description, action }) {
  return <div className="workspace-page-intro"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function StatusBadge({ status }) {
  const label = status === 'confirmed' ? 'Confirmed' : 'Saved'
  return <span className={`trip-status trip-status--${status}`}><i />{label}</span>
}

function TripImage({ trip, className = '' }) {
  return <img className={className} src={getDestinationImage(trip.destinations)} alt={`${trip.destinations?.[0] || trip.name} travel scenery`} loading="lazy" />
}

function MiniTripCard({ trip, compact = false }) {
  return <a className={`mini-trip-card${compact ? ' mini-trip-card--compact' : ''}`} href={`/itinerary/${trip.id}`}><span className="mini-trip-image"><TripImage trip={trip} /><span className="mini-trip-image-shade" /><span className="mini-trip-arrow"><Icon name="arrow" size={16} /></span></span><span className="mini-trip-content"><span className="mini-trip-destination">{trip.destinations?.join(' · ')}</span><strong>{trip.name}</strong><span className="mini-trip-date"><Icon name="calendar" size={13} />{formatDate(trip.startDate, { month: 'short', day: 'numeric' })} — {formatDate(trip.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className="mini-trip-meta"><StatusBadge status={trip.status} /><span>{formatMoney(trip.estimatedBudget, trip.currency)}</span></span></span></a>
}

function EmptyState({ title, description, actionLabel = 'Plan a trip', actionHref = '/planner', onAction, icon = 'compass' }) {
  const action = onAction
    ? <button className="workspace-button" type="button" onClick={onAction}>{actionLabel}<Icon name="plus" size={16} /></button>
    : <a className="workspace-button" href={actionHref}>{actionLabel}<Icon name="arrow" size={16} /></a>
  return <div className="workspace-empty"><span className="workspace-empty-icon"><Icon name={icon} size={25} /></span><h2>{title}</h2><p>{description}</p>{action}</div>
}

export function DashboardPage() {
  const session = getSession()
  const [trips, setTrips] = useState(() => getTrips(session?.userId))
  useEffect(() => { listUserTrips(session.userId).then(setTrips).catch(() => {}) }, [session.userId])
  const savedTrips = trips.filter((trip) => trip.saved)
  const statusCounts = {
    saved: savedTrips.filter((trip) => trip.status === 'saved').length,
    confirmed: savedTrips.filter((trip) => trip.status === 'confirmed').length,
    total: savedTrips.length,
  }
  const upcoming = savedTrips.filter((trip) => trip.status === 'confirmed').sort((a, b) => a.startDate.localeCompare(b.startDate))
  const recent = [...savedTrips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  return <><WorkspaceHeader active="dashboard" /><main className="workspace-main dashboard-main"><section className="dashboard-welcome"><div><p className="eyebrow">A LITTLE SPACE FOR YOUR NEXT SOMEWHERE</p><h1>Good to see you,<br /><em>{session?.name?.split(' ')[0] || 'traveller'}.</em></h1><p>Your next adventure is taking shape. Ready when you are.</p><a className="workspace-button" href="/planner"><Icon name="plus" size={16} /> Create a new trip</a></div><div className="dashboard-welcome-art"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85" alt="A quiet alpine lake and mountain cabin at sunrise" /><span className="welcome-art-caption"><Icon name="pin" size={14} /> A GOOD PLACE TO BEGIN</span><span className="welcome-art-note">The world is<br /><em>still wonderfully wide.</em></span></div></section>
    <section className="travel-stats" aria-label="Trips by status"><a className="travel-stat-link" href="/trips?status=saved"><span className="stat-icon"><Icon name="compass" size={18} /></span><div><strong>{statusCounts.saved}</strong><span>Saved</span></div></a><a className="travel-stat-link" href="/trips?status=confirmed"><span className="stat-icon stat-icon--orange"><Icon name="calendar" size={18} /></span><div><strong>{statusCounts.confirmed}</strong><span>Confirmed</span></div></a><a className="travel-stat-link" href="/trips?status=all"><span className="stat-icon stat-icon--blue"><Icon name="check" size={18} /></span><div><strong>{statusCounts.total}</strong><span>Total trips</span></div></a><a className="stat-see-all" href="/trips?status=all">See all trips <Icon name="arrow" size={16} /></a></section>
    <section className="dashboard-section"><div className="workspace-section-heading"><div><p className="eyebrow">WHAT’S ON THE HORIZON</p><h2>Coming up <em>next.</em></h2></div><a href="/trips?status=confirmed">All confirmed <Icon name="arrow" size={15} /></a></div>{upcoming.length ? <div className="dashboard-trip-grid">{upcoming.slice(0, 2).map((trip) => <MiniTripCard trip={trip} key={trip.id} />)}<a className="dashboard-inspire-card" href="/planner"><span>✳</span><strong>Something new<br />is calling.</strong><small>Make another plan</small><Icon name="arrow" size={18} /></a></div> : <EmptyState title="Your next trip is waiting" description="Start with a place you’ve been dreaming about, and build a plan around it." />}</section>
    <section className="dashboard-section recent-section"><div className="workspace-section-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Recently <em>on your mind.</em></h2></div><a href="/trips">View all trips <Icon name="arrow" size={15} /></a></div>{recent.length ? <div className="recent-trip-list">{recent.map((trip) => <MiniTripCard compact trip={trip} key={trip.id} />)}</div> : <EmptyState title="No trips just yet" description="Your saved plans will show up here when you start planning." />}</section>
    <section className="dashboard-save-note"><span><Icon name="spark" size={17} /></span><p><strong>Your plans stay yours.</strong> Trips are saved in this browser only. Mock suggestions and costs aren’t verified live.</p><a href="/trips">Manage My Trips <Icon name="arrow" size={15} /></a></section>
  </main></>
}

function TripCard({ trip, onDelete, onDuplicate, onStatus }) {
  const statusAction = trip.status === 'saved' ? { label: 'Confirm Trip', next: 'confirmed' } : trip.status === 'confirmed' ? { label: 'Return to Saved', next: 'saved' } : null
  return <article className="managed-trip-card"><a className="managed-trip-image" href={`/itinerary/${trip.id}`}><TripImage trip={trip} /><span className="managed-trip-image-shade" /><StatusBadge status={trip.status} /><span className="managed-trip-open"><Icon name="arrow" size={17} /></span></a><div className="managed-trip-body"><span className="managed-trip-destinations"><Icon name="pin" size={13} />{trip.destinations?.join(' · ')}</span><h2><a href={`/itinerary/${trip.id}`}>{trip.name}</a></h2><div className="managed-trip-facts"><span><Icon name="calendar" size={14} />{formatDate(trip.startDate)} — {formatDate(trip.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span><Icon name="wallet" size={14} />{formatMoney(trip.estimatedBudget, trip.currency)}</span></div><div className="managed-trip-actions"><a href={`/itinerary/${trip.id}`}>View Itinerary <Icon name="arrow" size={14} /></a><div className="managed-trip-secondary-actions"><a href={`/planner?edit=${trip.id}`} aria-label={`Edit ${trip.name}`} title="Edit trip"><Icon name="edit" size={15} /></a>{statusAction && <button type="button" className="trip-status-action" onClick={() => onStatus(trip, statusAction.next)}>{statusAction.label}</button>}<button type="button" onClick={() => onDuplicate(trip)} aria-label={`Duplicate ${trip.name}`} title="Duplicate trip"><Icon name="copy" size={15} /></button><button type="button" className="delete-trip-action" onClick={() => onDelete(trip)} aria-label={`Delete ${trip.name}`} title="Delete trip"><Icon name="trash" size={15} /></button></div></div></div></article>
}

function StatusConfirmDialog({ trip, nextStatus, onCancel, onConfirm }) {
  const isConfirming = nextStatus === 'confirmed'
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}><section className="confirm-dialog status-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="status-confirm-title"><button className="dialog-close" type="button" onClick={onCancel} aria-label="Close status confirmation"><Icon name="close" size={18} /></button><span className="dialog-icon"><Icon name={isConfirming ? 'check' : 'compass'} size={20} /></span><p className="eyebrow">TRIP STATUS</p><h2 id="status-confirm-title">{isConfirming ? 'Confirm this trip?' : 'Return this trip to Saved?'}</h2><p><strong>{trip.name}</strong> will be marked {isConfirming ? 'Confirmed' : 'Saved'}. You can still view and edit it afterward.</p><div className="dialog-actions"><button type="button" onClick={onCancel}>Not yet</button><button type="button" onClick={onConfirm}>{isConfirming ? 'Confirm Trip' : 'Return to Saved'}</button></div></section></div>
}

function ConfirmDialog({ trip, onCancel, onConfirm }) {
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description"><span className="dialog-icon"><Icon name="trash" size={20} /></span><button className="dialog-close" type="button" onClick={onCancel} aria-label="Close delete confirmation"><Icon name="close" size={18} /></button><p className="eyebrow">A QUICK CHECK</p><h2 id="delete-title">Delete this trip?</h2><p id="delete-description"><strong>{trip.name}</strong> will be removed from trips saved in this browser. You can’t undo this.</p><div className="dialog-actions"><button type="button" onClick={onCancel}>Keep trip</button><button type="button" onClick={onConfirm}>Delete trip</button></div></section></div>
}

export function MyTripsPage() {
  const queryStatus = new URLSearchParams(window.location.search).get('status') || 'all'
  const session = getSession()
  const [trips, setTrips] = useState(() => getTrips(session?.userId))
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(queryStatus === 'upcoming' ? 'confirmed' : queryStatus)
  const [sortBy, setSortBy] = useState('recent')
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [statusCandidate, setStatusCandidate] = useState(null)
  const [notice, setNotice] = useState('')
  useEffect(() => { listUserTrips(session.userId).then(setTrips).catch((error) => setNotice(error.message)) }, [session.userId])
  const filteredTrips = useMemo(() => {
    const normalized = search.trim().toLowerCase()
    const list = trips.filter((trip) => {
      const matchesSearch = !normalized || `${trip.name} ${trip.destinations.join(' ')}`.toLowerCase().includes(normalized)
      const matchesStatus = status === 'all' || trip.status === status
      return matchesSearch && matchesStatus
    })
    return list.sort((a, b) => sortBy === 'date' ? a.startDate.localeCompare(b.startDate) : b.updatedAt.localeCompare(a.updatedAt))
  }, [trips, search, status, sortBy])
  const remove = async () => { try { await deleteUserTrip(session.userId, deleteCandidate.id); setTrips(getTrips(session.userId)); setNotice('Trip deleted.') } catch (error) { setNotice(error.message) } finally { setDeleteCandidate(null) } }
  const duplicate = async (trip) => { try { const copy = await duplicateUserTrip(session.userId, trip); setTrips(getTrips(session.userId)); setNotice(`${copy.name} added to your trips.`) } catch (error) { setNotice(error.message) } }
  const changeStatus = async () => { try { const updated = await setUserTripStatus(session.userId, statusCandidate.trip.id, statusCandidate.nextStatus); setTrips(getTrips(session.userId)); setNotice(`${updated.name} is now ${updated.status}.`) } catch (error) { setNotice(error.message) } finally { setStatusCandidate(null) } }

  return <><WorkspaceHeader active="trips" /><main className="workspace-main trips-main"><PageIntro eyebrow="EVERY IDEA, ALL IN ONE PLACE" title={<>My <em>Trips.</em></>} description="Keep your plans close, make a copy to try a new route, or jump back into the details." action={<a className="workspace-button" href="/planner"><Icon name="plus" size={16} /> New trip</a>} /><section className="trip-management-toolbar" aria-label="Find and filter trips"><label className="trip-search"><Icon name="search" size={18} /><span className="sr-only">Search trips</span><input type="search" placeholder="Search destinations or trip names" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="trip-filter"><Icon name="filter" size={16} /><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Trips</option><option value="saved">Saved</option><option value="confirmed">Confirmed</option></select><Icon name="chevron" size={15} /></label><label className="trip-sort"><span>Sort</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="recent">Recently updated</option><option value="date">Travel date</option></select><Icon name="chevron" size={15} /></label></section>{notice && <p className="trip-action-notice" role="status"><Icon name="check" size={15} />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={14} /></button></p>}<div className="trips-count"><span>{filteredTrips.length} {filteredTrips.length === 1 ? 'trip' : 'trips'}</span><span>{status === 'all' ? 'Across every stage of your journey' : `${status[0].toUpperCase()}${status.slice(1)} trips`}</span></div>{filteredTrips.length ? <div className="managed-trip-grid">{filteredTrips.map((trip) => <TripCard key={trip.id} trip={trip} onDelete={setDeleteCandidate} onDuplicate={duplicate} onStatus={(selectedTrip, nextStatus) => setStatusCandidate({ trip: selectedTrip, nextStatus })} />)}</div> : <EmptyState title={search || status !== 'all' ? 'No trips match that search' : 'Your trip list starts here'} description={search || status !== 'all' ? 'Try another destination, name, or status filter.' : 'Save a trip plan to keep it handy here.'} actionLabel={search || status !== 'all' ? 'Clear filters' : 'Plan your first trip'} actionHref={search || status !== 'all' ? '/trips' : '/planner'} />}</main>{deleteCandidate && <ConfirmDialog trip={deleteCandidate} onCancel={() => setDeleteCandidate(null)} onConfirm={remove} />}{statusCandidate && <StatusConfirmDialog trip={statusCandidate.trip} nextStatus={statusCandidate.nextStatus} onCancel={() => setStatusCandidate(null)} onConfirm={changeStatus} />}</>
}

function AiProviderStatus({ provider }) {
  if (!provider) return null
  const label = provider.provider === 'mock'
    ? 'This itinerary was generated using Mock AI.'
    : `Generated using Google Gemini ${provider.model || 'configured model'}.`
  return <div className={`ai-provider-status${provider.provider === 'mock' ? ' ai-provider-status--mock' : ''}`} role="status"><strong>{label}</strong>{provider.provider === 'mock' && provider.fallbackReason && <span>Reason: {provider.fallbackReason}</span>}</div>
}

function MapLibreDayMap({ day, mapProvider }) {
  const containerRef = useRef(null)
  const [mapError, setMapError] = useState('')
  const places = useMemo(() => {
    const seen = new Set()
    return day.activities.flatMap((activity) => {
      const place = activity.place
      if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude) || seen.has(place.placeId)) return []
      seen.add(place.placeId)
      return [{ ...place, title: activity.title }]
    })
  }, [day.activities])
  useEffect(() => {
    if (!containerRef.current || !places.length) return undefined
    setMapError('')
    const map = new MapLibreMap({ container: containerRef.current, style: 'https://tiles.openfreemap.org/styles/bright', center: [places[0].longitude, places[0].latitude], zoom: 12, attributionControl: true })
    map.once('load', () => {
      const features = places.map((place, index) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [place.longitude, place.latitude] }, properties: { title: `${index + 1}. ${place.title}` } }))
      map.addSource('day-stops', { type: 'geojson', data: { type: 'FeatureCollection', features } })
      map.addLayer({ id: 'day-stop-circles', type: 'circle', source: 'day-stops', paint: { 'circle-radius': 8, 'circle-color': '#d47a57', 'circle-stroke-width': 2, 'circle-stroke-color': '#fffdf7' } })
      map.addLayer({ id: 'day-stop-labels', type: 'symbol', source: 'day-stops', layout: { 'text-field': ['get', 'title'], 'text-offset': [0, 1.4], 'text-size': 11, 'text-anchor': 'top' }, paint: { 'text-color': '#21483f', 'text-halo-color': '#fffdf7', 'text-halo-width': 1.5 } })
      if (places.length > 1) {
        map.addSource('day-order', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: places.map((place) => [place.longitude, place.latitude]) }, properties: {} } })
        map.addLayer({ id: 'day-order-line', type: 'line', source: 'day-order', paint: { 'line-color': '#62846d', 'line-width': 2, 'line-dasharray': [2, 2] } })
      }
      const bounds = new LngLatBounds()
      places.forEach((place) => bounds.extend([place.longitude, place.latitude]))
      if (places.length > 1) map.fitBounds(bounds, { padding: 48, maxZoom: 14 })
    })
    map.on('error', (event) => { if (event.error) setMapError('The map tiles could not be loaded right now.') })
    return () => map.remove()
  }, [places])
  return <section className="route-map-card"><div className="route-map-heading"><div><span className="eyebrow">THIS DAY’S VERIFIED STOPS</span><h2>Places in the <em>mix.</em></h2></div><span className="map-placeholder-tag"><Icon name="map" size={14} /> MapLibre</span></div>{places.length ? <div ref={containerRef} className="maplibre-day-canvas" aria-label={`Map of ${places.length} verified places for day ${day.dayNumber}`} /> : <div className="maplibre-empty"><Icon name="pin" size={20} /><span>No verified Geoapify places are available for this day.</span></div>}{mapError && <p className="map-provider-status" role="status">{mapError}</p>}<p className="map-disclaimer">Dashed connectors show visit order only, not road routes.</p><div className="map-provider-status"><strong>{mapProvider?.provider === 'geoapify_places' && mapProvider.available !== false ? 'Locations were verified with Geoapify.' : mapProvider?.reason || 'Verified place data is unavailable.'}</strong><span>Map tiles use OpenFreeMap. Timeline travel durations are AI estimates because no routing service is configured.</span></div></section>
}

function activityTimeRange(activity) {
  if (!activity.startTime) return 'Time flexible'
  const [hours, minutes] = activity.startTime.split(':').map(Number)
  const start = hours * 60 + minutes
  const end = start + (Number(activity.durationMinutes) || 0)
  const format = (value) => `${String(Math.floor((value % 1440) / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
  return `${format(start)}–${format(end)}`
}

function activityStartMinutes(activity) {
  const [hours, minutes] = String(activity.startTime || '23:59').split(':').map(Number)
  return hours * 60 + minutes
}

function transportDurationMinutes(transport) {
  return Number(transport?.durationMinutes) || Number.parseInt(String(transport?.duration || ''), 10) || 0
}

function formatClock(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function timeValue(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''))) return null
  return activityStartMinutes({ startTime: value })
}

function TimelineActivityCard({ activity, index, count, currency, onMove, onEdit, onDelete, onSelectRestaurant, onSkipMeal }) {
  const isMeal = Boolean(activity.mealSlot)
  return <>
    <article className={`itinerary-activity-card${isMeal ? ' itinerary-activity-card--meal' : ''}`}>
      <div className="activity-details"><div className="activity-title-row"><div><span className="activity-time-label">{activityTimeRange(activity)}</span><h3>{activity.title}</h3>{(activity.place || activity.placeVerification) && <span className={`place-verification-badge${activity.place || activity.placeVerification === 'verified' ? ' place-verification-badge--verified' : ' place-verification-badge--unverified'}`}>{activity.place || activity.placeVerification === 'verified' ? 'Verified' : 'Unverified'}</span>}</div><div className="activity-edit-actions">{!isMeal && <><button type="button" disabled={index === 0} onClick={() => onMove(index, -1)} aria-label={`Move ${activity.title} earlier`} title="Move earlier"><Icon name="up" size={15} /></button><button type="button" disabled={index === count - 1} onClick={() => onMove(index, 1)} aria-label={`Move ${activity.title} later`} title="Move later"><Icon name="down" size={15} /></button></>}<button type="button" onClick={() => onEdit(activity, index)} aria-label={`Edit ${activity.title}`} title="Edit"><Icon name="edit" size={15} /></button><button type="button" onClick={() => onDelete(activity, index)} aria-label={`Delete ${activity.title}`} title="Delete"><Icon name="trash" size={15} /></button></div></div>
        <p>{activity.description}</p>{activity.location && <span className="activity-location"><Icon name="pin" size={13} />{activity.location}</span>}<div className="activity-facts"><span><Icon name="clock" size={14} />{activity.durationMinutes} min</span><span><Icon name="wallet" size={14} />~{formatMoney(activity.estimatedCost, currency)} estimate</span></div>
        {isMeal && activity.mealOptions?.length > 0 && !activity.mealSkipped && <div className="meal-recommendations"><div className="meal-recommendations-heading"><strong>Nearby restaurant ideas</strong><span>Choose one or skip this slot</span></div>{activity.mealOptions.map((option) => <article className="meal-option-card" key={option.placeId}><div className="meal-option-copy"><strong>{option.name} <span className="place-verification-badge place-verification-badge--verified">Verified</span></strong><span>{option.address}</span><small>{option.distanceKm === null ? 'Nearby · distance unavailable' : `About ${option.distanceKm} km straight-line`} · ~{formatMoney(option.estimatedCost, currency)}</small></div><button type="button" onClick={() => onSelectRestaurant(activity, option)}>{activity.selectedRestaurantId === option.placeId ? 'Selected' : 'Select'}</button></article>)}</div>}
        {isMeal && <button className="meal-skip-button" type="button" onClick={() => onSkipMeal(activity)}>{activity.mealSkipped ? 'Restore restaurant ideas' : 'Skip this meal slot'}</button>}
      </div>
    </article>
    {activity.transportAfter && <article className="timeline-travel-segment"><span className="timeline-event-time">{formatClock(activityStartMinutes(activity) + (Number(activity.durationMinutes) || 0))}–{formatClock(activityStartMinutes(activity) + (Number(activity.durationMinutes) || 0) + transportDurationMinutes(activity.transportAfter))}</span><Icon name={activity.transportAfter.mode === 'Walk' ? 'walk' : activity.transportAfter.mode === 'Local transit' ? 'train' : 'car'} size={14} /><span>Travel after {activity.title}: {activity.transportAfter.mode} · {activity.transportAfter.duration} · ~{formatMoney(activity.transportAfter.estimatedCost, currency)}</span><small>Estimated · not live route data</small></article>}
  </>
}

function ActivityDialog({ activity, day, existingActivities, onClose, onSave, currency }) {
  const initialStart = activity?.startTime || '10:00'
  const initialEnd = formatClock(timeValue(initialStart) + (Number(activity?.durationMinutes) || 90))
  const [draft, setDraft] = useState(() => activity ? { ...activity, startTime: initialStart, endTime: initialEnd } : { title: '', description: '', location: '', category: 'Explore', startTime: '10:00', endTime: '11:30', estimatedCost: '' })
  const [formError, setFormError] = useState('')
  const [conflictWarning, setConflictWarning] = useState(null)
  const update = (key, value) => {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setFormError('')
    if (key === 'startTime' || key === 'endTime') {
      setConflictWarning(null)
    }
  }
  const submit = async (event, addAnyway = false) => {
    event?.preventDefault()
    if (!String(draft.title || '').trim()) {
      setFormError('Enter an activity name before saving.')
      return
    }
    const start = timeValue(draft.startTime)
    const end = timeValue(draft.endTime)
    if (start === null || end === null || end <= start) {
      setFormError('Enter a valid start and end time. The end time must be later than the start time.')
      return
    }
    if (draft.estimatedCost !== '' && (!Number.isFinite(Number(draft.estimatedCost)) || Number(draft.estimatedCost) < 0)) {
      setFormError('Estimated cost must be zero or greater.')
      return
    }
    const candidateEnd = end + transportDurationMinutes(activity?.transportAfter)
    const conflicts = existingActivities.filter((existing) => {
      if (String(existing.id) === String(activity?.id)) return false
      const existingStart = timeValue(existing.startTime)
      if (existingStart === null) return false
      const existingEnd = existingStart + (Number(existing.durationMinutes) || 0) + transportDurationMinutes(existing.transportAfter)
      return start < existingEnd && candidateEnd > existingStart
    })
    const conflictAcknowledgement = conflicts.length ? JSON.stringify({ start, end, conflicts: conflicts.map((conflict) => ({ id: String(conflict.id), start: conflict.startTime, end: activityTimeRange(conflict) })).sort((left, right) => left.id.localeCompare(right.id)) }) : null
    if (conflicts.length && activity?.conflictAcknowledgement !== conflictAcknowledgement && !addAnyway) {
      setConflictWarning({ acknowledgement: conflictAcknowledgement, activities: conflicts })
      return
    }
    setConflictWarning(null)
    const location = String(draft.location || '').trim()
    const placeDetailsChanged = Boolean(activity?.place && (draft.title.trim() !== activity.title || location !== activity.location))
    const nextActivity = {
      ...draft,
      title: draft.title.trim(),
      location,
      description: String(draft.description || '').trim(),
      startTime: draft.startTime,
      durationMinutes: end - start,
      estimatedCost: draft.estimatedCost === '' ? 0 : Number(draft.estimatedCost),
      place: placeDetailsChanged || !activity ? null : activity?.place || null,
      placeId: placeDetailsChanged || !activity ? null : activity?.placeId || null,
      placeVerification: placeDetailsChanged || !activity ? (location ? 'unverified' : null) : activity?.placeVerification || null,
      placeSearchQuery: '',
      conflictAcknowledgement: conflicts.length ? conflictAcknowledgement : null,
    }
    await onSave(nextActivity)
  }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="activity-dialog" onSubmit={submit}><button className="dialog-close" type="button" onClick={onClose} aria-label="Close activity editor"><Icon name="close" size={18} /></button><p className="eyebrow">MAKE THIS MOMENT YOURS</p><h2>{activity ? 'Edit activity' : 'Add an activity'}</h2><label>Activity name<input required value={draft.title} onChange={(event) => update('title', event.target.value)} /></label><div className="activity-dialog-fields"><label>Day / date<input readOnly value={`Day ${day.dayNumber} · ${formatDate(day.date,{weekday:'short',month:'short',day:'numeric'})}`} /></label><label>Start time<input required type="time" value={draft.startTime} disabled={Boolean(activity?.mealSlot)} onChange={(event) => update('startTime', event.target.value)} /></label><label>End time<input required type="time" value={draft.endTime} disabled={Boolean(activity?.mealSlot)} onChange={(event) => update('endTime', event.target.value)} /></label></div><label>Location (optional)<input value={draft.location || ''} onChange={(event) => update('location', event.target.value)} /></label><label>Description (optional)<textarea rows="3" value={draft.description || ''} onChange={(event) => update('description', event.target.value)} /></label><label>Estimated cost ({currency}, optional)<input type="number" min="0" step="0.01" value={draft.estimatedCost ?? ''} onChange={(event) => update('estimatedCost', event.target.value)} /></label>{formError && <p className="activity-form-error" role="alert">{formError}</p>}{conflictWarning && <section className="activity-conflict-warning" role="alert"><strong>This time overlaps existing itinerary items:</strong><ul>{conflictWarning.activities.map((conflict) => <li key={conflict.id || `${conflict.title}-${conflict.startTime}`}>{conflict.title} · {activityTimeRange(conflict)}</li>)}</ul><p>Nothing else will be moved or changed.</p><button type="button" onClick={() => submit(null, true)}>Add Anyway</button></section>}<div className="dialog-actions"><button type="button" onClick={onClose}>Cancel</button>{!conflictWarning && <button type="submit">Save activity</button>}</div></form></div>
}

function ItineraryEmpty({ missingId }) {
  return <><WorkspaceHeader /><main className="workspace-main"><EmptyState title={missingId ? 'We couldn’t find that trip' : 'Your itinerary is waiting'} description={missingId ? 'It may have been removed from this browser. You can start a fresh plan any time.' : 'Generate a mock trip plan to see your days take shape.'} actionLabel="Plan a trip" /></main></>
}

function makeTripDayShells(trip) {
  if (trip.days?.length) return trip.days
  const start = new Date(`${trip.startDate}T12:00:00`)
  const end = new Date(`${trip.endDate}T12:00:00`)
  const totalDays = Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
    ? 1
    : Math.max(1, Math.round((end - start) / 86400000) + 1)
  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(start)
    date.setDate(date.getDate() + index)
    const destination = trip.destinations[index % (trip.destinations.length || 1)] || 'Your destination'
    return { dayNumber: index + 1, date: date.toISOString().slice(0, 10), destination, title: `${destination.split(',')[0]} · day ${index + 1}`, activities: [] }
  })
}

export function ItineraryResultsPage({ tripId }) {
  const [session, setSession] = useState(() => getSession())
  const userId = session?.userId
  const [trip, setTrip] = useState(() => getTripById(tripId, session?.userId))
  const tripRef = useRef(trip)
  const [previewTrip, setPreviewTrip] = useState(null)
  const [aiInstructions, setAiInstructions] = useState('')
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [aiModifyFailed, setAiModifyFailed] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [activitiesReadyTripId, setActivitiesReadyTripId] = useState(() => (!userId || !getTripById(tripId, userId)?.saved ? String(tripId) : null))
  const activitiesReady = !trip?.saved || activitiesReadyTripId === String(tripId)
  const [activeDay, setActiveDay] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [deleteActivityId, setDeleteActivityId] = useState(null)
  const [notice, setNotice] = useState('')
  const [authIntent, setAuthIntent] = useState(null)
  const [saveActivitiesPending, setSaveActivitiesPending] = useState(false)
  const [isSavingTrip, setIsSavingTrip] = useState(false)
  const [statusCandidate, setStatusCandidate] = useState(null)
  const [restaurantCandidate, setRestaurantCandidate] = useState(null)
  useEffect(() => { tripRef.current = trip }, [trip])
  useEffect(() => {
    const currentTrip = tripRef.current
    const currentUnsavedTrip = currentTrip && String(currentTrip.id) === String(tripId) && !currentTrip.saved
    if (userId && !currentUnsavedTrip) {
      getUserTrip(userId, tripId).then(async (remoteTrip) => {
        const dayShells = makeTripDayShells(remoteTrip)
        const loadedActivities = await loadOrCreateTripActivities(remoteTrip.id, dayShells)
        const days = dayShells.map((item) => ({
          ...item,
          activities: loadedActivities.filter((entry) => entry.dayNumber === item.dayNumber).map((entry) => entry.activity),
        }))
        const merged = { ...remoteTrip, days }
        updateTrip(remoteTrip.id, { days }, userId)
        setTrip(merged)
      }).catch((error) => setNotice(error.message)).finally(() => setActivitiesReadyTripId(String(tripId)))
    }
  }, [userId, tripId])
  if (!trip) return <ItineraryEmpty missingId={tripId} />
  if (!trip.days?.length) return <ItineraryEmpty missingId={false} />
  const displayTrip = previewTrip || trip
  const day = displayTrip.days[Math.min(activeDay, displayTrip.days.length - 1)]
  const chronologicalActivities = [...day.activities].sort((left, right) => activityStartMinutes(left) - activityStartMinutes(right))
  const travellers = displayTrip.adults + displayTrip.children
  const totalBudget = displayTrip.budgetTargetTotal || getBudgetPerPersonDay(displayTrip.currency, displayTrip.budget) * travellers * displayTrip.days.length
  const estimatedTripCost = displayTrip.days.reduce((sum, item) => sum + getDayEstimate(item), 0)
  const remainingBudget = totalBudget - estimatedTripCost
  const restaurantBudgetChange = restaurantCandidate ? restaurantCandidate.option.estimatedCost - (restaurantCandidate.activity.estimatedCost || 0) : 0
  const saveTrip = async (activeSession = session) => {
    if (trip.saved && !saveActivitiesPending) return
    if (!activeSession) {
      setAuthIntent('save')
      return
    }
    setIsSavingTrip(true)
    setNotice('')
    let tripRecordCreated = false
    try {
      let saved = trip
      if (!trip.saved) {
        saved = await createUserTrip(activeSession.userId, { ...trip, status: 'saved', saved: true })
        tripRecordCreated = true
        saved.days = trip.days
        setTrip(saved)
        setSaveActivitiesPending(true)
      }
      const days = await saveItineraryActivities(saved.id, trip.days || [])
      const completeTrip = { ...saved, days, saved: true, status: 'saved' }
      updateTrip(saved.id, completeTrip, activeSession.userId)
      deleteTrip(trip.id, activeSession.userId)
      deleteTrip(trip.id)
      setTrip(completeTrip)
      setSaveActivitiesPending(false)
      navigateTo('/trips')
    } catch (error) {
      if (trip.saved || saveActivitiesPending || tripRecordCreated) setNotice(`The trip exists, but some activities could not be saved. Try again to finish saving: ${error.message}`)
      else setNotice(`The trip could not be saved: ${error.message}`)
    } finally { setIsSavingTrip(false) }
  }
  const changeStatus = async () => {
    try { const updated = await setUserTripStatus(session.userId, trip.id, statusCandidate); setTrip(updated); setNotice(`Trip status changed to ${updated.status}.`) }
    catch (error) { setNotice(error.message) }
    finally { setStatusCandidate(null) }
  }
  const previewChanges = async (event, activeSession = session, requestedInstructions = aiInstructions) => {
    event?.preventDefault()
    if (!activeSession) { setAuthIntent('modify'); return }
    if (trip.saved && !activitiesReady) { setNotice('Your saved activities are still loading. Please try again in a moment.'); return }
    if (!requestedInstructions.trim()) { setNotice('Describe what you would like to change first.'); return }
    setIsPreviewing(true)
    setNotice('')
    try {
      const proposed = await modifyAiItinerary(trip, requestedInstructions.trim())
      setPreviewTrip({
        ...trip,
        ...proposed,
        id: trip.id,
        saved: trip.saved,
        status: trip.status,
        ownerId: trip.ownerId,
        createdAt: trip.createdAt,
      })
      setActiveDay(0)
      setAiModifyFailed(false)
      setNotice('AI preview ready. Your original itinerary is unchanged until you apply it.')
    } catch (error) { setAiModifyFailed(true); setNotice(error.message || 'The itinerary could not be modified. Please try again.') }
    finally { setIsPreviewing(false) }
  }
  const discardPreview = () => {
    setPreviewTrip(null)
    setActiveDay(0)
    setNotice('AI preview discarded. Your original itinerary is unchanged.')
  }
  const startManualEdit = (activity = null, index = null) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const sourceActivity = activity
      ? sourceDay.activities.find((item) => String(item.id) === String(activity.id)) || sourceDay.activities[index]
      : null
    setPreviewTrip(null)
    setDialog({ mode: sourceActivity ? 'edit' : 'add', ...(sourceActivity ? { activity: sourceActivity } : {}) })
  }
  const startManualDelete = (activity, index) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const sourceActivity = sourceDay.activities.find((item) => String(item.id) === String(activity.id)) || sourceDay.activities[index]
    if (!sourceActivity) return
    setPreviewTrip(null)
    setDeleteActivityId(sourceActivity.id)
  }
  const applyPreview = async () => {
    if (!previewTrip) return
    setIsApplying(true)
    setNotice('')
    try {
      if (!trip.saved) {
        const updated = updateTrip(trip.id, { ...previewTrip, saved: false, status: trip.status }, trip.ownerId || null)
        setTrip(updated || { ...previewTrip, saved: false, status: trip.status })
        setPreviewTrip(null)
        setNotice('AI changes applied to this unsaved trip in memory.')
        return
      }
      const oldActivities = trip.days.flatMap((item) => item.activities)
      const nextActivities = previewTrip.days.flatMap((item) => item.activities)
      const oldApiIds = new Set(oldActivities.map((activity) => String(activity.id)).filter((id) => /^\d+$/.test(id)))
      const nextIds = new Set(nextActivities.map((activity) => String(activity.id)))
      for (const oldId of oldApiIds) {
        if (!nextIds.has(oldId)) await deleteTripActivity(trip.id, oldId)
      }
      const savedTrip = await updateUserTrip(userId, { ...trip, ...previewTrip, status: trip.status, saved: true })
      const days = []
      for (const proposedDay of previewTrip.days) {
        const activities = []
        const prepared = []
        for (const [index, activity] of proposedDay.activities.entries()) {
          const payload = { ...activity, sortOrder: 100000 + index }
          const stored = oldApiIds.has(String(activity.id))
            ? await updateTripActivity(trip.id, payload, proposedDay)
            : await createTripActivity(trip.id, payload, proposedDay)
          prepared.push({ stored, activity, index })
        }
        for (const { stored, activity, index } of prepared) {
          const finalActivity = await updateTripActivity(trip.id, { ...stored, sortOrder: index + 1 }, proposedDay)
          activities.push({ ...finalActivity, ...(activity.place ? { place: activity.place } : {}) })
        }
        days.push({ ...proposedDay, activities })
      }
      const merged = { ...savedTrip, ...previewTrip, id: savedTrip.id, status: trip.status, saved: true, days }
      updateTrip(savedTrip.id, merged, userId)
      setTrip(merged)
      setPreviewTrip(null)
      setNotice('AI changes applied to your saved trip.')
    } catch (error) { setNotice(`AI changes could not be fully applied: ${error.message}`) }
    finally { setIsApplying(false) }
  }
  const regenerateInstructions = 'Regenerate this itinerary with fresh activity suggestions while preserving the trip dates, destinations, budget, travellers, and preferences.'
  const regenerate = () => {
    setAiInstructions(regenerateInstructions)
    if (!session) { setAuthIntent('modify'); return }
    void previewChanges(null, session, regenerateInstructions)
  }
  const completeGuestAuthentication = (authenticatedSession) => {
    const intent = authIntent
    setSession(authenticatedSession)
    setAuthIntent(null)
    if (intent === 'save') void saveTrip(authenticatedSession)
    if (intent === 'modify') void previewChanges(null, authenticatedSession)
  }
  const persistActivityDays = (days, message) => {
    const estimatedBudget = days.reduce((sum, item) => sum + getDayEstimate(item), 0)
    const updatedTrip = { ...trip, days, estimatedBudget }
    updateTrip(trip.id, updatedTrip, trip.saved ? userId : trip.ownerId || null)
    setTrip(updatedTrip)
    setPreviewTrip(null)
    setNotice(message)
  }
  const skipMeal = async (activity) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const restoring = Boolean(activity.mealSkipped)
    const estimate = activity.mealOptions?.length ? Number((activity.mealOptions.reduce((sum, option) => sum + option.estimatedCost, 0) / activity.mealOptions.length).toFixed(2)) : 0
    const next = { ...activity, mealSkipped: !restoring, estimatedCost: restoring ? estimate : 0, selectedRestaurantId: null, place: null }
    try {
      const saved = userId && trip.saved ? await updateTripActivity(trip.id, next, sourceDay) : next
      const days = trip.days.map((item, index) => index === activeDay ? { ...item, activities: item.activities.map((entry) => String(entry.id) === String(activity.id) ? { ...saved, ...next } : entry) } : item)
      persistActivityDays(days, restoring ? 'Restaurant ideas restored for this meal slot.' : 'Meal slot skipped; no other activities were moved.')
    } catch (error) { setNotice(error.message) }
  }
  const applyRestaurantSelection = async () => {
    if (!restaurantCandidate) return
    const { activity, option } = restaurantCandidate
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const next = { ...activity, title: option.name, description: option.description, location: option.address, place: { placeId: option.placeId, name: option.name, address: option.address, latitude: option.latitude, longitude: option.longitude }, placeVerification: 'verified', selectedRestaurantId: option.placeId, mealSkipped: false, estimatedCost: option.estimatedCost }
    try {
      const saved = userId && trip.saved ? await updateTripActivity(trip.id, next, sourceDay) : next
      const days = trip.days.map((item, index) => index === activeDay ? { ...item, activities: item.activities.map((entry) => String(entry.id) === String(activity.id) ? { ...saved, ...next } : entry) } : item)
      persistActivityDays(days, 'Restaurant selected. No other activities were rescheduled.')
    } catch (error) { setNotice(`Restaurant selection could not be saved: ${error.message}`) }
    finally { setRestaurantCandidate(null) }
  }
  const addActivity = async (activity) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const { endTime, ...activityData } = activity
    void endTime
    try {
      const saved = userId && trip.saved
        ? await createTripActivity(trip.id, activityData, sourceDay)
        : { ...activityData, id: `activity-${Date.now()}`, provenance: 'user' }
      const activities = [...sourceDay.activities, saved].sort((left, right) => activityStartMinutes(left) - activityStartMinutes(right))
      persistActivityDays(trip.days.map((item, index) => index === activeDay ? { ...item, activities } : item), 'Activity added to this day.')
      setDialog(null)
    } catch (error) { setNotice(error.message) }
  }
  const editActivity = async (activity) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const { endTime, ...activityData } = activity
    void endTime
    try {
      const changed = userId && trip.saved ? await updateTripActivity(trip.id, activityData, sourceDay) : { ...activityData }
      const days = trip.days.map((item, dayIndex) => dayIndex === activeDay ? { ...item, activities: item.activities.map((entry) => String(entry.id) === String(activity.id) ? changed : entry) } : item)
      persistActivityDays(days, 'Activity updated.')
      setDialog(null)
    } catch (error) { setNotice(error.message) }
  }
  const removeActivity = async () => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    try {
      if (userId && trip.saved) await deleteTripActivity(trip.id, deleteActivityId)
      const activities = sourceDay.activities.filter((item) => String(item.id) !== String(deleteActivityId))
      persistActivityDays(trip.days.map((item, index) => index === activeDay ? { ...item, activities } : item), 'Activity removed from this day.')
    } catch (error) { setNotice(error.message) }
    finally { setDeleteActivityId(null) }
  }
  const moveActivity = async (index, direction) => {
    const sourceDay = trip.days[Math.min(activeDay, trip.days.length - 1)]
    const activities = [...sourceDay.activities].sort((left, right) => activityStartMinutes(left) - activityStartMinutes(right))
    const target = index + direction
    if (target < 0 || target >= activities.length) return
    if (activities[index].mealSlot || activities[target].mealSlot) return
    const previousStart = activities[index].startTime
    ;[activities[index], activities[target]] = [activities[target], activities[index]]
    if (previousStart && activities[target].startTime) {
      activities[index].startTime = activities[target].startTime
      activities[target].startTime = previousStart
    }
    if (userId && trip.saved) {
      try {
        for (let position = 0; position < activities.length; position += 1) {
          await updateTripActivity(trip.id, { ...activities[position], sortOrder: 100000 + position }, sourceDay)
        }
        for (let position = 0; position < activities.length; position += 1) {
          activities[position] = await updateTripActivity(trip.id, { ...activities[position], sortOrder: position + 1 }, sourceDay)
        }
      } catch (error) { setNotice(error.message); return }
    }
    persistActivityDays(trip.days.map((item, dayIndex) => dayIndex === activeDay ? { ...item, activities } : item), 'Activity order updated.')
  }

  return (
    <>
      <WorkspaceHeader />
      <main className="workspace-main itinerary-main">
        <div className="itinerary-breadcrumb">{session && <><a href="/dashboard">Dashboard</a><span>/</span><a href="/trips">My Trips</a><span>/</span></>}<span>{displayTrip.name}</span></div>
        <section className="itinerary-hero">
          <TripImage trip={displayTrip} className="itinerary-hero-image" /><div className="itinerary-hero-shade" />
          <div className="itinerary-hero-content">
            <span className="itinerary-overline"><Icon name="pin" size={14} /> YOUR TRIP AT A GLANCE {trip.saved && <StatusBadge status={trip.status} />}{previewTrip && <span className="itinerary-preview-pill">AI PREVIEW</span>}</span>
            <h1>{displayTrip.name}</h1><p>{displayTrip.destinations.join('  ·  ')}</p>
            <div className="itinerary-overview-facts">
              <span><Icon name="calendar" size={16} />{formatDate(displayTrip.startDate)} — {formatDate(displayTrip.endDate)}</span><span><Icon name="clock" size={16} />{displayTrip.days.length} days</span><span><Icon name="people" size={16} />{travellers} travellers</span><span><Icon name="wallet" size={16} />{displayTrip.budget[0].toUpperCase() + displayTrip.budget.slice(1)} budget style</span>
              {displayTrip.preferredTransport && <span>Preferred transport: {displayTrip.preferredTransport}</span>}
            </div>
            <div className="itinerary-hero-actions"><button className="workspace-button workspace-button--light" type="button" onClick={() => saveTrip()} disabled={isSavingTrip || (trip.saved && !saveActivitiesPending)}><Icon name={trip.saved ? 'check' : 'plus'} size={16} />{isSavingTrip ? 'Saving trip…' : saveActivitiesPending ? 'Finish saving activities' : trip.saved ? 'Saved to My Trips' : 'Save My Trip'}</button>{session && trip.saved && trip.status === 'saved' && <button className="itinerary-regenerate" type="button" onClick={() => setStatusCandidate('confirmed')}>Confirm Trip</button>}{session && trip.saved && trip.status === 'confirmed' && <button className="itinerary-regenerate" type="button" onClick={() => setStatusCandidate('saved')}>Return to Saved</button>}<button className="itinerary-regenerate" type="button" onClick={regenerate}><Icon name="spark" size={16} /> Regenerate itinerary</button></div>
          </div>
        </section>
        {notice && <p className="itinerary-notice" role="status"><Icon name="check" size={15} />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={14} /></button></p>}
        <div className="mock-disclosure itinerary-disclosure"><span className="disclosure-dot" /> Place details appear only when verified. Activity costs, restaurant prices and travel durations are estimates.</div>
        <AiProviderStatus provider={displayTrip.aiProvider} />
        <section className="ai-modify-panel"><div><p className="eyebrow">MAKE IT YOURS</p><h2>Ask AI to Modify Your Itinerary</h2><p>Describe how you would like AI to adjust your trip. You can change activities, replace places, or reorganise your daily schedule.</p></div><form onSubmit={previewChanges}><label htmlFor="ai-trip-instructions">Ask AI to Modify Your Itinerary</label><textarea id="ai-trip-instructions" value={aiInstructions} onChange={(event) => setAiInstructions(event.target.value)} placeholder="e.g. Replace the afternoon activities on Day 2 with more local food experiences." maxLength={2000} disabled={isPreviewing || isApplying || Boolean(previewTrip)} /><div className="ai-modify-actions">{previewTrip ? <><button className="ai-secondary-button" type="button" onClick={discardPreview} disabled={isApplying}>Discard preview</button><button className="ai-primary-button" type="button" onClick={applyPreview} disabled={isApplying}>{isApplying ? 'Applying…' : 'Apply changes'}</button></> : <button className="ai-primary-button" type="submit" disabled={isPreviewing || !aiInstructions.trim()}>{isPreviewing ? 'Preparing preview…' : aiModifyFailed ? 'Try again' : 'Preview changes'}</button>}</div>{!userId && <p className="ai-auth-hint">Sign in or register to preview AI changes. Your current itinerary stays available.</p>}</form></section>
        <section className="itinerary-day-navigation"><div><p className="eyebrow">YOUR DAYS, YOUR WAY</p><h2>A plan with <em>room to roam.</em></h2></div><div className="day-tabs" role="tablist" aria-label="Choose itinerary day">{displayTrip.days.map((item,index)=><button key={item.dayNumber} type="button" role="tab" aria-selected={activeDay===index} className={activeDay===index?'active':''} onClick={()=>setActiveDay(index)}><strong>Day {item.dayNumber}</strong><small>{formatDate(item.date,{weekday:'short',month:'short',day:'numeric'})}</small></button>)}</div></section>
        <div className="itinerary-content-grid">
          <section className="day-plan-panel" role="tabpanel">
            <div className="day-plan-heading"><div><span className="eyebrow">DAY {day.dayNumber} · {formatDate(day.date,{weekday:'long',month:'long',day:'numeric'})}</span><h2>{day.destination.split(',')[0]} <em>at your pace.</em></h2></div><button type="button" className="add-activity-button" onClick={()=>startManualEdit()}><Icon name="plus" size={15}/> Add activity</button></div>
            <div className="activity-list">{chronologicalActivities.length ? chronologicalActivities.map((activity,index)=><TimelineActivityCard key={activity.id} activity={activity} index={index} count={chronologicalActivities.length} currency={displayTrip.currency} onMove={moveActivity} onEdit={startManualEdit} onDelete={startManualDelete} onSelectRestaurant={(meal,option)=>setRestaurantCandidate({activity:meal,option})} onSkipMeal={skipMeal}/>) : <EmptyState title="A little space in the day" description="Add an activity idea whenever something catches your eye." actionLabel="Add an activity" onAction={()=>startManualEdit()} icon="spark"/>}</div>
            <div className="timeline-free-time"><span className="timeline-event-time">After {formatClock(Math.max(19 * 60 + 30, chronologicalActivities.reduce((latest, activity) => Math.max(latest, activityStartMinutes(activity) + (Number(activity.durationMinutes) || 0) + transportDurationMinutes(activity.transportAfter)), 0)))}</span><span>Free time · Rest or explore at your own pace</span></div>
            <MapLibreDayMap key={day.dayNumber} day={day} mapProvider={displayTrip.mapProvider}/>
          </section>
          <aside className="itinerary-side-column">
            <section className="day-budget-card itinerary-budget-card"><div><span className="eyebrow">TRIP SPENDING</span><h2>Your <em>budget view.</em></h2></div><div className="itinerary-budget-values"><div><span>Total budget</span><strong>{formatMoney(totalBudget,displayTrip.currency)}</strong></div><div><span>Estimated cost</span><strong>{formatMoney(estimatedTripCost,displayTrip.currency)}</strong></div><div><span>{remainingBudget>=0?'Remaining budget':'Over budget'}</span><strong className={remainingBudget<0?'budget-over':''}>{formatMoney(Math.abs(remainingBudget),displayTrip.currency)}</strong></div></div>{remainingBudget<0&&<p className="budget-warning" role="status">The current estimate is above the selected planning range. Consider skipping optional meals or activities.</p>}<div className="budget-total-line"><span>Day {day.dayNumber} estimate</span><strong>{formatMoney(getDayEstimate(day),displayTrip.currency)}</strong></div></section>
            <section className="day-budget-card"><div><span className="eyebrow">TODAY’S PLAN</span><h2>Room to <em>explore.</em></h2></div><p>{day.activities.filter((activity)=>!activity.mealSlot).length} planned activities. Meal slots are optional; selecting a restaurant updates the estimate without moving other activities.</p></section>
            <section className="itinerary-side-note"><Icon name="spark" size={17}/><p><strong>Leave a little breathing room.</strong> Opening hours, restaurant menus and prices can change. Route durations are estimates, not live directions.</p></section>
          </aside>
        </div>
        <div className="itinerary-bottom-actions"><a href={`/planner?edit=${trip.id}&step=review`} onClick={(event)=>{event.preventDefault();navigateTo(`/planner?edit=${trip.id}&step=review`)}}><Icon name="left" size={15}/> Back to Review</a></div>
      </main>
      {dialog&&<ActivityDialog activity={dialog.activity} day={trip.days[Math.min(activeDay,trip.days.length-1)]} existingActivities={trip.days[Math.min(activeDay,trip.days.length-1)].activities} currency={trip.currency} onClose={()=>setDialog(null)} onSave={dialog.mode==='add'?addActivity:editActivity}/>}
      {deleteActivityId&&<div className="dialog-backdrop"><section className="confirm-dialog" role="alertdialog" aria-modal="true"><span className="dialog-icon"><Icon name="trash" size={20}/></span><p className="eyebrow">A QUICK CHECK</p><h2>Remove this activity?</h2><p>This activity will be removed from Day {day.dayNumber}.</p><div className="dialog-actions"><button type="button" onClick={()=>setDeleteActivityId(null)}>Keep it</button><button type="button" onClick={removeActivity}>Remove activity</button></div></section></div>}
      {restaurantCandidate&&<div className="dialog-backdrop"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="restaurant-confirm-title"><span className="dialog-icon"><Icon name="pin" size={20}/></span><p className="eyebrow">REVIEW THE CHANGE</p><h2 id="restaurant-confirm-title">Add {restaurantCandidate.option.name}?</h2><p>Estimated cost: {formatMoney(restaurantCandidate.option.estimatedCost,trip.currency)} · budget change {restaurantBudgetChange>=0?'+':''}{formatMoney(restaurantBudgetChange,trip.currency)}{restaurantCandidate.option.distanceKm!==null?` · about ${restaurantCandidate.option.distanceKm} km straight-line from a planned stop`:''}. This updates the meal slot and estimate. No other activities will be rescheduled because live route timing is unavailable.</p><div className="dialog-actions"><button type="button" onClick={()=>setRestaurantCandidate(null)}>Keep current plan</button><button type="button" onClick={applyRestaurantSelection}>Apply restaurant</button></div></section></div>}
      {authIntent&&<GuestAuthModal title={authIntent==='save'?'Sign in to save this trip':'Sign in to modify your itinerary'} onClose={()=>setAuthIntent(null)} onAuthenticated={completeGuestAuthentication}/>}
      {statusCandidate&&<StatusConfirmDialog trip={trip} nextStatus={statusCandidate} onCancel={()=>setStatusCandidate(null)} onConfirm={changeStatus}/>}
    </>
  )
}
