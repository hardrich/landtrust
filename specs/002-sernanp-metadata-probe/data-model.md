# Data Model: SERNANP Metadata Probe

**Status**: Draft — execution record defined; per-layer contract and finding catalog pending.

This document proposes the evidence contract. No implementation, runtime verification or real source response is claimed.

## Naming and Preservation Rules

LandTrust-defined property names and state values are in English. Original source values remain unchanged.

JSON records use explicit null for unavailable values, not undefined. Raw response bytes are stored separately without reserialization.

## Execution Identity and Layout

Each explicit execution receives an `executionId` generated using `crypto.randomUUID()`.

Live evidence is stored under repository-root:

`evidence/local/sernanp/<executionId>/`

The execution directory is created exclusively. Existing evidence is never reused or overwritten.

Fixed filenames within that directory are:

- `execution.json`
- `layer-1.json`
- `layer-8.json`
- `layer-1-body.bin`, when an HTTP response was received
- `layer-8-body.bin`, when an HTTP response was received

Synthetic test records are not real source evidence.

## Execution Record

The following properties describe `execution.json`.

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| schemaVersion | string | Proposed initial format version: `"1.0.0"`; identifies the evidence contract, not the source data version |
| executionId | string | UUID shared by both layer records and the containing execution directory |
| evidenceKind | string | Exactly `"live"` or `"synthetic"`; determined by execution context, not supplied by the source |
| startedAt | string | UTC ISO 8601 timestamp recorded at execution start after configuration validation |
| finishedAt | string | UTC ISO 8601 timestamp recorded after layer processing and before final execution-record persistence |
| timeoutMs | integer | Explicit timeout applied independently to each layer, from 1 through 2147483647 inclusive |
| layerRecords | array of objects | References to the two persisted layer records, ordered by requested layer ID: 1, then 8 |
| exitCode | integer | Aggregate result described by the plan's CLI contract |

### Layer Record References

Each object in `layerRecords` contains:

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| requestedLayerId | integer | Exactly 1 or 8 |
| recordFile | string | Exactly `"layer-1.json"` or `"layer-8.json"`, matching `requestedLayerId`; relative to the execution directory |

The two references are unique. A reference must not claim that an unattempted layer has a recorded source outcome.

## Completion and Failure Invariants

- Configuration errors and standalone help create no execution evidence.
- Initial evidence-directory failure prevents source requests.
- Write each applicable body file before its corresponding layer record.
- Write `execution.json` only after both layer records have been persisted.
- Exit 0 requires valid metadata from both layers and successful evidence persistence.
- Exit 1 represents persisted evidence for both layers with at least one non-valid source outcome.
- Exit 2 represents a local or configuration failure and takes precedence. An `execution.json` file may be absent, incomplete or unreadable following a persistence failure.
- The existence of `execution.json` alone does not prove a complete evidence set. Readers must validate its structure and referenced files.
- `finishedAt` is not a claim of crash durability or an exact filesystem-completion time.
- Missing or damaged evidence must remain an explicit limitation; readers must not silently repair or fabricate it.
- This format does not establish territorial coverage, spatial-query feasibility or purchase safety.

## Remaining Contract Work

- Per-layer properties, metadata extraction and original-value preservation.
- Body completeness, decoding and metadata-validation states.
- Finding objects and their English code catalog.
- Relationships between HTTP facts, overlapping errors and validation results.
- Synthetic examples and final consistency review.
