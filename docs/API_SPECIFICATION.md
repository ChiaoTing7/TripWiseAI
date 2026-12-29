# Proposed API Specification

## Status and conventions

This API uses JSON over REST under `/api/v1`. Authentication and persisted trip endpoints are implemented with the Node.js/Express backend and MySQL. Itinerary generation remains a mock/proposed contract. Generated itinerary responses identify `mock` provenance. Dates use ISO `YYYY-MM-DD`; duration is integer days. Unknown values are omitted or `null`, not invented.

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

## Persisted trip endpoints

These endpoints require `Authorization: Bearer <accessToken>` and scope every operation to the authenticated user. Trip IDs are decimal strings in JSON responses. Dates use `YYYY-MM-DD`.

### `POST /api/v1/trips`

Create a saved trip. `startDate` and `endDate` are required; `endDate` must not precede `startDate`. `destination.mode` is `specified` or `ideas`. A specified trip requires one or more `destinations`.

```json
{
  "name": "Japan spring trip",
  "destination": { "mode": "specified" },
  "destinations": [
    { "name": "Kyoto", "region": "Japan" },
    { "name": "Nara", "region": "Japan" }
  ],
  "startDate": "2027-05-10",
  "endDate": "2027-05-14",
  "adults": 2,
  "children": 0,
  "budgetLevel": "moderate",
  "currency": "MYR",
  "pace": "balanced",
  "interests": ["culture", "food"],
  "constraints": {
    "accessibility": [], "dietary": [], "mustDo": [], "avoid": []
  }
}
```

Returns `201 Created` with `{ "data": { "trip": Trip } }`. New trips start with `status: "saved"`.

### `GET /api/v1/trips`

List the authenticated user’s trips. Returns `200 OK` with `{ "data": { "trips": [Trip] } }`.

### `GET /api/v1/trips/{tripId}`

Return one owned trip as `{ "data": { "trip": Trip } }`. Returns `404 NOT_FOUND` for missing trips and trips belonging to another user.

### `PUT /api/v1/trips/{tripId}`

Update an owned trip. Fields may be supplied selectively; omitted fields retain their existing values. Destination, interest, and constraint arrays are replaced only when supplied. The wire status values are lowercase `saved` and `confirmed` (display labels: Saved and Confirmed); no other trip status is valid. New trips default to `saved`; either status can be changed to the other, and edits without a `status` field preserve the current status. Both statuses remain editable. Existing records with legacy `upcoming` or `completed` values are exposed as `confirmed` for compatibility. Returns `200 OK` with the updated trip, or `404 NOT_FOUND` when the trip is not owned by the caller.

### `PATCH /api/v1/trips/{tripId}/status`

Change only the status of an owned trip. The JSON body must be `{ "status": "saved" }` or `{ "status": "confirmed" }`. Both directions are allowed; both statuses remain editable. Returns `200 OK` with the updated trip.

### `DELETE /api/v1/trips/{tripId}`

Delete an owned trip. The database foreign-key cascade removes its destinations, interests, constraints, itinerary days, and activities. Returns `204 No Content`, or `404 NOT_FOUND` when the trip is not owned by the caller.

Validation failures return `400` with an `error` object. Unexpected failures return a safe `500` response without stack details.

### `Trip` response shape

Trip responses include `id`, `name`, `destination`, `destinations`, `startDate`, `endDate`, `adults`, `children`, `travellers`, `budgetLevel`, `currency`, `pace`, `status`, `interests`, `constraints`, `createdAt`, and `updatedAt`.

## Activity endpoints

All activity endpoints require authentication and verify ownership through the parent trip. An activity’s date is the date of its `itinerary_days` row. Creating an activity with a `date` or `dayNumber` creates that trip day if it does not already exist; `itineraryDayId` may instead reference an existing day in the same trip. Activity costs use the parent trip’s currency; clients must not send an activity currency.

### `POST /api/v1/trips/{tripId}/activities`

Create an activity. `title` and one of `date`, `dayNumber`, or `itineraryDayId` are required. Example:

```json
{
  "date": "2027-05-10",
  "title": "Visit Kiyomizu-dera",
  "description": "Explore the temple and surrounding streets.",
  "category": "culture",
  "location": "Kyoto, Japan",
  "startTime": "09:30",
  "durationMinutes": 120,
  "estimatedCost": 8.50,
  "transportMode": "walk",
  "transportDurationMinutes": 20,
  "transportEstimatedCost": 0
}
```

Returns `201 Created` with `{ "data": { "activity": Activity } }`. `sortOrder` defaults to the next position for that trip day.

### `GET /api/v1/trips/{tripId}/activities`

List the trip’s activities in day and sort order. Returns `200 OK` with `{ "data": { "activities": [Activity] } }`.

### `GET /api/v1/trips/{tripId}/activities/{activityId}`

Retrieve one activity belonging to the trip. Returns `404 NOT_FOUND` if the trip or activity is unavailable to the caller.

### `PATCH /api/v1/trips/{tripId}/activities/{activityId}`

Update only supplied fields. Optional nullable schema fields may be set to `null`; omitted fields are preserved. `date`, `dayNumber`, or `itineraryDayId` can move the activity to another day within the trip. Returns `200 OK` with the updated activity.

### `DELETE /api/v1/trips/{tripId}/activities/{activityId}`

Delete the owned activity and return `204 No Content`. Deleting a trip continues to cascade through its itinerary days and activities.

### `Activity` response shape

Activity responses include `id`, `tripId`, `itineraryDayId`, `dayNumber`, `date`, `title`, `description`, `category`, `location`, `startTime`, `durationMinutes`, `estimatedCost`, `imageUrl`, `reason`, `provenance`, `transportMode`, `transportDurationMinutes`, `transportEstimatedCost`, `sortOrder`, and `currency` (inherited from the trip).

## Error codes

- `INVALID_TRIP_REQUEST`: malformed request or required input missing.
- `UNSUPPORTED_DESTINATION`: mock data does not support request.
- `NO_MATCHING_ACTIVITIES`: no suitable mock activities; broaden preferences.
- `PLANNING_UNAVAILABLE`: recoverable orchestration/tool failure.
- `INTERNAL_ERROR`: unexpected failure; return safe message and request ID.

## Behavior requirements

Validate input/output schemas; never return stack traces or secrets; preserve request ID for itinerary generation; return mock provenance at response and relevant item level; do not imply mock times, prices, hours, or availability are verified. Persisted trip endpoints require authentication and enforce per-user ownership.

## Open decisions

Rate limiting, deployment host, API versioning beyond `/api/v1`, and live itinerary providers remain open decisions.
