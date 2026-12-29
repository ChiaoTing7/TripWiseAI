import { useState } from 'react'
import { claimGuestTrip } from './tripStore.js'
import {
  clearPendingTripId,
  getPendingTripId,
  getSafeNextPath,
  signInMock,
  signUpMock,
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
  const [email, setEmail] = useState(mode === 'signin' ? 'traveller@tripwise.ai' : '')
  const [password, setPassword] = useState(mode === 'signin' ? 'wander123' : '')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const signInPath = `/signin${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const signUpPath = `/signup${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const forgotPath = `/forgot-password${pendingId ? `?pending=${encodeURIComponent(pendingId)}&next=${encodeURIComponent(next)}` : ''}`
  const isSignup = mode === 'signup'
  const isForgot = mode === 'forgot'

  const finishAuthentication = (session) => {
    if (pendingId) {
      const claimedTrip = claimGuestTrip(pendingId, session.userId)
      if (!claimedTrip) {
        setError('Your trip is still on this browser, but we couldn’t attach it to the account. Open the itinerary and try Save Trip again.')
        return
      }
      clearPendingTripId()
    }
    window.location.assign(next)
  }

  const submit = (event) => {
    event.preventDefault()
    setError('')
    const normalizedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address to continue.')
      return
    }
    if (isForgot) {
      setResetSent(true)
      return
    }
    if (isSignup) {
      if (name.trim().length < 2) { setError('Enter your name so we can personalise your trip space.'); return }
      if (password.length < 8) { setError('Use at least 8 characters for your mock password.'); return }
      if (password !== confirmPassword) { setError('Those passwords don’t match yet.'); return }
      const result = signUpMock({ name, email, password })
      if (!result.ok) { setError(result.error); return }
      finishAuthentication(result.session)
      return
    }
    if (!password) { setError('Enter your email and password to continue.'); return }
    const result = signInMock(email, password)
    if (!result.ok) { setError(result.error); return }
    finishAuthentication(result.session)
  }

  const title = isSignup ? 'Make room for more.' : isForgot ? 'Let’s find your way back.' : 'Welcome back, traveller.'
  const subtitle = isSignup
    ? 'Create your TripWise space and keep the plans you love close.'
    : isForgot
      ? 'Enter your email and we’ll show a mock reset confirmation.'
      : 'Sign in to pick up where your next adventure left off.'

  return <main className="auth-page"><section className="auth-story"><AuthBrand /><div className="auth-story-photo"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1300&q=85" alt="A peaceful alpine lake reflecting the surrounding mountains" /><span className="auth-photo-shade" /><span className="auth-story-kicker"><AuthIcon name="spark" size={15} /> THE WORLD, ON YOUR TERMS</span><div className="auth-story-copy"><p>A plan that feels like <em>you.</em></p><span>Keep your favourite places, small discoveries, and the journeys still waiting in one thoughtful space.</span></div><span className="auth-story-location">SOMEWHERE IN THE ALPS · SAMPLE PHOTO</span></div><a className="auth-back-home" href="/">← Back to TripWise AI</a></section><section className="auth-form-side"><div className="auth-form-wrap"><span className="auth-form-kicker"><AuthIcon name="compass" size={15} /> YOUR TRAVEL SPACE</span><h1>{title}</h1><p className="auth-subtitle">{subtitle}</p>{pendingId && <div className="auth-pending-note"><AuthIcon name="check" size={17} /><span><strong>Your trip is safe.</strong> Sign in or create an account and we’ll save this itinerary for you.</span></div>}{error && <p className="auth-error" role="alert">{error}</p>}{isForgot && resetSent ? <div className="auth-success" role="status"><span><AuthIcon name="check" size={17} /></span><div><strong>Mock reset request received.</strong><p>No email was sent. In a real product, password recovery would be handled by the authentication service.</p></div></div> : <form className="auth-form" onSubmit={submit} noValidate>{isSignup && <label htmlFor="auth-name">Your name<input id="auth-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we greet you?" required /></label>}<label htmlFor="auth-email">Email address<input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>{!isForgot && <label htmlFor="auth-password">Password{!isSignup && <a href={forgotPath}>Forgot password?</a>}<input id="auth-password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} minLength={isSignup ? 8 : undefined} required /></label>}{isSignup && <label htmlFor="auth-confirm-password">Confirm password<input id="auth-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" required /></label>}<button className="auth-submit" type="submit">{isSignup ? 'Create mock account' : isForgot ? 'Continue' : 'Sign In'} <AuthIcon name={isForgot ? 'arrow' : 'arrow'} size={16} /></button></form>}{!isSignup && !isForgot && <div className="auth-demo-hint"><AuthIcon name="lock" size={15} /><span>Demo account: <strong>traveller@tripwise.ai</strong> · <strong>wander123</strong></span></div>}{!isForgot && <p className="auth-switch">{isSignup ? 'Already have a travel space?' : 'New around here?'} <a href={isSignup ? signInPath : signUpPath}>{isSignup ? 'Sign in' : 'Create an account'}</a></p>}{isForgot && <p className="auth-switch"><a href={signInPath}>Back to sign in</a></p>}<p className="auth-mock-disclosure">Mock authentication only. Account details are stored in this browser and aren’t protected by a real authentication service.</p></div></section></main>
}
