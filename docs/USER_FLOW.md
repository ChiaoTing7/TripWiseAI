# User Flows and Journeys

## Scope

This document covers the MVP Landing Page, Trip Planner, and Itinerary Results. Dashboard and Settings / Profile are future journeys dependent on account and persistence decisions.

## Primary journey: plan a trip

1. **Discover:** Traveller sees the product promise, a concise explanation, and mock-data note on the Landing Page.
2. **Start:** Selects “Plan a trip” and enters the Trip Planner.
3. **Describe:** Provides destination or destination-inspiration intent, dates or duration, party size, interests, pace, and optional budget/constraints.
4. **Validate:** Form checks required fields and shows specific inline guidance. Traveller corrects missing/invalid values.
5. **Generate:** Submit shows progress. Agent normalises the request, identifies gaps, and calls relevant simulated tools (see `AGENT_WORKFLOW.md`).
6. **Review:** Itinerary Results shows the trip summary and day-by-day plan, labelled as mock/simulated.
7. **Revise:** Traveller edits the request, returns to the planner with values retained, and generates again.

## Flow outline

```text
Landing Page -> Plan a trip -> Trip Planner
  -> invalid: inline guidance -> Trip Planner
  -> valid: progress -> Agent orchestration + mock tools
      -> success: Itinerary Results
      -> recoverable error: explain + retry/edit
Itinerary Results -> Edit trip (prefilled) or Start over
```

## Planner input guidance

- **Destination:** Place, region, or “help me choose” intent. If discovery is unsupported by fixtures, explain the limit and offer sample suggestions.
- **Dates or duration:** At least one should be supplied for a dated itinerary. If omitted, ask or generate a clearly labelled flexible outline according to a product rule still to be confirmed.
- **Travellers:** Collect a count; avoid names or identifying details.
- **Interests:** Multi-select or free text, with examples such as food, culture, outdoors, and family activities.
- **Pace:** Relaxed, balanced, or packed, described in plain language.
- **Optional constraints:** Budget range, accessibility needs, dietary preferences, transport preferences, must-do/avoid notes. Treat these as preferences, not verified guarantees.

## Alternate journeys and states

### Destination ideas
Traveller supplies broad preferences and trip length. Show a small mock candidate set or ask for clarification. Label suggestions simulated; do not claim current safety or entry guidance.

### Request cannot be satisfied
Show a plain-language reason, such as incomplete dates or no matching mock data. Preserve values and offer edit/retry. Never show a blank results page.

### Mock tool failure
Return a typed failure. Explain that simulated planning could not finish, preserve inputs, and offer retry/edit. Hide internal stack traces/tool details.

### User changes their mind
Provide a clear edit or start-over path. Preserve inputs while navigating; only confirm clearing if meaningful unsaved data would be lost.

## Future journeys

- **Dashboard:** View, reopen, rename, or delete saved plans after account, storage, ownership, and retention choices are made.
- **Settings / Profile:** Manage defaults and account settings after identity and data-handling decisions.

## Journey acceptance checks

- Actions and navigation are understandable to new users.
- Validation identifies the field and correction.
- Progress, success, and errors are visible and accessible.
- Mock output is never presented as live booking, price, or verified fact.
- Revision preserves the request.
