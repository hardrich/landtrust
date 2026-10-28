# Data Model: SERNANP Point-Query Feasibility

**Status**: Draft — proposed query-specific evidence contract; Richard review pending.  
**Scope**: Layers 1 and 8 only. This model is separate from Feature 002's metadata evidence.

## Preservation Rules

- LandTrust state and property names are English. Preserve source values, field values, URLs, status, and raw response bytes without coercion or reserialization.
- Use `null` for unavailable values; do not fabricate response facts when no response exists.
- Record source data time only when observed. Consultation time is a separate local observation.
- Keep source request/body outcome, decoding/parsing, query validation, transfer-limit state, matches, and local persistence outcome independently inspectable.
- Every record is tied to one stage run. Candidate acquisition and point query have different run identities and separate authorizations.
- A query evidence set is stored only under the Feature 003 root `evidence/local/sernanp-spatial-query/`. It must not reference or overwrite Feature 002 files.

## Evidence Layout and Identity

Each separately authorized stage receives a generated `stageRunId`. Create its directory exclusively:

```text
evidence/local/sernanp-spatial-query/<stageRunId>/
├── execution.json
├── layer-1.json
├── layer-8.json
├── layer-1-body.bin                 # only when a response was received
├── layer-8-body.bin                 # only when a response was received
├── layer-1-candidate-geometry.json  # only for a parsed eligible candidate
└── layer-8-candidate-geometry.json  # only for a parsed eligible candidate
```

Each stage execution manifest references only layer attempts made in that stage, in layer order 1 then 8. It must not fabricate records for skipped layers. Candidate-package and review/derivation records are query-specific records linked by `candidatePackageId` and a cryptographic hash of the preserved candidate geometry bytes or canonical extracted geometry; the hash is an integrity reference, not a substitute for those bytes.

Candidate packages use a separate fixed subdirectory under the Feature 003 evidence root:

```text
candidate-packages/<candidatePackageId>/
├── candidate-package.json
├── derivation.json
└── review.json
```

`candidatePackageId` is a generated UUID, not a path. The CLI resolves it only to this fixed location and rejects separators/traversal or malformed IDs. `candidate-package.json` links to the acquisition layer record, original body and extracted geometry file under the acquisition stage run. `derivation.json` is created by the offline derive-review operation. The human reviewer creates/records `review.json` after inspecting those exact artifacts; it contains `decision` (approved/rejected), reviewer, review time, geometry hash, derivation hash, and rationale. Point-query mode requires both hashes to match the current package and derivation. Files are exclusive; a changed derivation/review needs a new immutable package identity rather than overwrite. This is a proposed layout/ID contract pending review.

Do not use a shared directory or filename namespace with `evidence/local/sernanp/<executionId>/` from Feature 002. Writes are exclusive. Write available body bytes before the record that references them; write the stage manifest only after its attempted layer records are persisted. Preserve existing and partially written evidence on failure; never overwrite, retry, repair, or automatically delete.

## Stage Authorization

An authorization record identifies:

| Property | Type | Meaning |
| --- | --- | --- |
| authorizationId | string | Identifier for a separately approved stage scope |
| stage | string | `candidate_acquisition` or `point_query` |
| approvedLayerIds | integer array | Subset of `[1, 8]` explicitly approved for this stage |
| authorizedAt | UTC timestamp | Time of the recorded approval, if supplied |
| timeoutMs | positive integer | Explicit independent timeout for each attempted request |
| requestCeiling | integer | At most one request per approved layer in the stage; unused allowance cannot be transferred |

The record documents approval context and does not create authorization itself. The point-query authorization must refer to reviewed candidate package and derivation records. A changed candidate, point, CRS, or derivation invalidates the review linkage.

## Stage Execution Record

`execution.json` includes:

| Property | Type | Meaning and constraints |
| --- | --- | --- |
| schemaVersion | string | Version of this feature-specific record schema |
| stageRunId | string | Unique identity for this one stage execution |
| evidenceKind | string | `live` or `synthetic` |
| stage | string | `candidate_acquisition` or `point_query` |
| authorizationId | string or null | Link to the approval record; null for controlled synthetic verification |
| startedAt / finishedAt | UTC timestamp | Stage observation times; not a crash-durability claim |
| timeoutMs | integer or null | Explicit timeout for each request in the stage; null only for synthetic/offline operations with no source attempt |
| layerRecords | array | References only to attempted and persisted layer records, ordered 1 then 8 |
| stageStatus | string | `complete`, `source_outcome_incomplete`, `local_failure`, or `not_started` |

