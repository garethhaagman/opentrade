# Versioning, experimental endpoints, and deprecation

## Major versioning

Use URL-based major versioning:

```http
https://api.opentrade.app/v1/strategies
https://api.opentrade.app/v2/strategies
```

| Change | Version impact |
| --- | --- |
| Add endpoint | None (always safe) |
| Add optional request field | None (always safe) |
| Add response field | None (clients must tolerate unknown fields) |
| Fix backward-compatible bug | None |
| Remove or rename a field | **Major** |
| Change a field's type | **Major** |
| Change which fields are required | **Major** |
| Change response structure | **Major** |

Version the API **contract**, not individual endpoints: all `/v1` endpoints move together.

Given there is one consumer family (this repo's own web/mobile apps and research stack, all upgraded together), major-version churn should be rare in practice; the discipline still matters because a half-upgraded deployment (old mobile app build talking to a new API) is a realistic failure mode to design against.

## Experimental and beta endpoints

New functionality (most importantly: new broker integrations, new AI signal-search endpoints) ships without committing to a permanent contract:

| Stage | Convention | Stability |
| --- | --- | --- |
| Stable | `/v1/strategies` | Guaranteed contract |
| Beta | `/v1/beta/strategies` | May change before stabilizing |
| Experimental | `/v1/experimental/strategies` | No stability guarantee |
| Deprecated | Existing route | Scheduled removal |

Rules:

- Stable functionality must never silently change.
- Experimental functionality must be explicitly opted into.
- Promote successful experiments into the stable contract once ready; don't leave them in beta indefinitely.

## Deprecation lifecycle

```text
announce → deprecated (dual-run) → sunset-warning → removed
```

Given the single-consumer reality here, the multi-month minimums from larger multi-tenant APIs can be compressed, but never skipped outright: a deprecation always gets at least one full deploy cycle of dual-run so the mobile app in particular (slower to force-update than a web app) doesn't break.

## Marking a route deprecated (implementation)

A `@Deprecated({ since, sunset, migrationUrl })` decorator sets the three headers automatically; controllers never set these headers by hand.
