import { useEffect, useState } from 'react'
import './App.css'
import TripPlanner from './TripPlanner.jsx'
import { DashboardPage, ItineraryResultsPage, MyTripsPage } from './TravelPages.jsx'
import AuthPage, { GuestAuthModal } from './AuthPages.jsx'
import { getSession, signOut } from './authStore.js'
import { onAuthExpired } from './apiClient.js'
import { getTripById, getTrips, storeUnsavedTrip } from './tripStore.js'
import { generateAiItinerary } from './tripApi.js'
import { navigateTo } from './navigation.js'

const destinations = [
  { name: 'Japan', place: 'East Asia', description: 'Quiet temples, neon nights, and a world of little discoveries.', image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=85', alt: 'Traditional Japanese street with a pagoda in the distance', days: '10–14 days', suggestedDays: 12, interests: ['Culture', 'Food', 'History'], icon: '✳' },
  { name: 'Switzerland', place: 'Central Europe', description: 'Alpine air, lakeside towns, and views worth slowing down for.', image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1000&q=85', alt: 'Swiss mountain peaks above a peaceful alpine landscape', days: '7–10 days', suggestedDays: 8, interests: ['Nature', 'Adventure', 'Relaxation'], icon: '⌁' },
  { name: 'Italy', place: 'Southern Europe', description: 'Long lunches, layered history, and beautiful detours.', image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=85', alt: 'Colourful coastal village on the Italian Riviera', days: '8–12 days', suggestedDays: 10, interests: ['Food', 'Culture', 'History'], icon: '◉' },
  { name: 'Thailand', place: 'Southeast Asia', description: 'Tropical mornings, vibrant street food, and warm welcomes.', image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1000&q=85', alt: 'Temple rooftops and cityscape in Thailand at sunset', days: '9–14 days', suggestedDays: 11, interests: ['Food', 'Culture', 'Relaxation'], icon: '✺' },
]

const steps = [
  { number: '01', title: 'Tell us where you want to go', body: 'Share a destination, your dates, and the things that make a trip feel like yours.', icon: 'pin' },
  { number: '02', title: 'Let AI plan your journey', body: 'TripWise brings your preferences together into a thoughtful day-by-day starting point.', icon: 'spark' },
  { number: '03', title: 'Customise and enjoy', body: 'Make the plan your own, leave room to wander, and get excited for what is ahead.', icon: 'compass' },
]

const features = [
  { title: 'Made around you', body: 'A personal itinerary shaped around your interests, travel style, and the pace you prefer.', icon: 'spark', tone: 'sage' },
  { title: 'Mindful of your budget', body: 'Set a budget range and get a plan that keeps your priorities and spending in view.', icon: 'wallet', tone: 'sand' },
  { title: 'Little-known favourites', body: 'Find a considered mix of landmarks, local experiences, and ideas beyond the obvious.', icon: 'star', tone: 'blue' },
  { title: 'Always room to change', body: 'Your trip is a starting point, not a schedule. Adjust the details as inspiration strikes.', icon: 'edit', tone: 'peach' },
]

function Icon({ name, size = 20, className = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className }
  const paths = {
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18" /><path d="M16 15h.01" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  }
  return <svg {...common}>{paths[name] || paths.spark}</svg>
}

function Brand({ light = false }) {
  return <a className={`brand${light ? ' brand--light' : ''}`} href="#top" aria-label="TripWise AI home"><span className="brand-mark" aria-hidden="true"><Icon name="compass" size={25} /><span /></span><span className="brand-name">tripwise<span>ai</span></span></a>
}

function ButtonLink({ href, children, variant = 'primary', className = '' }) {
  return <a className={`button button--${variant} ${className}`} href={href}>{children}</a>
}

function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false)
  const session = getSession()
  const closeMenu = () => setMenuOpen(false)
  const links = [...(session ? [['Dashboard', '/dashboard'], ['My Trips', '/trips']] : []), ['Explore', '#destinations'], ['How it works', '#how-it-works'], ['Features', '#features']]
  return <header className="site-header" id="top"><div className="nav-shell"><Brand /><button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}><Icon name={menuOpen ? 'close' : 'menu'} size={23} /></button><nav className={`nav-content${menuOpen ? ' nav-content--open' : ''}`} id="primary-navigation" aria-label="Main navigation"><div className="nav-links">{links.map(([label, href]) => <a key={label} href={href} onClick={closeMenu}>{label}</a>)}</div><div className="nav-actions">{session ? <button className="sign-in-link nav-sign-out" type="button" onClick={async () => { await signOut(); closeMenu(); window.location.assign('/') }}>Sign Out</button> : <a className="sign-in-link" href="/signin" onClick={closeMenu}>Sign In</a>}<ButtonLink href="/planner" className="nav-cta">Get Started <Icon name="arrow" size={16} /></ButtonLink></div></nav></div></header>
}

function TripPreview() {
  return <aside className="trip-preview" aria-label="Example trip planning preview, using mock content"><div className="preview-topline"><span className="preview-icon"><Icon name="spark" size={18} /></span><span className="preview-label">A little preview</span><span className="mock-tag">Sample</span></div><div className="preview-destination"><div><span className="eyebrow">YOUR NEXT CHAPTER</span><strong>Kyoto, Japan</strong><span className="preview-meta">5 days <i /> Culture · Food · Slow mornings</span></div><span className="preview-stamp" aria-hidden="true">JP</span></div><div className="preview-plan"><span className="preview-day">DAY 02</span><div className="preview-timeline"><span className="timeline-dot" /><div><strong>Morning at the old town</strong><small>A gentle start, just for you</small></div></div><div className="preview-timeline preview-timeline--last"><span className="timeline-dot timeline-dot--orange" /><div><strong>Market lunch &amp; a wander</strong><small>Local flavours, no rush</small></div></div></div></aside>
}

function Hero() {
  return <section className="hero-section"><div className="hero-copy"><p className="eyebrow hero-eyebrow"><span className="eyebrow-line" /> YOUR TRIP, YOUR WAY</p><h1>See more.<br /><em>Wander well.</em></h1><p className="hero-description">Thoughtful travel plans, made around the way you like to explore. Tell us what moves you — we’ll help you find your way there.</p><div className="hero-actions"><ButtonLink href="/planner">Start planning <Icon name="arrow" size={18} /></ButtonLink><ButtonLink href="#destinations" variant="quiet">Explore destinations <Icon name="arrow" size={17} /></ButtonLink></div><div className="hero-footnote"><span className="footnote-spark">✳</span> Your next favourite place is closer than you think.</div></div><div className="hero-visual"><div className="hero-photo-wrap"><img className="hero-photo" src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1800&q=90" alt="Sunlit mountain lake and winding trail in the Swiss Alps" fetchPriority="high" /><div className="hero-photo-shade" /><div className="photo-caption"><span className="caption-pin"><Icon name="pin" size={16} /></span><span><strong>Lake Oeschinen</strong><small>Bernese Oberland, Switzerland</small></span></div><span className="photo-index">01 <i /> 04</span></div><TripPreview /><div className="hero-sun" aria-hidden="true" /></div></section>
}

function DestinationCard({ destination, index, onSelect, isGenerating }) {
  return <a className="destination-card" href="/planner" aria-label={`Generate a ${destination.suggestedDays}-day ${destination.name} itinerary`} aria-busy={isGenerating} onClick={(event) => { event.preventDefault(); onSelect(destination) }}><img src={destination.image} alt={destination.alt} loading="lazy" /><span className="destination-shade" /><span className="destination-icon" aria-hidden="true">{destination.icon}</span><span className="destination-content"><span className="destination-place">{destination.place}</span><span className="destination-title-row"><strong>{destination.name}</strong><span className="destination-arrow"><Icon name="arrow" size={18} /></span></span><span className="destination-description">{destination.description}</span><span className="destination-days"><Icon name="clock" size={14} /> {isGenerating ? 'Planning your trip…' : destination.days}</span></span><span className="destination-number">0{index + 1}</span></a>
}

function Destinations() {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatingDestination, setGeneratingDestination] = useState(null)
  const [error, setError] = useState('')
  const [failedDestination, setFailedDestination] = useState(null)
  const [authDestination, setAuthDestination] = useState(null)

  const generateRecommendation = async (destination, activeSession = getSession()) => {
    if (!activeSession && getTrips().some((trip) => !trip.saved)) {
      setAuthDestination(destination)
      return
    }
    setIsGenerating(true)
    setGeneratingDestination(destination)
    setError('')
    setFailedDestination(null)
    const start = new Date()
    start.setDate(start.getDate() + 1)
    const end = new Date(start)
    end.setDate(end.getDate() + destination.suggestedDays - 1)
    const toDateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    try {
      const itinerary = await generateAiItinerary({
        destination: destination.name,
        startDate: toDateString(start),
        endDate: toDateString(end),
        currency: 'MYR',
        budgetLevel: 'moderate',
        preferences: { adults: 2, children: 0, interests: destination.interests, pace: 'balanced' },
      })
      const trip = storeUnsavedTrip(itinerary, activeSession?.userId)
      navigateTo(`/itinerary/${trip.id}`)
    } catch (requestError) {
      setError(requestError.message || 'We could not generate that itinerary. Please try again.')
      setFailedDestination(destination)
    } finally {
      setIsGenerating(false)
      setGeneratingDestination(null)
    }
  }

  return <section className="section destinations-section" id="destinations"><div className="section-heading section-heading--split"><div><p className="eyebrow">A WORLD OF POSSIBILITIES</p><h2>Where will your<br /><em>curiosity take you?</em></h2></div><div className="section-heading-aside"><p>From slow mornings in the mountains to one more bite before bed — start with a place that stays with you.</p><a className="text-link" href="#get-started">Find your somewhere <Icon name="arrow" size={17} /></a></div></div><div className="destinations-grid">{destinations.map((destination, index) => <DestinationCard key={destination.name} destination={destination} index={index} onSelect={(selected) => { if (!isGenerating) void generateRecommendation(selected) }} isGenerating={isGenerating} />)}</div>{isGenerating && generatingDestination && <p className="mock-disclosure" role="status">We’re shaping your {generatingDestination.suggestedDays}-day {generatingDestination.name} itinerary. This can take a moment.</p>}{error && <p className="mock-disclosure" role="alert">{error} {failedDestination && <button type="button" onClick={() => void generateRecommendation(failedDestination)}>Try again</button>}</p>}<p className="mock-disclosure"><span className="disclosure-dot" /> Destination ideas shown are sample content. Details are not verified live.</p>{authDestination && <GuestAuthModal title="Sign in to keep planning" onClose={() => setAuthDestination(null)} onAuthenticated={async (authenticatedSession) => { const destination = authDestination; setAuthDestination(null); await generateRecommendation(destination, authenticatedSession) }} />}</section>
}

function HowItWorks() {
  return <section className="section how-section" id="how-it-works"><div className="how-top"><div><p className="eyebrow">A BETTER WAY TO GET THERE</p><h2>From “what if?”<br />to <em>“let’s go.”</em></h2></div><p className="how-intro">Big trip, little getaway, or that place you’ve been saving for later. A good plan starts with what matters to you.</p></div><div className="steps-grid">{steps.map((step, index) => <article className="step-card" key={step.number}><div className="step-top"><span className="step-number">{step.number}</span><span className="step-icon"><Icon name={step.icon} size={23} /></span></div><h3>{step.title}</h3><p>{step.body}</p>{index < steps.length - 1 && <span className="step-connector" aria-hidden="true"><Icon name="arrow" size={17} /></span>}</article>)}</div></section>
}

function Features() {
  return <section className="section features-section" id="features"><div className="features-intro"><p className="eyebrow">THE DETAILS THAT MAKE IT YOURS</p><h2>Good plans leave<br />room for <em>great stories.</em></h2><p>Travel has a way of surprising you. We’ll help with the shape of the journey, so you can stay open to the moments in between.</p><a href="#get-started" className="text-link">Meet your travel sidekick <Icon name="arrow" size={17} /></a><div className="features-doodle" aria-hidden="true">✳</div></div><div className="features-grid">{features.map((feature, index) => <article className="feature-card" key={feature.title}><div className={`feature-icon feature-icon--${feature.tone}`}><Icon name={feature.icon} size={22} /></div><span className="feature-count">0{index + 1}</span><h3>{feature.title}</h3><p>{feature.body}</p></article>)}</div></section>
}

function FinalCallout() {
  return <section className="final-cta" id="get-started"><div className="cta-orbit cta-orbit--one" aria-hidden="true" /><div className="cta-orbit cta-orbit--two" aria-hidden="true" /><div className="cta-content"><span className="cta-kicker"><Icon name="spark" size={16} /> YOUR NEXT CHAPTER STARTS HERE</span><h2>Somewhere new<br />is <em>calling.</em></h2><p>Bring the daydream. We’ll help you find the details.</p><ButtonLink href="#destinations" variant="light">Explore destinations <Icon name="arrow" size={18} /></ButtonLink><span className="cta-note">A thoughtful plan is just a few questions away.</span></div><div className="cta-landscape" aria-hidden="true"><span className="landscape-sun" /><span className="landscape-mountain landscape-mountain--back" /><span className="landscape-mountain landscape-mountain--front" /></div></section>
}

function Footer() {
  return <footer className="site-footer" id="footer"><div className="footer-main"><div className="footer-brand-block"><Brand light /><p>Make room for the journey.<br />We’ll help with the plan.</p></div><div className="footer-links-block"><span className="footer-label">THE GOOD STUFF</span><div className="footer-links"><a href="#destinations">Explore</a><a href="#how-it-works">How it works</a><a href="#features">Features</a></div></div><div className="footer-note"><span className="footer-label">MADE FOR THE WAY YOU WANDER</span><p>Curious by nature.<br />Thoughtful by design.</p><span className="footer-flower" aria-hidden="true">✳</span></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} TripWise AI</span><span className="footer-disclaimer"><span className="disclosure-dot" /> Sample recommendations are not verified live</span><a href="#top">Back to top ↑</a></div></footer>
}

