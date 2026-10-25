# Data Model: SERNANP Metadata Probe

**Status**: Draft - execution, per-layer, extraction and diagnostic contracts defined; synthetic examples and final consistency review pending.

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
| findings | array of objects | All applicable diagnostic findings, using Diagnostic Findings below |
| metadata | object or null | Observed source properties mapped by Metadata Extraction below |

### Metadata Validation Result

The metadataValidation object contains:

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| status | string | Exactly `"valid"`, `"invalid"` or `"not_run"` |
| reasons | array of strings | English program-defined codes from Metadata Validation Reasons below |

Valid means all FR-20 conditions hold. Invalid means a parsed response was evaluated against FR-20 and failed one or more conditions. Not_run means no completely read, successfully decoded and parsed response was available for metadata validation.

### Observation Invariants

- No HTTP response: `lastObservedStage` is `"no_response"`, httpStatus, responseUrl, contentType and bodyFile are null, receivedByteCount is 0, and bodyComplete is false.

## Synthetic Contract Examples

These examples are invented illustrations, not source observations, complete evidence records or executed tests. They omit execution identity, timestamps and other required properties for readability. Implementation tests must construct complete records separately.

- metadata.layerName retains both leading and trailing spaces.
- Missing optional mapped properties are null.
- Original body bytes remain unchanged.

### Example B - Configured timeout before response

The application's configured timer cancels the attempt before an HTTP response is received.

Expected:
- lastObservedStage: no_response.
- httpStatus, responseUrl, contentType and bodyFile: null.
- receivedByteCount: 0; bodyComplete: false.
- decodingStatus, jsonParsingStatus and metadataValidation.status: not_run.
- metadataValidation.reasons: [].
- metadata: null.
- One timeout finding with phase request.
- No permanent-unavailability conclusion.

### Example C - Interrupted body reading

HTTP status: 200. Headers and some body bytes were received before the configured timer caused cancellation.

Expected:
- lastObservedStage: headers_received.
- bodyComplete: false.
- bodyFile references the retained partial body.
- receivedByteCount equals the retained byte length.
- decodingStatus, jsonParsingStatus and metadataValidation.status: not_run.
- metadataValidation.reasons: [].
- metadata: null.
- One timeout finding with phase body.
- No additional body_read_failed label for the same timeout.

### Example D - HTTP error and invalid JSON

HTTP status: 503. Complete valid UTF-8 body containing HTML rather than JSON.

Expected:
- bodyComplete: true.
- decodingStatus: success.
- jsonParsingStatus: failed.
- metadataValidation.status: not_run; reasons [].
- metadata: null.
- Findings include http_error and json_parse_failed.
- No metadata-validation reason is fabricated because parsing failed.

### Example E - HTTP error and wrong layer

Requested layer: 1. HTTP status: 503. Complete valid UTF-8 JSON body:

`{"id":8,"name":"Synthetic Buffer","type":"Feature Layer"}`

Expected:
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: invalid.
- reasons, in order: http_status_not_successful, layer_id_mismatch.
- Findings include http_error and metadata_invalid.
- metadata.layerId remains 8, while requestedLayerId remains 1.
- Observed source content is preserved without being accepted as the requested layer.

### Example F - Parsed root is null

HTTP status: 200. Complete valid UTF-8 body:

`null`

Expected:
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: invalid.
- reasons: [root_not_object].
- One metadata_invalid finding.
- metadata: null.
- No property-specific reasons are added for this root.

## Remaining Contract Work

- HTTP headers received but body reading interrupted: `lastObservedStage` is `"headers_received"` and bodyComplete is false. Preserve available HTTP facts and retained body bytes, including an empty body file when zero bytes were retained.

`null`

Expected:
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: invalid.
- reasons: [root_not_object].
- One metadata_invalid finding.
- metadata: null.
- No property-specific reasons are added for this root.

### Execution-Level Interpretation

The examples describe individual layer outcomes. They do not independently determine an execution exit code.

Exit 0 requires valid metadata and persisted evidence for both layers. Exit 1 requires persisted evidence for both layers with at least one non-valid source outcome. A local execution or persistence error takes precedence with exit 2.

End of insertion text.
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

## Metadata Extraction

The per-layer metadata property is null unless a completely read body has been successfully decoded and parsed as a non-null JSON object that is not an array.

For an eligible parsed object, metadata contains the properties below. Extract only the specified source paths. Missing paths become null. Preserve present source values and their types without coercion, translation, trimming, reordering or replacement by inventory expectations.

| LandTrust property | Source path |
| --- | --- |
| layerId | id |
| layerName | name |
| layerType | type |
| geometryType | geometryType |
| spatialReference | spatialReference |
| sourceSpatialReference | sourceSpatialReference |
| extent | extent |
| fields | fields |
| capabilities | capabilities |
| maxRecordCount | maxRecordCount |
| supportedQueryFormats | supportedQueryFormats |
| supportsPagination | advancedQueryCapabilities.supportsPagination |
| description | description |
| copyrightText | copyrightText |

### Mapping Invariants

