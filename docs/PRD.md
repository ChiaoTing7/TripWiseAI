# Product Requirements Document

## Overview

**Product:** TripWise AI. **Purpose:** Help general travellers turn preferences and constraints into a personalised itinerary. **Frontend direction:** React + JavaScript. **MVP information strategy:** Mock data and simulated agent tools; real travel APIs may come later. **Design:** Modern, clean, travel-focused. **Budget:** Prefer free tools and services; avoid paid services where practical.

## Problem and opportunity

Planning requires combining destination ideas, dates, interests, pacing, and constraints across sources. TripWise AI reduces that effort by gathering requirements in one place and presenting a coherent day-by-day starting plan. The MVP validates the experience before committing to live data providers or infrastructure.

## Goals

- Let travellers describe a trip with a guided, approachable form.
- Generate an itinerary reflecting dates, interests, pace, and budget range when provided.
- Present the itinerary in an organised, scannable results view.
- Use an AI Agent workflow whose tools and responses are simulated initially.
- Keep boundaries clear so mock tools can later be replaced by real integrations.

## Non-goals for MVP

- Booking flights, lodging, tickets, or transport.
- Guaranteed live prices, opening hours, availability, or current travel advisories.
- Accounts, saved-trip synchronisation, or persistent Dashboard.
- Payments, social features, or collaborative editing.
- Commitment to a backend framework, database, hosting platform, or AI provider.

## Audience and primary use case

**Audience:** General travellers, including people who know a destination and people seeking suggestions. The interface should not assume expert planning knowledge.

**Primary use case:** A traveller visits the Landing Page, enters destination (or asks for suggestions), dates or duration, party details, interests, pace, and optional constraints, then reviews a generated itinerary and revises the request if needed.

## MVP pages and requirements

### Landing Page
- Communicate the value of personalised AI-assisted trip planning.
- Provide a primary action to start planning.
- State that MVP recommendations use simulated/mock information and are not live booking or availability data.

### Trip Planner
- Collect destination or destination-discovery intent, dates or duration, traveller count, interests, pace, and optional budget/constraints.
- Support required-field validation and understandable error messages.
- Show clear loading/progress while the simulated agent works.

### Itinerary Results
- Present a trip summary and itinerary grouped by day.
- Show activity title, description, approximate time/duration when available, and mock-source/status indicators.
- Surface assumptions and gaps rather than fabricated certainty.
- Offer a path back to revise and regenerate.

### Future pages
- **Dashboard:** Saved/recent trips, subject to confirmed account and persistence design.
- **Settings / Profile:** Traveller preferences and account controls, subject to confirmed identity and data handling design.

## Functional requirements

1. Users can move Landing Page → Trip Planner → Itinerary Results.
2. The planner captures structured inputs and preserves them for results and revision.
3. An agent orchestration layer interprets the request, selects eligible tools, gathers mock context, and produces a structured itinerary.
4. Tool calls and outputs use bounded schemas and errors; the UI receives a stable shape regardless of mock or future adapter.
5. The UI distinguishes mock output from verified/live information.
6. Users can return to edit with prior input available.

## Quality requirements

- Responsive layouts for desktop and mobile.
- Accessible labels, keyboard-operable controls, visible focus, and readable contrast.
- Useful empty, loading, success, and failure states.
- Initial development independent of paid APIs/services.
- Avoid storing sensitive personal data; collect only trip details needed for planning.

## Success measures (initial hypotheses)

- A first-time user can submit a request without assistance.
- Users can quickly identify destination, dates/duration, and day-by-day plan.
- Users qualitatively find results relevant to stated interests and pace.
- Mock tool failures produce a recoverable experience.

Quantitative targets and measurement method need confirmation before release.

## Assumptions and decisions to confirm

| Item | Working position | Status |
|---|---|---|
| Frontend | React + JavaScript | Project direction |
| MVP data | Mock fixtures and simulated tools | Project decision |
| Backend/API host | None selected; API described conceptually | Confirm before implementation |
| Database/persistence | None selected; MVP may use transient client state | Confirm, especially before Dashboard |
| AI provider/model | None selected; allow adapter replacement | Confirm before live integration |
| Authentication | Out of MVP scope | Revisit if accounts enter scope |
| Travel data | Mock adapters first | Confirm providers, licensing, freshness, cost later |
| Date/budget defaults | Ask or disclose assumptions | Confirm product rules |