function App() {
  const [pathname, setPathname] = useState(window.location.pathname)
  const session = getSession()
  useEffect(() => {
    const updatePath = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', updatePath)
    return () => window.removeEventListener('popstate', updatePath)
  }, [])
  if (pathname === '/planner') return <TripPlanner />
  if (pathname === '/signin' || pathname === '/sign-in') return <AuthPage mode="signin" />
  if (pathname === '/signup' || pathname === '/sign-up') return <AuthPage mode="signup" />
  if (pathname === '/forgot-password') return <AuthPage mode="forgot" />
  if (pathname === '/dashboard') return <ProtectedPage session={session}><DashboardPage /></ProtectedPage>
  if (pathname === '/trips') return <ProtectedPage session={session}><MyTripsPage /></ProtectedPage>
  const itineraryMatch = pathname.match(/^\/itinerary\/([^/]+)\/?$/)
  if (itineraryMatch) {
    const tripId = decodeURIComponent(itineraryMatch[1])
    return <><UnsavedTripExitGuard tripId={tripId} /><ItineraryResultsPage tripId={tripId} /></>
  }
  return <><Navigation /><main><div className="hero-shell"><Hero /></div><div className="page-shell"><Destinations /></div><HowItWorks /><div className="page-shell"><Features /></div><FinalCallout /></main><Footer /></>
}

