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

## Per-Layer Record

Each attempted layer is represented by its corresponding `layer-1.json` or `layer-8.json` file. The record describes observed source behavior, not territorial coverage or purchase risk.

### Properties

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| executionId | string | Matches the execution identity |
| evidenceKind | string | Exactly `"live"` or `"synthetic"`; matches the execution context |
| requestedLayerId | integer | Exactly 1 or 8 |
| requestedUrl | string | Exact approved URL corresponding to requestedLayerId in FR-01 |
| responseUrl | string or null | Final response URL exposed by the HTTP client; null when no response was received |
| consultedAt | string | UTC ISO 8601 timestamp recorded when this layer attempt starts |
| timeoutMs | integer | Explicit configured timeout; matches the execution record |
| elapsedMs | number | Finite nonnegative elapsed duration measured using a monotonic clock; fractional milliseconds are allowed |
| lastObservedStage | string | Exactly `"no_response"`, `"headers_received"` or `"body_complete"` |
| httpStatus | integer or null | Observed HTTP status; null when no HTTP response was received |
| contentType | string or null | Content-Type value exposed by the HTTP client when available; retained without application-level translation or normalization |
| bodyFile | string or null | Relative filename `"layer-1-body.bin"` or `"layer-8-body.bin"` matching the requested layer; null when no HTTP response was received |
| receivedByteCount | integer | Nonnegative count of retained response-body bytes |
| bodyComplete | boolean | True only when body reading completed normally |
| decodingStatus | string | Exactly `"success"`, `"failed"` or `"not_run"` |
| jsonParsingStatus | string | Exactly `"success"`, `"failed"` or `"not_run"` |
| metadataValidation | object | Contains the status and reasons defined below |
| findings | array of objects | All applicable diagnostic findings; detailed object structure and codes remain pending |
| metadata | object or null | Extracted source metadata; extraction mapping remains pending |

### Metadata Validation Result

The metadataValidation object contains:

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| status | string | Exactly `"valid"`, `"invalid"` or `"not_run"` |
| reasons | array of strings | English program-defined reason codes; the code catalog remains pending |

Valid means all FR-20 conditions hold. Invalid means a parsed response was evaluated against FR-20 and failed one or more conditions. Not_run means no completely read, successfully decoded and parsed response was available for metadata validation.

### Observation Invariants

- No HTTP response: `lastObservedStage` is `"no_response"`, httpStatus, responseUrl, contentType and bodyFile are null, receivedByteCount is 0, and bodyComplete is false.
- HTTP headers received but body reading interrupted: `lastObservedStage` is `"headers_received"` and bodyComplete is false. Preserve available HTTP facts and retained body bytes, including an empty body file when zero bytes were retained.
- Body reading completed normally: `lastObservedStage` is `"body_complete"` and bodyComplete is true. A completely read empty body is distinct from no response.
- Incomplete bodies have decodingStatus and jsonParsingStatus `"not_run"` and metadataValidation.status `"not_run"`.
- Decoding failure prevents JSON parsing and metadata validation. The original bytes remain preserved.
- JSON parsing failure prevents metadata validation. It does not erase successful decoding or HTTP facts.
- Successful JSON parsing permits FR-20 validation even when HTTP status is unsuccessful, so overlapping HTTP and validation findings remain visible.
- An HTTP error response can never have metadataValidation.status `"valid"`.
- A valid result has an empty reasons array. An invalid result has at least one reason. A not_run result uses an empty reasons array; findings explain why processing stopped.
- Known source values must not be erased merely because another condition failed.
- metadata is null when no parsed object is available for extraction. Wrong-layer content must not be represented as verified metadata for the requested layer.
- A source outcome may contain multiple findings. Findings do not infer a hosting failure, permanent unavailability or territorial risk.
- All body-file references are relative fixed filenames, not arbitrary paths supplied by the source.

## Remaining Contract Work

- Metadata extraction mapping and original-value preservation review.
- Cross-document reconciliation of per-layer properties and processing states.