The existence of `execution.json` alone does not prove all referenced evidence is complete or valid. Readers validate records and applicable bodies.

## Layer Attempt Record

Each attempted layer has one fixed `layer-1.json` or `layer-8.json` record.

### Shared Request/Body Properties

| Property | Type | Meaning |
| --- | --- | --- |
| stageRunId | string | Matches its execution manifest |
| evidenceKind | string | `live` or `synthetic` |
| stage | string | Candidate acquisition or point query |
| requestedLayerId | integer | Exactly 1 or 8 |
| requestedUrl | string | Internally resolved approved layer operation; no arbitrary source URL |
| requestParameters | object | Exact non-secret parameters sent, including point/CRS for point-query stage |
| responseUrl | string or null | Observed final URL if a response was returned |
| consultedAt | UTC timestamp | Local time when the attempt began |
| timeoutMs | integer | Explicit per-attempt timeout |
| elapsedMs | finite nonnegative number | Monotonic elapsed time for the request/body operation |
| lastObservedStage | string | `no_response`, `headers_received`, or `body_complete` |
| httpStatus | integer or null | Observed response status; null without response |
| contentType | string or null | Observed Content-Type, retained as exposed |
| bodyFile | fixed relative filename or null | Present only when an HTTP response was received |
| streamBytesObserved | nonnegative integer | Bytes exposed by completed stream chunks, including any crossing chunk |
| bytesRetained | nonnegative integer | Exact source prefix bytes saved; never exceeds the proposed per-response cap |
| crossingChunkBytesOmitted | nonnegative integer | Observed bytes after the cap in the chunk that crossed it; zero unless a cap was reached |
| responseByteLimit | positive integer or null | Applied per-response retained-byte ceiling; null only in synthetic cases explicitly testing no configured cap |
| bodyComplete | boolean | True only after ordinary complete read |
| captureStatus | string | `complete`, `interrupted`, `local_byte_limit`, `not_received` |
| requestFindings | finding array | Request/HTTP findings without interpretation labels |
| bodyFindings | finding array | Body-read/timeout findings, when applicable |

No response requires `lastObservedStage=no_response`, null HTTP facts and `bodyFile`, zero bytes, and `bodyComplete=false`. A complete empty body is distinct from no response. Incomplete bodies retain received bytes and cannot be decoded, parsed, or classified as a query match/empty result.

### Candidate Acquisition Properties

| Property | Type | Meaning |
| --- | --- | --- |
| candidateGeometryEligibility | string | `eligible`, `ineligible`, `not_run`, or `not_attempted`; concerns only the returned feature geometry/identity/CRS |
| candidateSetCompleteness | string | `complete`, `transfer_limited`, `flag_invalid`, `absent`, or `not_run`; set-level only |
| candidateStatus | string | `candidate_available`, `candidate_unresolved`, `not_run`, or `not_attempted` |
| candidatePackageId | UUID string or null | Fixed-root reference assigned only when one candidate geometry is individually eligible |
| returnedFeatureCount | integer or null | Parsed count when the response shape permits it |
| candidateObjectId | JSON value or null | Original `objectid` value if one eligible feature is returned |
| anpNombValue | JSON value or null | Original `anp_nomb` value if present; it is not asserted to be a verified display label |
| candidateGeometryFile | fixed relative filename or null | Extracted geometry snapshot linked to original body bytes |
| candidateSpatialReference | JSON value or null | Source CRS actually present in the candidate geometry/response |
| transferLimitState | object | `{propertyPresent:boolean, state:true|false|absent|invalid|not_run, rawValue:JSON value|null}`; own-property check, raw value preserved when present |
| acquisitionInterpretation | object | Decoding, parsing, candidate shape/geometry eligibility, and findings |

Candidate geometry eligibility and candidate-set completeness are independent. Exactly one returned feature with a nonnegative safe-integer numeric `objectid`, supported polygon geometry, and recognized CRS may be eligible for offline review even when the transfer flag is true or invalid. In that case preserve `candidateGeometryEligibility=eligible` and `candidateSetCompleteness=transfer_limited|flag_invalid`; do not claim the returned candidate is unique/exhaustive. An absent flag remains `absent`, not proof of complete source coverage. Zero/multiple features, malformed/unsupported geometry, invalid identifier, unrecognized CRS, ArcGIS/HTTP/source failure, or local byte truncation prevents a candidate package. Never select a replacement.