function UnsavedTripExitGuard({ tripId }) {
  useEffect(() => {
    let allowNextUnload = false
    const hasUnsavedTrip = () => {
      const trip = getTripById(tripId, getSession()?.userId)
      return Boolean(trip && !trip.saved)
    }
    const onBeforeUnload = (event) => {
      if (allowNextUnload || !hasUnsavedTrip()) return
      event.preventDefault()
      event.returnValue = ''
    }
    const onDocumentClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download') || !hasUnsavedTrip()) return
      const destination = new URL(anchor.href, window.location.href)
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return
      if (destination.pathname === '/planner' && new URLSearchParams(destination.search).get('edit') === String(tripId)) return
      if (!window.confirm('Discard this unsaved trip and leave this page? Choose Cancel to stay.')) {
        event.preventDefault()
        return
      }
      allowNextUnload = true
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onDocumentClick, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onDocumentClick, true)
    }
  }, [tripId])

  return null
}

function ProtectedPage({ session, children }) {
  useEffect(() => {
    if (!session) {
      window.location.replace(`/signin?next=${encodeURIComponent(window.location.pathname)}`)
      return undefined
    }
    return onAuthExpired(() => {
      const currentPath = `${window.location.pathname}${window.location.search}`
      window.location.replace(`/signin?reason=expired&next=${encodeURIComponent(currentPath)}`)
    })
  }, [session])
  return session ? children : <main className="protected-redirect" role="status">Taking you to your sign in…</main>
}

export default App
