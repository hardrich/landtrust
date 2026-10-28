# Data Model: SERNANP Point-Query Feasibility

**Status**: Stage 1 behavior accepted by Richard; exact record schema remains Draft pending implementation review. Point-query and later-stage model details remain Draft.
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
├── layer-1-candidate-geometry.json  # structural snapshot only, when exactly one geometry object is observed
└── layer-8-candidate-geometry.json  # structural snapshot only, when exactly one geometry object is observed
```

Each stage execution manifest references only layer attempts made in that stage, in layer order 1 then 8. It must not fabricate records for skipped layers. Candidate-package and review/derivation records are query-specific records linked by `candidatePackageId`. `review.json` contains the candidate-geometry and derivation hashes used to bind the human decision to those exact artifacts; hashes are integrity references, not substitutes for preserved source bytes or geometry.

An acquisition may create an immutable, unapproved source snapshot for exactly one structurally observed feature with a geometry object. It records no topology verdict, point, or human approval. Further geometry inspection/preparation artifacts are produced later offline. Candidate packages use a separate fixed subdirectory under the Feature 003 evidence root:

```text
candidate-packages/<candidatePackageId>/
├── candidate-package.json
├── derivation.json
└── review.json
```

`candidatePackageId` is a generated UUID rather than a path and resolves only to this fixed location; reject separators/traversal or malformed IDs. `candidate-package.json` is created exclusively once as an immutable snapshot linking one structurally observed source feature to the acquisition layer record, exact original body, and extracted geometry snapshot. It is not a topology verdict, eligibility decision, derived point, or human approval, and contains no mutable review fields. `derivation.json` is created by the offline preparation operation and is immutable once written. The human reviewer creates `review.json` after inspecting those exact artifacts; it exclusively contains `decision` (approved/rejected), reviewer, review time, candidate-geometry hash, derivation hash, and rationale. Point-query mode requires those hashes to match the immutable package and derivation. Any re-derivation or new review is a separate immutable artifact/version and never overwrites the candidate package or prior review. This is a proposed layout/ID contract pending review.

Do not use a shared directory or filename namespace with `evidence/local/sernanp/<executionId>/` from Feature 002. Writes are exclusive. Write available body bytes and any structural geometry snapshot before records that reference them; write the stage manifest only after its attempted layer records are persisted. Preserve existing and partially written evidence on failure; never overwrite, retry, repair, or automatically delete.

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
| stageCriterionStatus | string | `passed`, `not_passed`, or `not_run`; stage-specific source/interpretation criterion independent of persistence status |
| cliExitCode | integer or null | `0`, `1`, or `2` under the CLI contract; null for non-CLI synthetic/offline records |
| attemptedLayerIds | integer array | Layers actually requested, in order; skipped/unattempted layers are absent |
| stageByteThreshold | positive integer or null | Proposed aggregate body-read stop threshold; null when no stage threshold is accepted/configured |
| stageBytesReceived | nonnegative integer | Sum of complete body chunks delivered across attempted requests in this stage |
| stageThresholdOvershootByteCount | nonnegative integer | Bytes by which `stageBytesReceived` exceeds `stageByteThreshold` when reached; otherwise zero |
| stageByteThresholdReached | boolean | Whether aggregate threshold stopped a response or prevented another layer attempt |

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
| receivedByteCount | nonnegative integer | Sum of complete chunks delivered to the application; every such byte is preserved unchanged |
| preservedByteCount | nonnegative integer | Bytes retained for evidence; equals `receivedByteCount` when body persistence succeeds |
| responseByteThreshold | positive integer or null | Proposed per-response stop threshold; null when no response threshold is configured or no response read is applicable |
| byteThresholdScope | string | `response`, `stage`, `both`, `not_reached`, `not_configured`, or `not_run` |
| responseThresholdOvershootByteCount | nonnegative integer | `max(0, receivedByteCount - responseByteThreshold)` when response threshold is reached; otherwise zero |
| stageThresholdOvershootByteCount | nonnegative integer | Stage total received bytes above its proposed threshold when reached; otherwise zero; stage totals are recorded in the execution record |
| bodyComplete | boolean | True only after ordinary complete read |
| captureStatus | string | `complete`, `interrupted`, `threshold_stopped`, `not_received` |
| requestFindings | finding array | Request/HTTP findings without interpretation labels |
| bodyFindings | finding array | Body-read/timeout findings, when applicable |
| persistenceStatus | string | `persisted`, `failed`, or `not_attempted`; independent of source outcome |

No response requires `lastObservedStage=no_response`, null HTTP facts and `bodyFile`, zero bytes, and `bodyComplete=false`. A complete empty body is distinct from no response. For every received response, all complete chunks delivered to the application are preserved without slicing, including the complete chunk that reaches or crosses a stop threshold. Received and preserved byte counts agree when persistence succeeds. A threshold can be overshot by the crossing chunk and is not a hard memory, network-transfer, or storage bound. Once reached, no further chunks are requested; the body is incomplete and cannot be decoded, parsed, or classified as a query match/empty result.

### Candidate Acquisition Properties

| Property | Type | Meaning |
| --- | --- | --- |
| candidateSetTransferState | object | `{propertyPresent:boolean, state:true|false|absent|invalid|not_run, rawValue:JSON value|null}`; set-level flag only, not a claim of coverage/completeness |
| decodingStatus | string | `success`, `failed`, or `not_run`; only complete captured response bytes are decoded |
| jsonParsingStatus | string | `success`, `failed`, or `not_run`; only decoded complete bodies are parsed |
| responseShapeStatus | string | `valid`, `invalid`, or `not_run`; response root/feature/row/attributes structural contract |
| candidateObservationStatus | string | `one_feature_observed`, `empty`, `multiple_features`, `incomplete`, `unavailable`, `not_run`, or `not_attempted`; describes the acquisition response, not geometry eligibility |
| acquisitionOutcome | string | `candidate_observed`, `empty`, `request_failed`, `timeout`, `http_error`, `body_read_failed`, `response_byte_threshold_reached`, `decoding_failed`, `json_parse_failed`, `arcgis_error`, `unexpected_shape`, `candidate_selection_contract_violated`, `candidate_set_incomplete`, `geometry_not_structurally_observable`, `not_run`, or `not_attempted`; detailed overlapping findings remain in phase arrays |
| candidatePackageId | UUID string or null | Unapproved immutable source snapshot reference, assigned only for one feature with a structurally present non-null geometry object |
| returnedFeatureCount | integer or null | Parsed count when the response shape permits it |
| candidateObjectId | JSON value or null | Observed original `objectid` value for a single feature when representable; raw bytes remain authoritative for unsafe numeric tokens |
| candidateIdentityStatus | string | `present`, `missing`, or `not_run`; reports own-key presence only, while `candidateObjectId` preserves the observed value/type |
| anpNombValue | JSON value or null | Original `anp_nomb` value if present; it is not asserted to be a verified display label |
| requestedAttributePresence | object | Own-key booleans for `objectid` and `anp_nomb`; distinguishes missing from explicit null |
| candidateGeometryFile | fixed relative filename or null | Extracted structural snapshot saved only for one feature with a non-null object geometry member |
| featureStructuralObservations | array or null | One ordered descriptive observation per returned feature when parsed; null when not interpretable, empty array for zero features |
| acquisitionFindings | finding array | Structural/selection/ArcGIS interpretation findings in observation order |

Candidate acquisition performs response interpretation only to describe the observed response and geometry structure. It does not determine geometry eligibility, group rings into components, validate topology, derive a point, or create a human review. An immutable source snapshot may be created only after a complete captured 2xx body parses without a root ArcGIS error, has an own `features` array with exactly one feature object, and that feature has a non-null object geometry member. Other structural findings, including missing requested attribute keys, can make the stage criterion fail without preventing preservation of this unapproved snapshot. It is not a claim that the geometry is a valid or usable polygon. Record own-key presence and original `objectid` and `anp_nomb` values/types; missing and explicit null remain distinct, and raw body bytes remain authoritative for values JSON parsing cannot represent exactly. `featureStructuralObservations` contains one ordered entry per feature with feature index, geometry member kind, spatial-reference presence/value as observed, `rings` member kind/count, coordinate-position count and position dimensions when safely countable, and an extent only if every position is a finite numeric pair. It MUST NOT infer ring roles, components, closure validity, self-intersection, or topology. A present transfer flag is preserved by own-property presence and exact value; true or invalid state does not erase the observed feature, and absent/false does not prove set completeness or coverage. A complete expected-shape zero-feature response with transfer state false or absent is `empty`; if transfer is true/invalid, classify it as incomplete rather than empty. More than one feature is preserved and reported as `candidate_selection_contract_violated`; do not select one after seeing the response. Failures and incomplete bodies remain distinct. Offline preparation later determines geometric eligibility; never request a replacement.

Candidate acquisition outcome precedence is: no response/request timeout/request failure; HTTP failure; incomplete or threshold-stopped body; decoding/JSON failure; own ArcGIS error; unexpected root/feature/row/attributes shape; multiple-feature selection-contract violation; transfer-limited/invalid zero-row set (`candidate_set_incomplete`, not `empty`); valid empty; one feature with non-null geometry object and expected attribute keys (`candidate_observed`); otherwise `geometry_not_structurally_observable`. This primary outcome does not suppress other applicable findings. For any completely captured response body, decode/parse and report structural/ArcGIS observations even when HTTP status is unsuccessful; non-2xx status still prevents `candidate_observed` and package creation. `candidate_observed` requires a complete captured 2xx response, no own root `error`, successful strict decode/parse, a non-array object root with own `features` array, exactly one feature object with own non-array `attributes` object containing own `objectid` and `anp_nomb` keys, and a non-null object geometry member. Values are recorded without value-type validation/coercion. It does not require an accepted CRS, OID numeric type, ring validity, topology, or point readiness. The `candidatePackageId` may be assigned for the one-feature/non-null-object-geometry snapshot described above, even when an attribute-shape defect means the stage criterion is not passed; it always identifies an immutable unapproved snapshot. A valid empty observation is complete, parsed, expected-shape zero features with transfer flag false or absent; it is not a source failure, but does not satisfy the stage's candidate-observation criterion. A source failure remains a persisted source observation when its layer record/body (if any) is saved. A local persistence failure is reported separately and has no successful evidence claim.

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
| spatialReference | JSON value | CRS of geometry used in derivation |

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
| derivationStatus | string | `complete`, `ineligible`, `indeterminate`, or `not_run`; contains no human-review state |

`review.json` exclusively contains the human decision, reviewer, review timestamp, rationale, candidate-geometry hash, and derivation hash. It is immutable once created; a changed review is a separately versioned artifact. No human-review fields or mutable review status are copied into `candidate-package.json` or `derivation.json`. The review is a recorded assertion, not cryptographic identity of the human or authorization enforcement.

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
| body | `response_byte_threshold_reached` | Application read-stop threshold reached; all delivered complete chunks preserved, body incomplete, interpretation not run; crossing-chunk overshoot is recorded |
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

### Operational-limit extension

Accepted Stage 1 candidate read-stop thresholds are 16 MiB per response and 32 MiB per acquisition stage. Point-stage thresholds of 8 MiB/response and 16 MiB/stage and point `resultRecordCount=5000` remain Draft proposals, distinct from the source `maxRecordCount=200000`. When a response or stage threshold is reached, preserve all complete chunks delivered to the application, including the entire threshold-crossing chunk; record `receivedByteCount`, `preservedByteCount`, threshold value/scope, and overshoot; set `captureStatus=threshold_stopped` and `bodyComplete=false`; add `response_byte_threshold_reached`; and set decode/parse/validation to `not_run`. Stop requesting further chunks; if the stage threshold is reached, do not begin another layer request. The crossing chunk can exceed the threshold, and already in-flight data may be delivered, so these are not hard memory, network-transfer, or storage bounds. This preserves FR-011 and SC-002 and does not amend their all-delivered-bytes criterion.

## Persistence and Failure Invariants

- Persist each available body before the record that references it.
- Persist candidate response/evidence before review; review is a later offline action.
- Point-query records must reference the exact reviewed candidate package and derivation record.
- A local persistence failure is not a source failure and does not assert successful evidence capture. Preserve earlier and partial files; do not overwrite or auto-clean.
- Stage manifests list only attempted, persisted records. Do not fabricate an attempted result for a layer skipped because its candidate was unusable or not approved.
- A complete transfer-limited body is still retained. Its observed matches are evidence, while completeness remains false.
- A positive query is only the returned identifier/label relationship for that exact point, layer, and request. It does not establish district coverage, territorial risk, project/lot overlap, ownership, buildability, purchase safety, or future reliability.