### Candidate Package and Review Record

The candidate package links the acquisition record and includes:

| Property | Type | Meaning |
| --- | --- | --- |
| candidatePackageId | UUID string | Generated opaque identifier resolved only below the fixed candidate-packages root |
| layerId | integer | 1 or 8 |
| objectId | JSON value | Source `objectid`, eligible for identity comparison only if a nonnegative safe-integer JSON number |
| sourceAttributeAnpNomb | JSON value or null | Original `anp_nomb` attribute with unconfirmed semantics; not labeled official name/display label |
| acquisitionRecordRef | relative record reference | Query-specific layer record |
| originalBodyRef / geometryRef | relative references | Original body and extracted geometry snapshot |
| geometryHash | string | Integrity link between the exact geometry used and saved candidate package |
| spatialReference | JSON value | CRS of geometry used in derivation |
| reviewStatus | string | `pending`, `approved`, `rejected`, or `invalidated` |
| reviewer / reviewedAt | string / UTC timestamp or null | Human review attribution and time |

The raw response body remains authoritative for original bytes; the geometry snapshot is a separately linked extracted value, not a replacement for the body.

### Derivation and Independent Check Record

This offline record links to a candidate package and stores:

| Property | Type | Meaning |
| --- | --- | --- |
| methodName / methodVersion | string | Exact deterministic method and pinned implementation version |
| dependencyReview | object | Package/license/review state; a proposal is not an accepted dependency |
| componentSelection | object | Stable component/ring selection or deterministic tie-break facts |
| workingSpatialReference | JSON value | Reviewed planar CRS for derivation, if used |
| transformations | array | Named transform steps, direction and parameters; empty only when no transform is required |
| derivationPrecision | number or null | Method precision in declared working units |
| sourceXYTolerance | number or null | Tolerance from source metadata/geometry when available |
| point | object or null | Full precision x/y and explicit source spatial reference; absent until derivation completes |
| serializedQueryPoint | object or null | Exact parsed coordinates and CRS that would be sent to Query |
| verificationMethod / version | string | Independent verifier, not the derivation implementation |
| strictInterior | boolean or null | Whether point is inside the polygon and outside all holes/boundaries |
| measuredBoundaryClearance | number or null | Distance using declared CRS and method |
| verificationStatus | string | `pass`, `fail`, `indeterminate`, or `not_run` |
| humanReview | object | Reviewer, decision, timestamp and notes; query authorization requires approval |

The separate `review.json` repeats the approved/rejected state and stores the exact geometry and derivation hashes so the CLI can validate that human review applies to the current candidate and point. It is a recorded review assertion, not cryptographic identity of the human or authorization enforcement.

The record must not invent a point when geometry, transform, precision, or independent verification is unsupported. No coordinate rounding is applied before review; if the exact serialized query coordinate fails verification, reject it rather than silently adjusting it.

### Point-Query Interpretation Properties

| Property | Type | Meaning |
| --- | --- | --- |
| candidatePackageId | string or null | Reviewed candidate package used by the request |
| derivationRecordRef | relative reference or null | Approved point derivation record |
| decodingStatus | string | `success`, `failed`, or `not_run` |
| jsonParsingStatus | string | `success`, `failed`, or `not_run` |
| queryShapeStatus | string | `valid`, `invalid`, or `not_run` |
| queryResultStatus | string | `matched`, `empty`, `incomplete`, `not_interpretable`, or `not_run` |
| expectedPositiveStatus | string | `passed`, `failed`, `incomplete`, `not_run`, or `not_applicable`; independent from valid empty/matched observation state |
| identifierValidationStatus | string | `valid`, `invalid`, or `not_run`; invalid identifiers make the result incomplete and prevent expected-positive pass |
| transferLimitState | object | Presence, strict state, and original JSON value; invalid nonboolean values are not coerced |
| returnedFeatures | array | Every observed `objectid` and requested `anp_nomb` value within the response, preserving original JSON values when representable |
| candidateIdentifierObserved | boolean or null | Whether the candidate `objectid` occurs in the returned features; null if not interpretable |
| findings | finding array | ArcGIS, HTTP, parse, shape, transfer-limit, or query interpretation findings |
| persistenceStatus | string | `persisted`, `failed`, or `not_attempted` |

