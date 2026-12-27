# System Architecture

## Status

This is a proposed logical architecture, not a selection of backend framework, database, hosting platform, or AI provider. Confirmed direction: React + JavaScript frontend and mock-first planning behavior.

## Logical components

```text
React UI: Landing Page / Trip Planner / Itinerary Results
             |
             v
Client planning service (stable request/result contract)
             |
             v
Agent orchestration boundary
 validate -> normalise -> select tools -> retrieve -> compose -> check
             |
             +--> Tool registry
             |      +--> Mock destination adapter -> fixture data
             |      +--> Mock activity adapter -> fixture data
             |      +--> Schedule and constraint logic
             v
Itinerary domain model -> Results UI
```

For the initial prototype, planning service and orchestration may be local frontend modules. If a server is introduced, expose the same contract through an API. The UI should not need to know which implementation is active.

## Responsibilities

- **React pages:** Render navigation, form, progress, itinerary, and errors; keep presentation separate from tool details.
- **Trip request model:** Defines validated traveller input and optional constraints.
- **Planning service:** Gives UI one plan-generation operation and stable success/error shape.
- **Agent orchestrator:** Coordinates validation, gap handling, tool choice, retrieval, composition, and output checks.
- **Tool adapters:** Implement destination/activity lookup behind interfaces; mock adapters use fixtures and declare provenance.
- **Itinerary model:** Stable day/activity structures consumed by results page.
- **Fixture set:** Curated sample destinations and activities for deterministic demonstrations.

## Data flow

1. User submits planner values.
2. Client validates basic requirements and passes `TripRequest` to planning service.
3. Orchestrator validates/normalises, selects tools, and calls mock adapters.
4. Tool outputs are combined into a structured itinerary and checked.
5. Service returns itinerary or typed error.
6. UI renders mock provenance and retains values for revision.

## Modularity and evolution

Keep planning, orchestration, and tool interfaces independent of providers. Separate fixture content from rules. Add real data adapters only after source, licensing, freshness, cost, and failure behavior are understood. Add a backend when persistence, secret management, provider calls, or accounts justify it. Add storage/auth for Dashboard/Profile only after ownership, retention, privacy, and account decisions.

## Cross-cutting requirements

Explicit provenance; schema validation at boundaries; safe error mapping; accessible loading/error announcements; minimal personal data; no protected provider credentials in browser code if a future integration requires them.

## Open decisions

Backend/runtime, database, hosting, authentication, persistence, AI provider, travel-data providers, observability, and deployment are not selected. React + JavaScript and mock-first MVP are current directions; other technology choices need confirmation.
