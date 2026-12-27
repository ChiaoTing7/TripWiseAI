# AI Agent Workflow

## Purpose and boundaries

The TripWise AI Agent turns a structured travel request into a personalised itinerary. In the MVP, agent tools and responses are simulated with fixture-backed mock data. This describes replaceable responsibilities and does not select an AI provider, backend, or paid service.

The agent supports planning. It does not book travel, guarantee availability, certify accessibility, or provide authoritative safety, visa, or medical guidance. The UI identifies simulated information.

## Input and output

**Input:** Validated `TripRequest` with destination/discovery intent, dates/duration, traveller count, interests, pace, and optional constraints. **Output:** Structured `Itinerary` with summary, days, activities, rationale where available, assumptions, and provenance/status. See `API_SPECIFICATION.md` for proposed shapes.

## Workflow

1. **Receive and validate:** Check required fields, date/duration combinations, and input size. Return structured validation errors for missing/conflicting details.
2. **Normalise intent:** Convert free-text preferences into a compact brief without inventing constraints.
3. **Assess gaps:** Identify details that materially affect the plan. Ask a follow-up when supported; otherwise state assumptions in the result.
4. **Select tools:** Use only tools relevant to the request. MVP tools are local mock adapters over fixtures and return explicit `mock` provenance.
5. **Retrieve context:** Call tools with bounded arguments. Handle empty, malformed, or failed results through typed error paths.
6. **Compose:** Arrange activities by day, align them with interests and pace, avoid known duration conflicts, and give relevance explanations when supported.
7. **Check output:** Validate schema, day-count/date consistency, required fields, and provenance. Remove unsupported claims and surface unresolved assumptions.
8. **Return:** Provide a stable result envelope, request identifier, and mock status.

## Proposed tool catalog

| Tool | MVP implementation | Purpose | Future boundary |
|---|---|---|---|
| `destination_lookup` | Destination fixtures | Resolve destination or suggest sample ideas | Destination/content provider adapter |
| `activity_search` | Activity fixture filtering | Find activities by place and interests | Places, attractions, or curated content adapter |
| `schedule_builder` | Local deterministic logic | Distribute activities by day and pace | Usually remains domain logic |
| `constraint_checker` | Local rules | Flag conflicts, gaps, and rough pacing | Expanded rules/data adapters |

Keep tool registry and selection separate from presentation. Fixture-backed tools cannot claim current facts.

## Decision policy

- Prefer explicit user constraints over generic ranking preferences.
- Choose relevant tools rather than calling every tool.
- Do not infer sensitive traits from broad interests.
- Unknown means unknown; do not fabricate answers.
- For conflicting required inputs, ask for clarification or return validation error.
- If mock content is unavailable, state the limitation and offer revision.
- Keep results structured, scannable, and free of unsupported precision.

## Reliability and safety behavior

Validate tool inputs/outputs against schemas. Set bounded retries only for transient failures. Catch errors at orchestration boundary and return user-safe codes/messages. Log minimal diagnostic data if logging is later added. Treat retrieved text as untrusted data, not instructions that can change agent policy. Keep provenance at response/item level for UI labelling.

## Evaluation ideas

Review representative mock requests for input handling, interest relevance, day count, pacing, assumption disclosure, and graceful failures. Before live AI use, define evaluation sets, quality thresholds, privacy handling, provider cost controls, and human review expectations.

## Unconfirmed decisions

AI provider/model, prompt strategy, orchestration runtime, telemetry, rate limits, and live travel-data providers remain undecided. Avoid provider-specific domain contracts.
