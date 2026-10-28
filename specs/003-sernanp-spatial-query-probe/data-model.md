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
| receivedByteCount | nonnegative integer | Count of retained bytes |
| bodyComplete | boolean | True only after ordinary complete read |
| requestFindings | finding array | Request/HTTP findings without interpretation labels |
| bodyFindings | finding array | Body-read/timeout findings, when applicable |

No response requires `lastObservedStage=no_response`, null HTTP facts and `bodyFile`, zero bytes, and `bodyComplete=false`. A complete empty body is distinct from no response. Incomplete bodies retain received bytes and cannot be decoded, parsed, or classified as a query match/empty result.

### Candidate Acquisition Properties

| Property | Type | Meaning |
| --- | --- | --- |
| candidateStatus | string | `candidate_available`, `candidate_unresolved`, `not_run`, or `not_attempted` |
| returnedFeatureCount | integer or null | Parsed count when the response shape permits it |
| candidateObjectId | JSON value or null | Original `objectid` value if one eligible feature is returned |
| candidateLabelValue | JSON value or null | Original `anp_nomb` value if present; it is not asserted to be a verified display label |
| candidateGeometryFile | fixed relative filename or null | Extracted geometry snapshot linked to original body bytes |
| candidateSpatialReference | JSON value or null | Source CRS actually present in the candidate geometry/response |
| transferLimitState | string | `true`, `false`, `absent`, `invalid`, or `not_run` |
| acquisitionInterpretation | object | Decoding, parsing, candidate shape/geometry eligibility, and findings |

An eligible candidate response contains exactly one feature with an `objectid` and usable polygon geometry and no transfer-limit indicator set to true. Missing features, multiple features, malformed/unsupported geometry, unrecognized CRS, ArcGIS error, or transfer-limited acquisition leaves the candidate unresolved. Do not select a replacement.

### Candidate Package and Review Record

The candidate package links the acquisition record and includes:

| Property | Type | Meaning |
| --- | --- | --- |
| candidatePackageId | string | Unique stable identifier |
| layerId | integer | 1 or 8 |
| objectId | JSON value | Source candidate identifier, preserved as returned |
| labelFieldValue | JSON value or null | Source `anp_nomb` value without inferred semantics |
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
| transferLimitState | string | `true`, `false`, `absent`, `invalid`, or `not_run` |
| returnedFeatures | array | Every observed identifier and requested label value within the response, preserving original JSON values |
| candidateIdentifierObserved | boolean or null | Whether the candidate `objectid` occurs in the returned features; null if not interpretable |
| findings | finding array | ArcGIS, HTTP, parse, shape, transfer-limit, or query interpretation findings |
| persistenceStatus | string | `persisted`, `failed`, or `not_attempted` |

Interpretation requires a completely read body, successful strict UTF-8 decoding and JSON parsing, expected ArcGIS feature-set shape, a non-error response, and HTTP/body facts permitting interpretation. An own `error` property remains an ArcGIS error regardless of truthiness and its value is preserved. Non-2xx HTTP status remains an HTTP fact even if a body can be parsed. A transfer-limited feature set retains observed features but is `incomplete`, never `matched` or `empty`. An empty status requires a valid complete feature set with zero features and no transfer-limit true indicator. `candidateIdentifierObserved` is required to be true for the planned positive candidate-identity case.

## Persistence and Failure Invariants

- Persist each available body before the record that references it.
- Persist candidate response/evidence before review; review is a later offline action.
- Point-query records must reference the exact reviewed candidate package and derivation record.
- A local persistence failure is not a source failure and does not assert successful evidence capture. Preserve earlier and partial files; do not overwrite or auto-clean.
- Stage manifests list only attempted, persisted records. Do not fabricate an attempted result for a layer skipped because its candidate was unusable or not approved.
- A complete transfer-limited body is still retained. Its observed matches are evidence, while completeness remains false.
- A positive query is only the returned identifier/label relationship for that exact point, layer, and request. It does not establish district coverage, territorial risk, project/lot overlap, ownership, buildability, purchase safety, or future reliability.