Interpretation requires a completely captured body, strict UTF-8 and JSON success, expected feature-set shape, no own `error`, and 2xx HTTP status. Shape requires a non-array object root, own array `features`, and each row an object with own non-array object `attributes` containing exactly `objectid` and `anp_nomb`; a missing key or extra attribute key makes the whole shape invalid, while already observed valid rows remain preserved. Explicit null `anp_nomb` is retained; any present non-string value is retained and flagged but does not alone block identifier matching. Only a nonnegative safe-integer numeric OID is identity-eligible; do not coerce values. Any invalid/missing OID makes result status incomplete and expected-positive status incomplete. A present transfer flag must be boolean; absent is distinct, nonboolean is invalid with exact value preserved. True/invalid point-query transfer state retains rows but yields `incomplete`, never `matched` or `empty`. Candidate transfer state is separate from individual candidate geometry eligibility. A valid zero-feature response with flag false/absent is `empty`, but expected-positive verification is `failed`; this is a valid observation, not a transport or parse error. The positive verification passes only when candidate OID is present by exact numeric equality in an otherwise complete valid result.

## Finding Codes (Draft Contract)

Finding objects preserve boundary order and contain `phase`, `code`, `message`, and applicable observed status/value/path. Do not deduplicate identical objects. Proposed codes:

| Phase | Code | Condition |
| --- | --- | --- |
| request | `request_failed` | Request rejected before response, except when application timeout cause is established |
| request | `timeout` | Application timer is established as cancellation cause |
| request | `http_error` | HTTP status outside 200–299; status remains separately recorded |
| body | `body_read_failed` | Body read failure not established as timeout or local cap |
| body | `response_byte_limit_reached` | Local retained-byte ceiling; incomplete capture and interpretation not run |
| interpretation | `decoding_failed` / `json_parse_failed` | Strict UTF-8 or JSON failure on complete captured bytes |
| interpretation | `unexpected_shape` | Root, feature array, row, or attributes violate the defined shape |
| interpretation | `arcgis_error` | Own root `error` property exists, irrespective of value |
| interpretation | `transfer_limited` | Point transfer flag is exactly true |
| interpretation | `transfer_limit_flag_invalid` | Present transfer flag is nonboolean; preserve its exact JSON value |
| candidate | `candidate_set_transfer_limited` | Candidate-set flag is exactly true; single geometry eligibility remains independent |
| interpretation | `identifier_invalid` | OID missing or not a nonnegative safe-integer JSON number |
| interpretation | `source_attribute_type_unexpected` | `anp_nomb` is present but not string/null; preserve its value and do not block OID identity comparison solely for this finding |
| interpretation | `feature_limit_exceeded` | More than proposed 5,000 features observed; preserve rows but mark result incomplete |
| candidate | `candidate_selection_contract_violated` | Candidate response contains more than one feature |
| geometry/review | `candidate_geometry_ineligible` / `interior_check_failed` / `review_required` | Geometry unsupported, verifier failed, or human review pending |
| persistence | `persistence_failed` | Local write/close failure; never relabel as source failure |

Missing transfer flag is a state, not a finding; a false flag is also not a finding. HTTP and ArcGIS findings may coexist where both were observed. Identical findings from separate boundaries/events are retained.

### Draft operational-limit extension (pending acceptance)

Proposed retained-body limits: candidate 16 MiB/response and 32 MiB/acquisition stage; point 8 MiB/response and 16 MiB/point stage. Proposed point `resultRecordCount=5000`, distinct from source `maxRecordCount=200000`. At local cap: `captureStatus=local_byte_limit`, `bodyComplete=false`, preserve exact prefix and counts above, cancel further reading, add `response_byte_limit_reached`, and set decode/parse/validation to `not_run`. This is prefix evidence, not a complete raw response; it explicitly amends FR-011 and SC-002 if accepted. In-flight chunks/network bytes are not strictly bounded by retained-byte limits.

## Persistence and Failure Invariants

- Persist each available body before the record that references it.
- Persist candidate response/evidence before review; review is a later offline action.
- Point-query records must reference the exact reviewed candidate package and derivation record.
- A local persistence failure is not a source failure and does not assert successful evidence capture. Preserve earlier and partial files; do not overwrite or auto-clean.
- Stage manifests list only attempted, persisted records. Do not fabricate an attempted result for a layer skipped because its candidate was unusable or not approved.
- A complete transfer-limited body is still retained. Its observed matches are evidence, while completeness remains false.
- A positive query is only the returned identifier/label relationship for that exact point, layer, and request. It does not establish district coverage, territorial risk, project/lot overlap, ownership, buildability, purchase safety, or future reliability.
