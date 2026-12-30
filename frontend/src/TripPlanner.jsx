import { useState } from 'react'
import { getSession } from './authStore.js'
import { getTripById, getTrips, storeUnsavedTrip, updateTrip } from './tripStore.js'
import { generateAiItinerary, updateUserTrip } from './tripApi.js'
import { GuestAuthModal } from './AuthPages.jsx'
import { navigateTo } from './navigation.js'
import './TripPlanner.css'

function toISODate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const today = toISODate(new Date())

const suggestions = [
  { name: 'Kyoto', country: 'Japan', image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=180&q=75' },
  { name: 'Amalfi Coast', country: 'Italy', image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=180&q=75' },
  { name: 'Swiss Alps', country: 'Switzerland', image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=180&q=75' },
  { name: 'Chiang Mai', country: 'Thailand', image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=180&q=75' },
]

const steps = ['Destination', 'Travel dates', 'Travellers', 'Budget', 'Interests', 'Travel pace', 'Review']
const interestOptions = [
  ['Nature', '🌿'], ['Food', '🍋'], ['Shopping', '🛍️'], ['Culture', '🏛️'],
  ['Adventure', '⛰️'], ['History', '🗝️'], ['Relaxation', '☀️'],
]
const paces = [
  { id: 'relaxed', title: 'Relaxed', note: 'A little less on the list, a little more time to linger.', mark: '◌' },
  { id: 'balanced', title: 'Balanced', note: 'A thoughtful mix of must-sees and room to breathe.', mark: '◒' },
  { id: 'packed', title: 'Packed', note: 'Make the most of every day and see as much as you can.', mark: '◉' },
]
const budgetLevels = [
  { id: 'budget', title: 'Budget', note: 'Simple stays & local favourites', amount: 100 },
  { id: 'moderate', title: 'Moderate', note: 'Comfort with a few special moments', amount: 220 },
  { id: 'luxury', title: 'Luxury', note: 'Boutique stays & elevated experiences', amount: 500 },
]
const currencies = ['MYR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
const budgetAmounts = {
  MYR: [450, 1000, 2300],
  USD: [100, 220, 500], EUR: [90, 200, 450], GBP: [80, 175, 400],
  JPY: [15000, 32000, 75000], CAD: [135, 300, 675], AUD: [150, 330, 750],
}
const currencySymbols = { MYR: 'RM', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$' }

function PlannerIcon({ name, size = 18 }) {
  const shared = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const shape = {
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    back: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h.01" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    leaf: <><path d="M20 4c-8 0-14 4-14 11a5 5 0 0 0 5 5c7 0 11-6 9-16Z" /><path d="M4 21c3-5 6-8 11-11" /></>,
  }
  return <svg {...shared}>{shape[name] || shape.spark}</svg>
}

function dateFromISO(value) {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatInputDate(value) {
  const date = dateFromISO(value)
  return date ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date) : ''
}

const weekdayLabels = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(new Date(2024, 0, index + 1)))

function CalendarDateInput({ id, label, value, min, onChange, error }) {
  const [open, setOpen] = useState(false)
  const [displayMonth, setDisplayMonth] = useState(() => {
    const selected = dateFromISO(value)
    const initial = selected || new Date()
    return new Date(initial.getFullYear(), initial.getMonth(), 1)
  })
  const year = displayMonth.getFullYear()
  const month = displayMonth.getMonth()
  const firstWeekdayOffset = (new Date(year, month, 1).getDay() + 6) % 7
  const dayCount = new Date(year, month + 1, 0).getDate()
  const cells = [...Array(firstWeekdayOffset).fill(null), ...Array.from({ length: dayCount }, (_, index) => index + 1)]
  const minValue = min || ''

  const openCalendar = () => {
    const selected = dateFromISO(value)
    const initial = selected || new Date()
    setDisplayMonth(new Date(initial.getFullYear(), initial.getMonth(), 1))
    setOpen(true)
  }

  return <div className="date-picker-control">
    <button id={id} className="date-picker-trigger" type="button" aria-label={`${label}, ${value ? formatInputDate(value) : 'choose a date'}`} aria-haspopup="dialog" aria-expanded={open} aria-invalid={Boolean(error)} onClick={open ? () => setOpen(false) : openCalendar}>
      <PlannerIcon name="calendar" size={18} />
      <span>{value ? formatInputDate(value) : 'DD/MM/YYYY'}</span>
    </button>
    {open && <section className="date-picker-popover" role="dialog" aria-label={`${label} calendar`}>
      <div className="date-picker-month-row"><button type="button" aria-label="Previous month" onClick={() => setDisplayMonth(new Date(year, month - 1, 1))}>‹</button><strong>{new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(displayMonth)}</strong><button type="button" aria-label="Next month" onClick={() => setDisplayMonth(new Date(year, month + 1, 1))}>›</button></div>
      <div className="date-picker-calendar-grid date-picker-weekdays" aria-hidden="true">{weekdayLabels.map((weekday) => <span key={weekday}>{weekday}</span>)}</div>
      <div className="date-picker-calendar-grid" aria-label={new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(displayMonth)}>{cells.map((day, index) => {
        if (!day) return <span className="date-picker-empty-cell" key={`empty-${index}`} aria-hidden="true" />
        const date = new Date(year, month, day)
        const isoDate = toISODate(date)
        const isSelected = value === isoDate
        const isToday = today === isoDate
        const disabled = Boolean(minValue && isoDate < minValue)
        const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
        return <button key={isoDate} type="button" aria-label={fullDate} aria-pressed={isSelected} disabled={disabled} className={`${isSelected ? 'is-selected' : ''}${isToday ? ' is-today' : ''}`} onClick={() => { onChange(isoDate); setOpen(false) }}>{day}</button>
      })}</div>
      <button className="date-picker-close" type="button" onClick={() => setOpen(false)}>Close calendar</button>
    </section>}
  </div>
}

function PlannerBrand() {
  return <a className="planner-brand" href="/" aria-label="TripWise AI home"><span className="planner-brand-mark"><PlannerIcon name="compass" size={24} /><i /></span><span>tripwise<span>ai</span></span></a>
}

function PlannerHeader({ currentStep, onStepChange }) {
  return <header className="planner-header"><div className="planner-header-inner"><PlannerBrand /><a href="/" className="planner-exit">Back to TripWise AI <span>↗</span></a></div><div className="planner-progress-wrap"><div className="planner-progress-meta"><span>YOUR TRIP, YOUR WAY</span><span>STEP {String(currentStep + 1).padStart(2, '0')} <i /> 07</span></div><div className="planner-progress-track" role="progressbar" aria-label="Trip planning progress" aria-valuemin="1" aria-valuemax={steps.length} aria-valuenow={currentStep + 1}><div className="planner-progress-fill" style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }} /></div><nav className="planner-step-nav" aria-label="Planning steps">{steps.map((step, index) => <button key={step} type="button" className={`${index === currentStep ? 'is-active' : ''}${index < currentStep ? ' is-complete' : ''}`} aria-current={index === currentStep ? 'step' : undefined} onClick={() => index < currentStep && onStepChange(index)} disabled={index > currentStep}>{index < currentStep ? <PlannerIcon name="check" size={12} /> : <span>{String(index + 1).padStart(2, '0')}</span>}<span className="step-nav-label">{step}</span></button>)}</nav></div></header>
}

function StepIntro({ kicker, title, description }) {
  return <div className="planner-step-intro"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{description}</p></div>
}

function DestinationStep({ destinations, setDestinations, error }) {
  const [query, setQuery] = useState('')
  const [inputError, setInputError] = useState('')
  const addDestination = (value) => {
    const cleaned = value.trim().replace(/,$/, '')
    if (!cleaned) return
    if (destinations.some((place) => place.toLowerCase() === cleaned.toLowerCase())) {
      setInputError(`${cleaned} is already on your trip.`)
      return
    }
    setDestinations([...destinations, cleaned])
    setQuery('')
    setInputError('')
  }
  const removeDestination = (place) => setDestinations(destinations.filter((item) => item !== place))
  const filtered = suggestions.filter((suggestion) => !destinations.includes(`${suggestion.name}, ${suggestion.country}`))

  return <>
    <StepIntro kicker="FIRST, THE SOMEWHERE" title={<>Where would you<br /><em>like to wander?</em></>} description="Choose one place or stitch a few together. We’ll help you find a lovely way between them." />
    <div className="planner-field-block"><label className="planner-label" htmlFor="destination-input">Add a destination <span>City, region, or country</span></label><div className={`destination-entry${error || inputError ? ' has-error' : ''}`}><PlannerIcon name="pin" size={20} /><input id="destination-input" value={query} onChange={(event) => { setQuery(event.target.value); setInputError('') }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addDestination(query) } }} placeholder="Try Kyoto, Japan" aria-describedby={error || inputError ? 'destination-error' : undefined} /><button type="button" onClick={() => addDestination(query)} aria-label="Add destination"><PlannerIcon name="plus" size={19} /></button></div>{(error || inputError) && <p className="field-error" id="destination-error">{inputError || error}</p>}</div>
    {destinations.length > 0 && <div className="selected-destinations"><span className="planner-label">YOUR ROUTE <span>{destinations.length} {destinations.length === 1 ? 'stop' : 'stops'}</span></span><div className="destination-chips">{destinations.map((place, index) => <span className="destination-chip" key={place}><span className="chip-index">0{index + 1}</span>{place}<button type="button" onClick={() => removeDestination(place)} aria-label={`Remove ${place}`}><PlannerIcon name="close" size={14} /></button></span>)}</div></div>}
    <div className="suggestions-block"><div className="suggestions-heading"><span className="planner-label">A FEW PLACES TO SPARK AN IDEA</span><span>Popular right now</span></div><div className="suggestion-grid">{filtered.slice(0, 4).map((item) => <button className="suggestion-card" type="button" key={item.name} onClick={() => addDestination(`${item.name}, ${item.country}`)}><img src={item.image} alt="" loading="lazy" /><span><strong>{item.name}</strong><small>{item.country}</small></span><i><PlannerIcon name="plus" size={15} /></i></button>)}</div></div>
    <div className="planner-hint"><PlannerIcon name="spark" size={17} /><span>Travelling through more than one place? Add stops in the order you’d like to visit.</span></div>
  </>
}

function DatesStep({ form, update, errors }) {
  return <><StepIntro kicker="WHEN THE DAYDREAM HAPPENS" title={<>When are you<br /><em>heading out?</em></>} description="A rough idea is just fine. Pick your dates and we’ll shape a trip around the time you have." /><div className="date-fields"><div className={`planner-input-wrap${errors.startDate ? ' has-error' : ''}`}><span className="planner-label" id="start-date-label">Departure <small>Start date</small></span><CalendarDateInput id="start-date" label="Departure date" value={form.startDate} min={today} onChange={(value) => update('startDate', value)} error={errors.startDate} />{errors.startDate && <small className="field-error" role="alert">{errors.startDate}</small>}</div><span className="date-connector" aria-hidden="true">to</span><div className={`planner-input-wrap${errors.endDate ? ' has-error' : ''}`}><span className="planner-label" id="end-date-label">Return <small>Last day</small></span><CalendarDateInput id="end-date" label="Return date" value={form.endDate} min={form.startDate || today} onChange={(value) => update('endDate', value)} error={errors.endDate} />{errors.endDate && <small className="field-error" role="alert">{errors.endDate}</small>}</div></div><div className="planner-hint"><PlannerIcon name="spark" size={17} /><span>Not sure yet? Choose your best guess. You can change your dates later.</span></div></>
}

function Counter({ label, description, value, onChange, min, max, icon }) {
  return <div className="traveller-counter"><span className="counter-icon"><PlannerIcon name={icon} size={21} /></span><span className="counter-copy"><strong>{label}</strong><small>{description}</small></span><div className="counter-controls"><button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button><output aria-live="polite">{value}</output><button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button></div></div>
}

function TravellersStep({ form, update }) {
  return <><StepIntro kicker="WHO’S COMING ALONG?" title={<>Make room for<br /><em>your people.</em></>} description="Just the headcount is perfect. We’ll keep the plan comfortable for everyone in your crew." /><div className="travellers-panel"><Counter label="Adults" description="Ages 13 or above" value={form.adults} min={1} max={12} icon="people" onChange={(value) => update('adults', value)} /><Counter label="Children" description="Ages 0 to 12" value={form.children} min={0} max={10} icon="spark" onChange={(value) => update('children', value)} /><div className="travellers-total"><span>TRAVELLING TOGETHER</span><strong>{form.adults + form.children} <small>{form.adults + form.children === 1 ? 'traveller' : 'travellers'}</small></strong></div></div><div className="planner-hint"><PlannerIcon name="people" size={17} /><span>We only need a headcount — no names or personal details.</span></div></>
}

function BudgetStep({ form, update }) {
  return <><StepIntro kicker="MAKE IT FEEL RIGHT FOR YOU" title={<>What’s your<br /><em>comfort zone?</em></>} description="Choose a travel style and currency. This helps us keep ideas in the right ballpark." /><div className="budget-currency-row"><span className="planner-label">YOUR CURRENCY <span>Used for sample estimates</span></span><label className="currency-select"><span className="sr-only">Currency</span><select value={form.currency} onChange={(event) => update('currency', event.target.value)}>{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select><PlannerIcon name="arrow" size={15} /></label></div><div className="budget-options">{budgetLevels.map((level, index) => <button type="button" key={level.id} className={`budget-option${form.budget === level.id ? ' is-selected' : ''}`} aria-pressed={form.budget === level.id} onClick={() => update('budget', level.id)}><span className="budget-option-top"><span className="budget-radio">{form.budget === level.id && <i />}</span><span className="budget-title">{level.title}</span>{form.budget === level.id && <PlannerIcon name="check" size={17} />}</span><span className="budget-note">{level.note}</span><span className="budget-amount">~{currencySymbols[form.currency]}{budgetAmounts[form.currency][index]}<small> / person / day</small></span></button>)}</div><p className="budget-disclaimer">These are broad planning ranges for illustration, not live prices or quotes.</p><div className="planner-hint"><PlannerIcon name="wallet" size={17} /><span>Pick the overall feel. We won’t assume exact prices or availability.</span></div></>
}

function InterestsStep({ form, update, errors }) {
  const toggle = (interest) => update('interests', form.interests.includes(interest) ? form.interests.filter((item) => item !== interest) : [...form.interests, interest])
  return <><StepIntro kicker="THE THINGS YOU LOVE" title={<>What makes a trip<br /><em>feel like yours?</em></>} description="Pick as many as you like. A mix of favourites makes for a more personal plan." /><div className="interest-grid">{interestOptions.map(([label, emoji]) => <button type="button" key={label} className={`interest-card${form.interests.includes(label) ? ' is-selected' : ''}`} aria-pressed={form.interests.includes(label)} onClick={() => toggle(label)}><span className="interest-emoji" aria-hidden="true">{emoji}</span><span>{label}</span><span className="interest-check"><PlannerIcon name="check" size={14} /></span></button>)}</div><p className={`selection-count${errors.interests ? ' selection-error' : ''}`} aria-live="polite">{errors.interests || (form.interests.length ? `${form.interests.length} ${form.interests.length === 1 ? 'interest' : 'interests'} picked` : 'Choose at least one to help us get a feel for your trip.')}</p></>
}

function PaceStep({ form, update }) {
  return <><StepIntro kicker="FIND YOUR RHYTHM" title={<>How do you like<br />to <em>spend a day?</em></>} description="There’s no wrong pace. Choose what sounds like your kind of holiday." /><div className="pace-options">{paces.map((pace) => <button type="button" key={pace.id} className={`pace-option${form.pace === pace.id ? ' is-selected' : ''}`} aria-pressed={form.pace === pace.id} onClick={() => update('pace', pace.id)}><span className={`pace-mark pace-mark--${pace.id}`}>{pace.mark}</span><span className="pace-copy"><strong>{pace.title}</strong><small>{pace.note}</small></span><span className="pace-radio">{form.pace === pace.id && <i />}</span></button>)}</div><div className="planner-hint"><PlannerIcon name="leaf" size={17} /><span>Your pace guides the shape of each day. You can always leave space for a happy detour.</span></div></>
}

function ReviewRow({ label, value, onEdit }) {
  return <div className="review-row"><div><span className="review-label">{label}</span><strong>{value}</strong></div><button type="button" onClick={onEdit}>Edit</button></div>
}

function ReviewStep({ form, onEdit }) {
  const duration = form.startDate && form.endDate ? Math.max(1, Math.round((new Date(`${form.endDate}T00:00:00`) - new Date(`${form.startDate}T00:00:00`)) / 86400000) + 1) : 0
  const budget = budgetLevels.find((level) => level.id === form.budget)
  const formattedDate = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set'
  return <><StepIntro kicker="A LITTLE LOOK BEFORE YOU GO" title={<>Your trip is<br /><em>taking shape.</em></>} description="Here’s the outline so far. Anything you’d like to change? Just hop back to that step." /><div className="review-card"><ReviewRow label="YOUR DESTINATIONS" value={form.destinations.join('  →  ')} onEdit={() => onEdit(0)} /><ReviewRow label="WHEN" value={`${formattedDate(form.startDate)} — ${formattedDate(form.endDate)}${duration ? ` · ${duration} days` : ''}`} onEdit={() => onEdit(1)} /><ReviewRow label="YOUR TRAVELLERS" value={`${form.adults} ${form.adults === 1 ? 'adult' : 'adults'}${form.children ? `, ${form.children} ${form.children === 1 ? 'child' : 'children'}` : ''}`} onEdit={() => onEdit(2)} /><ReviewRow label="BUDGET FEEL" value={`${budget.title} · ${form.currency}`} onEdit={() => onEdit(3)} /><ReviewRow label="THINGS YOU LOVE" value={form.interests.join(' · ')} onEdit={() => onEdit(4)} /><ReviewRow label="YOUR PACE" value={form.pace[0].toUpperCase() + form.pace.slice(1)} onEdit={() => onEdit(5)} /></div><p className="review-mock-note"><span className="disclosure-dot" /> Your preferences stay in this browser. Sample prices and travel ideas are not verified live.</p></>
}

function PlannerSidebar({ form, currentStep }) {
  const first = form.destinations[0] || 'Your next somewhere'
  return <aside className="planner-sidebar"><div className="sidebar-image"><img src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=760&q=80" alt="Mountain lake in the Swiss Alps" /><span className="sidebar-image-label"><PlannerIcon name="pin" size={15} /> A JOURNEY STARTS SOMEWHERE</span></div><div className="sidebar-copy"><span className="sidebar-kicker">A NOTE TO YOUR FUTURE SELF</span><h2>Good trips begin with a little <em>curiosity.</em></h2><p>We’ll use the details you share to shape a thoughtful starting point. The best moments are still yours to find.</p><div className="sidebar-route"><span className="route-indicator"><i /><i /></span><span><small>YOUR ROUTE SO FAR</small><strong>{first}{form.destinations.length > 1 ? ` + ${form.destinations.length - 1} more` : ''}</strong></span></div><div className="sidebar-steps"><span className="sidebar-step-count">0{currentStep + 1}</span><span>of 07 little steps</span><span className="sidebar-leaf">✳</span></div></div></aside>
}

function TripPlanner() {
  const plannerParams = new URLSearchParams(window.location.search)
  const [currentStep, setCurrentStep] = useState(() => plannerParams.get('step') === 'review' ? steps.length - 1 : 0)
  const [session, setSession] = useState(() => getSession())
  const editingId = plannerParams.get('edit')
  const existingTrip = editingId ? getTripById(editingId, session?.userId) || getTripById(editingId) : null
  const [form, setForm] = useState(() => existingTrip ? {
    destinations: existingTrip.destinations,
    startDate: existingTrip.startDate,
    endDate: existingTrip.endDate,
    adults: existingTrip.adults,
    children: existingTrip.children,
    budget: existingTrip.budget,
    currency: existingTrip.currency,
    interests: existingTrip.interests,
    pace: existingTrip.pace,
  } : { destinations: [], startDate: '', endDate: '', adults: 2, children: 0, budget: 'moderate', currency: 'MYR', interests: [], pace: 'balanced' })
  const [errors, setErrors] = useState({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const update = (field, value) => { setForm((previous) => ({ ...previous, [field]: value })); setErrors((previous) => ({ ...previous, [field]: '' })) }
  const validate = () => {
    const nextErrors = {}
    if (currentStep === 0 && form.destinations.length === 0) nextErrors.destinations = 'Add at least one destination or choose a suggestion.'
    if (currentStep === 1) {
      if (!form.startDate) nextErrors.startDate = 'Choose a departure date.'
      else if (form.startDate < today) nextErrors.startDate = 'Departure date must be today or later.'
      if (!form.endDate) nextErrors.endDate = 'Choose a return date.'
      else if (form.startDate && form.endDate <= form.startDate) nextErrors.endDate = 'Return date must be after your departure.'
    }
    if (currentStep === 4 && form.interests.length === 0) nextErrors.interests = 'Choose at least one interest to continue.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }
  const goNext = () => { if (validate()) setCurrentStep((step) => Math.min(steps.length - 1, step + 1)) }
  const goBack = () => { setErrors({}); setCurrentStep((step) => Math.max(0, step - 1)) }
  const submitTrip = async (activeSession = session) => {
    if (editingId && !activeSession) {
      const trip = getTripById(editingId)
      if (!trip || trip.saved) { setErrors({ submit: 'This trip is no longer available for guest editing.' }); return }
      const updated = updateTrip(editingId, {
        destinations: form.destinations,
        startDate: form.startDate,
        endDate: form.endDate,
        adults: form.adults,
        children: form.children,
        budget: form.budget,
        currency: form.currency,
        interests: form.interests,
        pace: form.pace,
      })
      navigateTo(`/itinerary/${updated.id}`)
      return
    }
    if (editingId && activeSession) {
      try {
        const trip = getTripById(editingId, activeSession.userId) || getTripById(editingId)
        const updatedLocalTrip = {
          ...trip,
          destinations: form.destinations,
          startDate: form.startDate,
          endDate: form.endDate,
          adults: form.adults,
          children: form.children,
          budget: form.budget,
          currency: form.currency,
          interests: form.interests,
          pace: form.pace,
        }
        if (!trip) throw new Error('Trip details are not available. Return to My Trips and try again.')
        if (!trip.saved) {
          const updated = updateTrip(editingId, updatedLocalTrip, trip.ownerId || null)
          navigateTo(`/itinerary/${updated.id}`)
          return
        }
        const updated = await updateUserTrip(activeSession.userId, updatedLocalTrip)
        navigateTo(`/itinerary/${updated.id}`)
      } catch (error) { setErrors({ submit: error.message }) }
      return
    }
    if (!activeSession && getTrips().some((trip) => !trip.saved)) {
      setAuthModalOpen(true)
      return
    }
    setIsGenerating(true)
    setErrors({})
    try {
      const generated = await generateAiItinerary({
        destination: form.destinations.join(' · '),
        startDate: form.startDate,
        endDate: form.endDate,
        currency: form.currency,
        budgetLevel: form.budget,
        preferences: {
          adults: form.adults,
          children: form.children,
          interests: form.interests,
          pace: form.pace,
        },
      })
      const trip = storeUnsavedTrip(generated, activeSession?.userId)
      navigateTo(`/itinerary/${trip.id}`)
    } catch (error) {
      setErrors({ submit: error.message || 'AI itinerary generation could not be completed.' })
    } finally {
      setIsGenerating(false)
    }
  }

  const stepContent = [
    <DestinationStep key="destination" destinations={form.destinations} setDestinations={(destinations) => update('destinations', destinations)} error={errors.destinations} />,
    <DatesStep key="dates" form={form} update={update} errors={errors} />,
    <TravellersStep key="travellers" form={form} update={update} />,
    <BudgetStep key="budget" form={form} update={update} />,
    <InterestsStep key="interests" form={form} update={update} errors={errors} />,
    <PaceStep key="pace" form={form} update={update} />,
    <ReviewStep key="review" form={form} onEdit={(step) => setCurrentStep(step)} />,
  ]

  return <div className="trip-planner-page"><PlannerHeader currentStep={currentStep} onStepChange={(step) => { setErrors({}); setCurrentStep(step) }} /><main className="planner-layout"><section className="planner-form-column"><form onSubmit={(event) => { event.preventDefault(); if (currentStep < steps.length - 1) goNext(); else submitTrip() }} noValidate><div className="planner-step-content" key={currentStep}>{stepContent[currentStep]}</div>{errors.submit && <p className="field-error" role="alert">{errors.submit}</p>}<div className="planner-form-footer"><button className="planner-back-button" type="button" onClick={currentStep === 0 ? () => { window.location.href = '/' } : goBack}><PlannerIcon name="back" size={17} />{currentStep === 0 ? 'Back to home' : 'Back'}</button>{currentStep < steps.length - 1 ? <button className="planner-continue-button" type="submit">Continue <PlannerIcon name="arrow" size={17} /></button> : <button className="planner-continue-button planner-generate-button" type="submit" disabled={isGenerating}><PlannerIcon name="spark" size={18} />{isGenerating ? 'Planning your trip…' : 'Generate My Trip'}</button>}</div></form></section><PlannerSidebar form={form} currentStep={currentStep} /></main><footer className="planner-bottom"><span>TripWise AI <i /> A little planning goes a long way.</span><span><PlannerIcon name="spark" size={13} /> AI-assisted planning</span></footer>{authModalOpen && <GuestAuthModal title="Sign in to keep planning" onClose={() => setAuthModalOpen(false)} onAuthenticated={(authenticatedSession) => { setSession(authenticatedSession); setAuthModalOpen(false); void submitTrip(authenticatedSession) }} />}</div>
}

export default TripPlanner
