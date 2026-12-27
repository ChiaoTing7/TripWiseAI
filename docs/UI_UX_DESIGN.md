# UI/UX Design Guidelines

## Product feel

Build a modern, clean, travel-focused interface that feels inspiring and practical. Use selective destination imagery, calm whitespace, clear hierarchy, and friendly direct language. Keep planning controls task-focused.

## Shared guidance

- **Layout:** Responsive, content-first; single-column forms on narrow screens and readable results grids on wide screens.
- **Typography:** Legible sans-serif system with clear heading levels and comfortable body line height. Final font remains open.
- **Colour:** Small accessible palette with clear primary action, neutral surfaces, and restrained travel-inspired accents. Tokens remain open.
- **Imagery:** Use properly licensed or locally provided images. Imagery must not compete with form or itinerary content.
- **Components:** Consistent buttons, fields, chips, cards, alerts, badges, and navigation.
- **Accessibility:** Semantic headings, explicit labels, keyboard support, visible focus, sufficient contrast, descriptive links, and status announcements.
- **Responsive behavior:** Keep primary actions reachable, prevent overflow, and stack itinerary details naturally on small screens.
- **Trust:** Label simulated recommendations near the content. Do not imply live availability, precise current prices, or verified operating hours.

## Page descriptions

### 1. Landing Page

**Purpose:** Explain value and invite the user to begin. Suggested sections: header with wordmark and planning action; hero headline, supporting sentence, and “Plan a trip” button; short how-it-works sequence; example itinerary/destination cards labelled mock; trust note that recommendations are not booking data; simple footer. Include mobile navigation and image fallback states.

### 2. Trip Planner

**Purpose:** Gather enough information without overwhelming the traveller. Include a heading, destination field and optional “I need ideas” mode, dates/duration, traveller count, interest choices, pace control, optional preferences/constraints, generate action, and mock-data note. Group related fields, show required markers and inline validation, retain inputs on errors, prevent duplicate submissions, and show progress text. Optional fields should not look mandatory.

### 3. Itinerary Results

**Purpose:** Make the generated plan easy to scan, assess, and revise. Include a summary of destination/dates/travellers/preferences, prominent mock-data notice, day sections with ordered activity cards, available time/duration/description/category, and a relevance reason where supported. Surface assumptions and provide edit/regenerate actions. On mobile, keep day sections compact and readable. Avoid maps/live-availability affordances until data and behavior are confirmed.

### Future: Dashboard

Potential saved/recent trip list, empty state, and reopen action. Depends on persistence and authentication decisions.

### Future: Settings / Profile

Potential preference and account controls. Depends on identity, privacy, and storage decisions.

## Content and microcopy

Use plain language and concrete labels. Explain why optional preferences help. Prefer “Suggested plan” over wording that implies guarantees. Pair uncertainty with a useful next step, such as editing dates or checking details with a provider when live integrations exist.

## Open design decisions

Brand mark, colour tokens, font, image source, icon set, and responsive breakpoints remain open. Select free resources where practical and meet accessibility needs.