- The mapping summarizes selected properties; it does not filter or replace raw evidence.
- Read source paths as own properties. Do not obtain values from inherited properties.
- For a nested path, traverse only non-null, non-array objects. An unavailable path becomes null.
- Do not derive spatialReference from extent.spatialReference. Preserve extent as received, including any nested spatial reference it contains.
- Do not convert supportedQueryFormats strings into arrays or parse capabilities strings into new values.
- Preserve fields arrays, field order and nested source values.
- A failed FR-20 condition does not by itself erase eligible extracted properties.
- If the returned id differs from requestedLayerId, metadata.layerId retains the returned value. The request identity remains separate, and validation findings record the mismatch.
- Extracted content from an invalid response is observed source content, not verified metadata for the requested layer.
- Metadata extraction must not treat an error-response object as successful layer metadata.
- Do not fabricate absent dates, attribution, identifiers or geometry information.
- Any later change to this mapping must be reviewed as an evidence-contract change.

## Diagnostic Findings

The per-layer findings array contains zero or more diagnostic objects. An empty array means no diagnostic finding was recorded; it does not establish absence of territorial risk.

### Finding Object

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| code | string | One code from the catalog below |
| phase | string | Exactly `"request"`, `"body"`, `"decoding"`, `"json"` or `"metadata"` |
| message | string | English application explanation of the observed condition |
| errorName | string or null | Original runtime error name when available |
| errorMessage | string or null | Original runtime error message when available; do not translate or rewrite |
| errorCode | string, number or null | Original runtime error code when available; do not coerce |
| sourceDetails | JSON value or null | Original parsed ArcGIS error value when applicable; otherwise null |

Application messages explain the condition. They must not substitute for original runtime or source error details. Unavailable error properties are null rather than fabricated.

### Finding Codes

| Code | Phase | Condition |
| --- | --- | --- |
| request_failed | request | The HTTP client fails before returning a response, without an established application-timeout cause |
| timeout | request or body | The explicitly configured application timer caused cancellation before response receipt or during body reading |
| http_error | request | An HTTP response has a status outside 200 through 299 |
| body_read_failed | body | Response-body reading fails for a cause other than the established application timeout |
| decoding_failed | decoding | A completely received body cannot be decoded under the reviewed strict UTF-8 policy |
| json_parse_failed | json | Successfully decoded complete text cannot be parsed as JSON |
| arcgis_error | metadata | A parsed non-null, non-array object contains an own error property; preserve that property's value in sourceDetails |
| metadata_invalid | metadata | FR-20 validation was performed and returned invalid; metadataValidation.reasons provides the specific conditions |

### Finding Invariants

- Several codes may coexist, such as http_error and json_parse_failed.
- HTTP status alone does not establish an ArcGIS error.
- Detect an ArcGIS error property by its presence, not its truthiness.
- Record timeout only when the application's own configured timer caused cancellation. An error name, message or elapsed duration alone is insufficient.
- Do not add request_failed or body_read_failed merely as a second label for the same established timeout cancellation.
- A request_failed finding does not prove a DNS, TLS, network, hosting or server outage. Available error details may support later investigation.
- A parsed ArcGIS error object also fails FR-20 and therefore produces metadata_invalid with the applicable validation reason.
- Missing optional metadata does not produce metadata_invalid.
- Successful complete metadata with no other failures may have an empty findings array.
- Do not invent findings for stages that were not executed.
- Local configuration, evidence-directory and write errors are reported through the CLI's local-error path. They must not be relabeled as source findings or require a successful evidence write to be reported.
- The finding catalog does not initiate retries, change timeout settings or assign territorial risk.

## Metadata Validation Reasons

Evaluate these reasons only after a completely read body has been successfully decoded and parsed as JSON. Otherwise metadataValidation.status is not_run and reasons is empty; diagnostic findings explain the interruption.

| Code | Condition |
| --- | --- |
| http_status_not_successful | Observed HTTP status is outside 200 through 299 |
| root_not_object | Parsed root is null, an array or another non-object JSON value |
| arcgis_error_present | Parsed object contains an own error property, regardless of its value |
| layer_id_invalid | Own id property is absent or its value is not an integer number |
| layer_id_mismatch | Own id is an integer number but differs from requestedLayerId |
| layer_name_invalid | Own name is absent, not a string or contains no non-whitespace character |
| layer_type_invalid | Own type is absent or is not exactly the string "Feature Layer" |

### Evaluation Rules

- Preserve the catalog order above when recording reasons.
- Evaluate the HTTP-status condition independently of root structure.
- If root_not_object applies, skip property-specific checks because they are not applicable to that root.
- Otherwise evaluate every applicable property condition; do not stop after the first failure.
- layer_id_invalid and layer_id_mismatch are mutually exclusive.
- Property checks use own properties and never coerce types.
- Inspect whitespace only to validate name; preserve its original stored value.
- Missing optional metadata does not create a reason.
- No reasons means status valid; one or more reasons means status invalid.
- Each invalid result produces one metadata_invalid diagnostic finding. Its reasons remain in metadataValidation.reasons.
- arcgis_error_present also produces the arcgis_error finding, preserving the original error value.
- These codes do not classify source availability, hosting causes, territorial risk or purchase safety.

## Remaining Contract Work

- Synthetic examples covering success, absent response, incomplete body and overlapping failures.
- Cross-document reconciliation of extraction, per-layer properties and processing states.
- Final contract review before implementation.
