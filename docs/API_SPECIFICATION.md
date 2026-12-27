# Proposed API Specification

## Status and conventions

This is a logical contract, not a commitment to a backend framework, transport, or host. MVP may use these shapes in an in-process mock service. If exposed over HTTP later, examples assume JSON and `/api/v1`. Responses identify `mock` provenance during the initial phase. Dates use ISO `YYYY-MM-DD`; duration is integer days. Unknown values are omitted or `null`, not invented.

## Data models

### `TripRequest`

```json
{
  "destination": { "mode": "specified", "query": "Kyoto, Japan" },
  "startDate": "2026-10-10",
  "endDate": "2026-10-14",
  "durationDays": 5,
  "travellers": 2,
  "interests": ["food", "culture"],
  "pace": "balanced",
  "constraints": {
    "budgetLevel": "moderate",
    "accessibility": [], "dietary": [], "mustDo": [], "avoid": []
  }
}
```

`destination.mode` is `specified` or `ideas`. In `ideas` mode, `query` may be absent. Dates and duration are individually optional; exact validation rules need product confirmation. `pace` is `relaxed`, `balanced`, or `packed`.

### `Itinerary` (abbreviated example)

```json
{
  "id": "mock-itinerary-001",
  "requestId": "req-example-001",
  "destination": { "name": "Kyoto", "region": "Japan" },
  "startDate": "2026-10-10", "endDate": "2026-10-14",
  "durationDays": 5, "travellers": 2,
  "days": [{
    "dayNumber": 1, "date": "2026-10-10",
    "title": "Arrival and neighbourhood walk",
    "activities": [{
      "id": "activity-001", "title": "Explore a central neighbourhood",
      "description": "A relaxed orientation walk with time to settle in.",
      "category": "culture", "startTime": "15:00",
      "durationMinutes": 90,
      "reason": "Matches the requested balanced pace and culture interest.",
      "provenance": "mock"
    }]
  }],
  "assumptions": [], "provenance": "mock",
  "disclaimer": "Simulated recommendations; details are not verified live.",
  "createdAt": "2026-01-01T12:00:00Z"
}
```

## Endpoints

### `POST /api/v1/itineraries:generate`

Generate a plan from a `TripRequest`.

**Success: `200 OK`**

```json
{
  "requestId": "req-example-001", "status": "completed", "provenance": "mock",
  "itinerary": { "id": "mock-itinerary-001", "days": [], "assumptions": [], "provenance": "mock" }
}
```

**Validation error: `400 Bad Request`**

```json
{
  "error": {
    "code": "INVALID_TRIP_REQUEST",
    "message": "Add a destination or choose destination ideas.",
    "fieldErrors": { "destination": "A destination is required in specified mode." },
    "requestId": "req-example-001"
  }
}
```

**Planning failure: `502` for HTTP or typed service error for local mock**

```json
{
  "error": {
    "code": "PLANNING_UNAVAILABLE",
    "message": "The sample planner could not complete this request. Try again or edit your trip.",
    "requestId": "req-example-001", "retryable": true
  }
}
```

### `GET /api/v1/itineraries/{itineraryId}` — future / persistence-dependent

Retrieve a stored itinerary. Not needed for a stateless mock MVP. Requires confirmed persistence and access control. Proposed response: `200 OK` with `Itinerary`; `404 NOT_FOUND` if unavailable.

### `DELETE /api/v1/itineraries/{itineraryId}` — future / persistence-dependent

Delete a saved itinerary. Excluded from MVP until saved trips, identity, and deletion semantics are confirmed. Proposed response: `204 No Content`.

## Error codes

- `INVALID_TRIP_REQUEST`: malformed request or required input missing.
- `UNSUPPORTED_DESTINATION`: mock data does not support request.
- `NO_MATCHING_ACTIVITIES`: no suitable mock activities; broaden preferences.
- `PLANNING_UNAVAILABLE`: recoverable orchestration/tool failure.
- `INTERNAL_ERROR`: unexpected failure; return safe message and request ID.

## Behavior requirements

Validate input/output schemas; never return stack traces or secrets; preserve request ID; return mock provenance at response and relevant item level; do not imply mock times, prices, hours, or availability are verified. Keep persistence endpoints out of MVP until separately decided.

## Open decisions

HTTP framework, host, authentication, rate limiting, persistence, versioning, and live providers remain unconfirmed. Confirm choices before treating this proposal as a deployed API contract.
