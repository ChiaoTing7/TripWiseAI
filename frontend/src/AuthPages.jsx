import { useState } from 'react'
import { getTripById, saveTrips, getTrips } from './tripStore.js'
import { createUserTrip } from './tripApi.js'
import {
  clearPendingTripId,
  getPendingTripId,
  getSafeNextPath,
  signIn,
  signUp,
} from './authStore.js'
import './AuthPages.css'

function AuthIcon({ name, size = 20 }) {
  const attrs = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const shapes = {
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  }
  return <svg {...attrs}>{shapes[name] || shapes.spark}</svg>
}

function AuthBrand() {
  return <a className="auth-brand" href="/" aria-label="TripWise AI home"><span className="auth-brand-mark"><AuthIcon name="compass" size={25} /><i /></span><span>tripwise<span>ai</span></span></a>
}

function getAuthContext() {
  const params = new URLSearchParams(window.location.search)
  const pendingFromUrl = params.get('pending')
  const next = getSafeNextPath(params.get('next'), '/dashboard')
  return { pendingId: pendingFromUrl || getPendingTripId(), next }
}

export default function AuthPage({ mode = 'signin' }) {
  const { pendingId, next } = getAuthContext()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const signInPath = `/signin${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const signUpPath = `/signup${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const forgotPath = `/forgot-password${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const isSignup = mode === 'signup'
  const isForgot = mode === 'forgot'

  const finishAuthentication = async (session) => {
    if (pendingId) {
      const guestTrip = getTripById(pendingId)
      if (!guestTrip) {
        setError('Your trip is still on this browser, but we couldn’t attach it to the account. Open the itinerary and try Save Trip again.')
        return
      }
      try {
        await createUserTrip(session.userId, guestTrip)
        saveTrips(getTrips().filter((trip) => String(trip.id) !== String(pendingId)))
      } catch (requestError) {
        setError(`Your account is ready, but this trip could not be saved: ${requestError.message}`)
        return
      }
      clearPendingTripId()
    }
    window.location.assign(next)
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const normalizedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address to continue.')
      return
    }
    if (isForgot) {
      setError('Password reset is not connected yet. Contact TripWise AI support if you need help.')
      return
    }
    if (isSignup) {
      if (!name.trim()) { setError('Enter your name so we can personalise your trip space.'); return }
      if (password.length < 8) { setError('Use at least 8 characters for your password.'); return }
      if (password !== confirmPassword) { setError('Those passwords don’t match yet.'); return }
    } else if (!password) { setError('Enter your email and password to continue.'); return }
    setIsSubmitting(true)
    try {
      const session = isSignup
        ? await signUp({ name, email, password })
        : await signIn(email, password)
      await finishAuthentication(session)
    } catch (requestError) {
      setError(requestError.message || 'Authentication could not be completed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const title = isSignup ? 'Make room for more.' : isForgot ? 'Let’s find your way back.' : 'Welcome back, traveller.'
  const subtitle = isSignup
    ? 'Create your TripWise space and keep the plans you love close.'
    : isForgot
      ? 'Password recovery is not connected yet.'
      : 'Sign in to pick up where your next adventure left off.'

  return <main className="auth-page"><section className="auth-story"><AuthBrand /><div className="auth-story-photo"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1300&q=85" alt="A peaceful alpine lake reflecting the surrounding mountains" /><span className="auth-photo-shade" /><span className="auth-story-kicker"><AuthIcon name="spark" size={15} /> THE WORLD, ON YOUR TERMS</span><div className="auth-story-copy"><p>A plan that feels like <em>you.</em></p><span>Keep your favourite places, small discoveries, and the journeys still waiting in one thoughtful space.</span></div><span className="auth-story-location">SOMEWHERE IN THE ALPS · SAMPLE PHOTO</span></div><a className="auth-back-home" href="/">← Back to TripWise AI</a></section><section className="auth-form-side"><div className="auth-form-wrap"><span className="auth-form-kicker"><AuthIcon name="compass" size={15} /> YOUR TRAVEL SPACE</span><h1>{title}</h1><p className="auth-subtitle">{subtitle}</p>{pendingId && <div className="auth-pending-note"><AuthIcon name="check" size={17} /><span><strong>Your trip is safe.</strong> Sign in or create an account and we’ll save this itinerary for you.</span></div>}{error && <p className="auth-error" role="alert">{error}</p>}<form className="auth-form" onSubmit={submit} noValidate>{isSignup && <label htmlFor="auth-name">Your name<input id="auth-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we greet you?" required /></label>}<label htmlFor="auth-email">Email address<input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>{!isForgot && <label htmlFor="auth-password">Password{!isSignup && <a href={forgotPath}>Forgot password?</a>}<input id="auth-password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} minLength={isSignup ? 8 : undefined} required /></label>}{isSignup && <label htmlFor="auth-confirm-password">Confirm password<input id="auth-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" required /></label>}<button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? (isSignup ? 'Creating account…' : 'Signing in…') : isSignup ? 'Create account' : isForgot ? 'Continue' : 'Sign In'} <AuthIcon name="arrow" size={16} /></button></form>{!isSignup && !isForgot && <div className="auth-demo-hint"><AuthIcon name="lock" size={15} /><span>Sign in to access your saved trips and travel space.</span></div>}{!isForgot && <p className="auth-switch">{isSignup ? 'Already have a travel space?' : 'New around here?'} <a href={isSignup ? signInPath : signUpPath}>{isSignup ? 'Sign in' : 'Create an account'}</a></p>}{isForgot && <p className="auth-switch"><a href={signInPath}>Back to sign in</a></p>}<p className="auth-mock-disclosure">{isForgot ? 'Password recovery is not connected yet.' : 'Your account is authenticated by the TripWise AI API.'}</p></div></section></main>
}

export function GuestAuthModal({ onClose, onAuthenticated, title = 'Sign in to continue' }) {
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isSignup = mode === 'signup'

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address to continue.'); return }
    if (isSignup && !name.trim()) { setError('Enter your name so we can personalise your trip space.'); return }
    if (isSignup && password.length < 8) { setError('Use at least 8 characters for your password.'); return }
    if (isSignup && password !== confirmPassword) { setError('Those passwords don’t match yet.'); return }
    if (!isSignup && !password) { setError('Enter your password to continue.'); return }
    setIsSubmitting(true)
    try {
      const session = isSignup ? await signUp({ name, email, password }) : await signIn(email, password)
      await onAuthenticated(session)
    } catch (requestError) {
      setError(requestError.message || 'Authentication could not be completed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return <div className="dialog-backdrop guest-auth-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="guest-auth-modal" role="dialog" aria-modal="true" aria-labelledby="guest-auth-title"><button className="dialog-close" type="button" onClick={onClose} aria-label="Close sign in dialog"><AuthIcon name="close" size={18} /></button><span className="auth-form-kicker"><AuthIcon name="compass" size={15} /> YOUR TRAVEL SPACE</span><h2 id="guest-auth-title">{isSignup ? 'Make room for more.' : title}</h2><p className="auth-subtitle">Your current itinerary stays here while you {isSignup ? 'create your account' : 'sign in'}.</p>{error && <p className="auth-error" role="alert">{error}</p>}<form className="auth-form" onSubmit={submit} noValidate>{isSignup && <label htmlFor="guest-auth-name">Your name<input id="guest-auth-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required /></label>}<label htmlFor="guest-auth-email">Email address<input id="guest-auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label htmlFor="guest-auth-password">Password<input id="guest-auth-password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={isSignup ? 8 : undefined} required /></label>{isSignup && <label htmlFor="guest-auth-confirm">Confirm password<input id="guest-auth-confirm" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>}<button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? (isSignup ? 'Creating account…' : 'Signing in…') : isSignup ? 'Create account' : 'Sign In'} <AuthIcon name="arrow" size={16} /></button></form><p className="auth-switch">{isSignup ? 'Already have a travel space?' : 'New around here?'} <button type="button" onClick={() => { setMode(isSignup ? 'signin' : 'signup'); setError('') }}>{isSignup ? 'Sign in' : 'Register'}</button></p><button className="guest-auth-cancel" type="button" onClick={onClose}>Continue as a guest</button></section></div>
}
