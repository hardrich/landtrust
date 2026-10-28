# Feature Specification: SERNANP Point-Query Feasibility

**Feature Branch**: `003-sernanp-spatial-query-probe`

**Created**: 2026-10-27

**Status**: Stage 1 (candidate acquisition and observation) accepted by Richard. The complete Feature 003 specification and stages 2–4 remain Draft and require separate review.

**Input**: User description: Evaluate bounded point-query feasibility for SERNANP layers 1 and 8, preserving query inputs, original responses, provenance, interpretation, and limitations.

## User Scenarios & Testing

### User Story 1 — Acquire and observe candidate geometry (Priority: P1)

Richard authorizes one bounded candidate-acquisition stage for the approved layers. The stage preserves each request outcome and response and reports the response structure and observable geometry characteristics for later offline inspection. It does not decide whether the geometry is topologically valid or choose a point-derivation method.

**Why this priority**: Preserved source geometry is needed to make informed, evidence-based choices about offline inspection and point preparation.

**Independent Test**: With controlled request outcomes, verify that acquisition preserves bytes and reports response/geometry structure without requiring a geometry dependency, projection choice, topology verdict, or point derivation.

**Acceptance Scenarios**:

1. **Given** an explicitly authorized candidate-acquisition stage, **When** a source attempt completes or fails, **Then** its outcome, elapsed time, byte count, available HTTP facts, response structure, and observable geometry characteristics are recorded, and no point query is issued.
2. **Given** an acquired response with structurally observable geometry, **When** acquisition reports it, **Then** those observations do not claim topology validity, point eligibility, or geographic accuracy.
3. **Given** no usable candidate or an unsupported/unresolved geometry, **When** offline preparation is reviewed, **Then** that result remains an acceptable research finding and no replacement candidate is acquired automatically.

### User Story 2 — Inspect geometry and prepare a point offline (Priority: P1)

After candidate evidence exists, Richard reviews the actual preserved geometries and decides which bounded offline inspection and point-preparation approach is suitable. He reviews the source feature, geometry, CRS, derivation and independently verified serialized point before authorizing a point query.

**Independent Test**: Controlled candidate packages verify that missing, incomplete, unsupported, or unreviewed geometry/derivation/point/CRS prevents the point-query stage from starting.

**Acceptance Scenarios**:

1. **Given** preserved candidate geometry, **When** offline inspection evaluates its structure and characteristics, **Then** it distinguishes observations from topology validation and records unsupported cases without inventing a point.
2. **Given** a selected, reviewed derivation method and usable candidate geometry, **When** the point is prepared and independently checked, **Then** the exact serialized point, provenance, CRS, derivation and verification are available for human review.
3. **Given** an unusable candidate or unsupported geometry, **When** preparation ends, **Then** that layer remains unresolved and no automatic replacement acquisition occurs.
4. **Given** missing, rejected, or changed candidate geometry, point, CRS, or derivation, **When** a point-query stage is requested, **Then** no point query is made until the changed candidate is reviewed and explicitly authorized.

### User Story 3 — Observe a bounded point query (Priority: P1)

Richard authorizes a separate point-query stage for the reviewed candidate inputs and an explicit timeout for each attempt. The observation reports only what the approved layer returned for that point and query.

**Why this priority**: The research goal is to determine whether the approved layers can return point-intersection observations under recorded, reviewable inputs.

**Independent Test**: With controlled response outcomes, verify that point inputs, requested layer, timeout, response facts, and retained bytes remain associated with the correct attempt and that no unapproved stage starts.

**Acceptance Scenarios**:

1. **Given** an explicitly authorized point-query stage with reviewed inputs and valid per-attempt timeout configuration, **When** it runs, **Then** it queries only approved SERNANP layers 1 and 8 using the reviewed point-intersection semantics.
2. **Given** a successful complete response with a valid feature-set shape and one or more matches, **When** it is interpreted, **Then** the observation records the returned matches as a result for that point, layer, and query only.
3. **Given** a successful complete response with a valid feature-set shape and no matches, **When** it is interpreted, **Then** the observation records an empty result without claiming coverage or absence of risk.

### User Story 4 — Preserve and explain every outcome (Priority: P1)

Richard can distinguish a match, an empty result, an incomplete result, a source failure, and a local persistence failure from the saved evidence and report.

**Why this priority**: A response that is empty, interrupted, malformed, transfer-limited, or not saved must not be mistaken for a complete negative result.

**Independent Test**: Controlled offline scenarios verify each required response and failure category, preservation of received bytes, and the limits stated in the report.

**Acceptance Scenarios**:

1. **Given** malformed JSON or a complete JSON value with an unexpected query-result shape, **When** interpretation runs, **Then** it records the distinct decoding, parsing, or shape outcome and does not classify it as an empty result.
2. **Given** an ArcGIS error object, including one returned with an otherwise successful HTTP status, **When** interpretation runs, **Then** it preserves the original error details and does not classify it as a successful point match or empty result.
3. **Given** an HTTP error response with a body, **When** the attempt completes, **Then** it records the HTTP facts and preserves the original body without treating the response as a successful query.
4. **Given** a request with no response, an interrupted body, or a timeout before headers or during reading, **When** the attempt ends, **Then** it records the observed transport/body state, retains available response facts and bytes, and does not fabricate unavailable facts or a complete result.
5. **Given** a complete, parseable response with `exceededTransferLimit` set to true, **When** it is interpreted, **Then** it preserves any observed matches and marks the query result incomplete without automatically paginating.
6. **Given** a local evidence persistence failure, **When** the attempt is reported, **Then** the failure is identified as local and is not relabeled as a source failure or successful persistence.
7. **Given** a live query stage with an empty result, **When** the stage completes, **Then** it records that observation without requiring a new location search for a live positive or empty result.

### Edge Cases

- A transfer-limit indicator may be true even when no features are present; do not classify that response as a complete empty result.
- Preserve a complete response body that contains an ArcGIS error, including when HTTP status is successful.
- Distinguish invalid UTF-8, invalid JSON, valid JSON with unexpected shape, and a valid empty feature set.
- Preserve any bytes received before a body interruption or timeout; an interrupted body cannot produce a complete query result.
- A request that fails before headers has no HTTP status, response URL, or body unless those facts were actually observed.
- A persistence failure may occur after source facts were observed; preserve already written evidence and report the local failure separately.
- A positive point match may return multiple features; retain observed matches within the agreed request/result bounds and do not infer a project or lot relationship.
- A missing transfer-limit indicator is recorded as absent; it does not establish geographic coverage or data completeness beyond the documented query response.

## Requirements

### Functional Requirements

- **FR-001**: The feature MUST evaluate point-query feasibility only for approved SERNANP layers 1 and 8. It MUST NOT query other layers or accept arbitrary source URLs.
- **FR-002**: Candidate-geometry acquisition and review MUST be separate from the subsequent point-query stage. Each live stage MUST require its own explicit authorization. A point query MUST NOT begin before its candidate geometry and derived point have been reviewed and approved.
- **FR-003**: Candidate acquisition MUST be followed by a separate offline inspection, point-preparation, independent-verification, and human-review stage. At most one candidate polygon MAY be acquired per layer. Candidate acquisition MUST be independently implementable and verifiable without selecting a geometry algorithm, projection library, or general numerical-error policy. It MUST preserve provenance and report structural response/geometry observations without claiming topology validity. After the preserved candidate geometries are available, planning MUST compare bounded methods for deriving and independently checking a strictly interior point, including relevant holes, multipart components, and boundary cases. No geospatial dependency may be selected without review. Before a live point query, the candidate geometry, derivation, exact serialized point, and verification MUST be reviewed. An unusable or unsupported candidate leaves that layer unresolved and MUST NOT trigger automatic acquisition of another candidate.
- **FR-004**: The feature MUST NOT invent coordinates, use an unchecked centroid, or query with a point whose source geometry, point, coordinate reference system, and derivation have not been reviewed. A changed candidate package requires a new review and authorization.
- **FR-005**: A live point query MUST use the reviewed point and coordinate reference system, identify the requested layer and query inputs, and apply point-intersection semantics. It MUST record the actual query parameters used.
- **FR-006**: Each layer MAY have at most one candidate-acquisition request and at most one point-query request, for a maximum of four source requests across both stages and both layers. Each stage requires separate explicit live authorization. No retries, pagination, or continuation are permitted, and unused requests MUST NOT be reassigned. Candidate acquisition MUST request at most one feature. Planning MUST establish the supported response and feature limits for point queries; request-count limits MUST NOT be treated as response-size or feature-count limits.
- **FR-007**: Every source attempt MUST use an explicitly supplied positive finite timeout independently for that attempt, through response-body reading. No default timeout is permitted. The timeout range MUST follow the accepted feature 002 CLI contract unless Richard approves a change.
- **FR-008**: Point-query responses MUST request only the reviewed identifier and source attribute fields, without returned feature geometry; candidate geometry is preserved separately. The saved metadata for both layers lists `objectid` as `esriFieldTypeOID` and `anp_nomb` as `esriFieldTypeString` (length 150). `objectid` is the technical identifier; `anp_nomb` is retained as an original source attribute whose semantics are unconfirmed, not as an official name or verified display label. The differing `displayField` values do not alone establish a conflict. The request MUST use `outFields=objectid,anp_nomb`, never `outFields=*`. Values MUST retain their JSON types; identifiers are comparable only when both are nonnegative safe-integer JSON numbers. Other identifier values are not coerced or considered a verified identity match; for unsafe numeric tokens, preserve the source bytes and mark the parsed identifier unusable rather than presenting a rounded number as exact. The expected-positive case MUST include the candidate `objectid` in the observed result. All returned values within accepted feature and byte limits MUST be preserved.
- **FR-009**: The feature MUST NOT perform retries, pagination, continuation, or candidate replacement. A transfer-limited response MUST preserve observed matches, be identified as incomplete, and MUST NOT be represented as a complete result. No later continuation is permitted within this feature.
- **FR-010**: For every response, the feature MUST distinguish HTTP facts, body-read completeness, decoding, JSON parsing, query-result shape validation, transfer-limit state, observed matches, and local persistence outcome. An absent HTTP response MUST NOT receive fabricated status, response URL, or body facts.
- **FR-011**: The feature MUST preserve unchanged every complete response-body chunk delivered to the application, including the complete chunk that reaches or crosses a Draft local stop threshold. Once a proposed per-response or stage threshold is reached, it MUST stop requesting further body chunks, mark capture incomplete with a threshold finding, and skip decoding/parsing. The crossing chunk may cause the recorded byte count to exceed the threshold; record the threshold and overshoot explicitly. Do not claim the threshold is a hard memory, network-transfer, or storage bound. No response means no fabricated body bytes. Interpretation MUST NOT modify preserved bytes.
- **FR-012**: The feature MUST recognize a query-level ArcGIS error by the presence of an own `error` property in a completely parsed response, independently of HTTP status, and MUST preserve its original value. An error response MUST NOT be classified as a successful match or empty result.
- **FR-013**: A response MUST be classified as a positive point match only when the HTTP and body outcomes permit interpretation, the complete captured body decodes and parses, the response has the expected query-result shape, no ArcGIS error is present, the transfer flag is false or absent, and one or more features are observed. The separate expected-positive verification passes only when a returned safe-integer `objectid` equals the candidate's safe-integer `objectid` without coercion.
- **FR-014**: A response MUST be classified as an empty point result only when the HTTP and body outcomes permit interpretation, the complete captured body decodes and parses, the response has the expected query-result shape, no ArcGIS error is present, zero features are observed, and `exceededTransferLimit` is exactly `false` or absent. A valid empty observation is distinct from an expected-positive verification failure; it MUST be reported as empty and as not passing the expected-positive check. An empty result MUST NOT establish coverage, absence of risk, or absence of a territorial restriction.
- **FR-015**: The feature MUST distinguish request failure, timeout, HTTP failure, body-read failure, response-byte threshold reached, decoding failure, JSON parsing failure, unexpected result shape, ArcGIS error, true/invalid transfer flag, invalid identifier, and local persistence failure. Overlapping observed facts MUST be preserved without inferring an unobserved cause.
- **FR-016**: Query evidence MUST be query-specific and distinguish its records from feature 002 metadata evidence. It MUST NOT overwrite, relabel, or alter existing feature 002 evidence. Evidence MUST preserve the query inputs, source provenance, available response bytes, interpretation, transfer-limit state, matches, and limitations.
- **FR-017**: Controlled offline verification MUST cover candidate-acquisition outcomes (one structurally observed feature; valid zero-feature response with false/absent transfer flag; zero-feature response with true/invalid flag; request failure before headers; HTTP failure with a parseable body; malformed UTF-8/JSON; unexpected shape; zero/multiple features; geometry structural observations without topology claims; all transfer-flag states; interrupted/timeout/threshold-stopped body; and local persistence failure before/after body receipt) and point-query outcomes (positive, empty, malformed, unexpected shape, ArcGIS error, HTTP error, interrupted body, timeout, no response, true/false/absent/invalid transfer flags, response/stage threshold crossings including whole-chunk overshoot, invalid identifiers, and local persistence failure). Verification MUST use controlled data and make zero SERNANP requests.
- **FR-018**: A live empty result MUST NOT be required for acceptance. The feature MUST NOT repeat or broaden live searches to find an empty result.
- **FR-019**: Reports MUST distinguish a query match, an empty result, an incomplete result, a source failure, and a local persistence failure. A positive result establishes only the observed point/layer/query relationship. The feature MUST NOT make product risk, district coverage, ownership, buildability, purchase-safety, or future service-reliability conclusions.
- **FR-020**: Candidate-acquisition observations MUST record request outcome, elapsed time, received and preserved body byte counts, available HTTP facts, decoding/parsing/response-shape outcomes, returned feature count when structurally available, candidate-set transfer-flag presence and raw value, and descriptive geometry characteristics. For each returned feature, geometry observations MUST distinguish geometry member missing/null/object/other type; preserve the spatial-reference declaration as observed; report `rings` member presence/type, ring count, coordinate-position count and position dimensions when safely countable; and report an extent only when every coordinate is a finite numeric pair and the calculation is purely descriptive. They MUST NOT infer polygon components, ring roles, topology validity, geometric eligibility, point suitability, or geographic accuracy. If an immutable candidate package is created for one structurally observed feature, it is an unapproved source snapshot only, not an eligibility or human-approval assertion. Acquisition MUST NOT derive a point or record human approval and MUST remain independently testable without a selected derivation algorithm or projection dependency.

### Stage Sequence (Stage 1 Accepted; Stages 2–4 Draft)

1. **Candidate acquisition and observation**: a separately authorized, bounded source stage obtains at most one candidate per layer, preserves the original response bytes, and records request/body outcomes and structural observations. It makes no point query and does not certify geometry topology.
2. **Offline inspection, point preparation and independent verification**: only after acquisition, inspect the preserved candidate geometries and compare bounded derivation approaches. A selected method, projection policy, topology handling, and numerical acceptance policy must be reviewed before use. Derive and independently verify the exact serialized point; human review is required. Unsupported geometry is a valid unresolved research outcome.
3. **Separately authorized point queries**: only reviewed candidate/point packages may enter this stage. It has its own explicit authorization and the existing per-attempt timeout and request ceiling.
4. **Findings and design follow-up**: report source observations and unresolved feasibility, record supported and unsupported cases, and identify any needed specification/design revisions. Do not search for replacement candidates or infer territorial/product conclusions.

### Draft deterministic validation and later-stage limits proposal

FR-008 wording retains `anp_nomb` as an original source attribute of unconfirmed semantics, not a verified display label. Stage 1 records its observed source value and type without inferring meaning.

For point responses, accept only a complete body with 2xx status, strict UTF-8 and JSON success, a non-array object root, an own `features` array, and each feature as a non-array object with an own non-array `attributes` object containing the exact requested keys `objectid` and `anp_nomb`. Explicit null `anp_nomb` is retained; a missing requested key or unexpected attribute key makes shape invalid. Preserve each row's exact `objectid` and `anp_nomb` JSON values when representable; raw body bytes remain authoritative. An identity is eligible for equality only as a nonnegative safe-integer number; strings, fractions, negative values, and unsafe integers are `identifier_invalid`, with no coercion. For unsafe numeric tokens do not expose JSON.parse's rounded value as exact. Invalid identifiers make the query result incomplete and the expected-positive check incomplete, while all valid observed rows remain preserved. An unexpected `anp_nomb` type is preserved and flagged but does not alone block OID identity matching; missing `anp_nomb` is a shape error. A malformed row makes shape interpretation invalid while already observed valid rows remain preserved. An own top-level `error` property is an ArcGIS error regardless of value/truthiness. Shape/HTTP/ArcGIS errors are `not_interpretable`; body interruption or a response/stage read-stop threshold is `not_run`; transfer-limit, invalid identifier, and feature-limit outcomes are `incomplete`.

Record `exceededTransferLimit` by own-property presence: absent; boolean false; boolean true; or invalid with the original JSON value preserved. Any present non-boolean is `transfer_limit_flag_invalid`. For point-query results, true or invalid makes the result incomplete/unresolved, even if valid rows are retained; true with zero rows is not empty. Candidate acquisition records this set-level state independently from its structural observations; true or invalid does not discard a single observed geometry object, and false or absent does not establish source-set completeness. Eligibility, ring/component interpretation, and CRS support are evaluated later offline. Do not paginate. More than one candidate feature violates the one-feature selection contract and leaves the acquisition observation unresolved.

For accepted Stage 1 candidate acquisition, the response read-stop threshold is 16 MiB per response and the aggregate acquisition-stage threshold is 32 MiB. Preserve every complete chunk delivered, including a crossing chunk; record threshold scope/value and overshoot, stop requesting further chunks, mark capture incomplete and skip interpretation after a threshold. The crossing chunk and already in-flight data may exceed the threshold; these are not hard memory, network-transfer, or storage bounds. This preserves FR-011's all-delivered-bytes requirement and does not revise SC-002. For the later point-query stage, 8 MiB per response, 16 MiB per stage, and `resultRecordCount=5000` remain Draft proposals; the saved server maximum of 200,000 is not the selected operational limit. None of the point-stage proposals is accepted here.

### Key Entities

- **Candidate Package**: An immutable, unapproved source-feature snapshot linked to acquisition evidence. It preserves source geometry/provenance but does not assert geometry eligibility, contain a derived point, or represent human approval; offline derivation and review are separate records.
- **Point-Query Attempt**: One explicitly authorized attempt associated with an approved layer, reviewed point inputs, query parameters, per-attempt timeout, consultation time, observed request/body stages, and available HTTP facts.
- **Query Observation**: The parsed and validated response interpretation, including an empty or matched result, any ArcGIS error, transfer-limit state, and limits on what the observation establishes.
- **Query Evidence Set**: Query-specific preserved response bytes and records, linked to the candidate and attempt without modifying feature 002 metadata evidence.
- **Stage Authorization**: Richard's explicit approval for a bounded candidate-geometry acquisition or point-query stage, including its scope and request limit.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of live point-query attempts are linked to the reviewed candidate geometry, point, coordinate reference system, derivation, layer, query parameters, and separate stage authorization; missing inputs block the attempt.
- **SC-002**: 100% of complete response-body chunks delivered to the application are preserved unchanged, including a complete threshold-crossing chunk; the received and preserved byte counts agree, with threshold and any overshoot recorded. Attempts with no response do not fabricate response facts or body evidence.
- **SC-003**: Every required controlled offline scenario listed in FR-017 has a distinct expected outcome, and the verification makes zero live source requests.
- **SC-004**: Every complete transfer-limited response preserves observed matches while remaining incomplete; every empty result is reported without a coverage or risk conclusion.
- **SC-005**: Every reported positive result is limited to its observed point, layer, and query, with no product risk, coverage, ownership, buildability, or purchase-safety conclusion.
- **SC-006**: Query evidence is distinguishable from feature 002 evidence, and no existing feature 002 record is overwritten or reclassified.
- **SC-007**: For every candidate-acquisition attempt, the persisted layer record and body (when a response was received) preserve the actual request outcome, elapsed time, byte counts, response structure, transfer-flag state, and available geometry structural observations. No acquisition result claims topology validity or point readiness; a persisted valid empty response remains distinguishable from a persisted source failure and from local persistence failure.

## Assumptions

- Feature 002 remains accepted and unchanged. Its explicit per-attempt timeout behavior, source-observation distinctions, original-byte preservation, and exclusive evidence principles are the starting context for this feature.
- The saved feature 002 metadata observations describe layers 1 and 8 as polygon Feature Layers with Query capability and source spatial reference WKID 4326 at the time of those observations; they do not prove current availability or point-query behavior.
- Candidate geometry and point inputs are research fixtures derived from official source geometry, not user project locations. Their exact identities and coordinates are intentionally not specified in this draft.
- Every candidate-geometry acquisition and every point-query stage remains a separate live research action requiring explicit authorization; acceptance of this specification does not authorize requests.
- A controlled empty response is sufficient for offline empty-result verification; no live empty result is required.

## Resolved Scope Decisions

- Candidate acquisition is limited to one feature per layer and is separate from offline derivation and human review. The candidate-set transfer flag and individual geometry structural observation are independent states. The point-derivation method, projection, tolerances, dependency, and point-stage byte/feature limits remain proposals requiring review; no live point query may proceed before the candidate geometry, derivation, and point are reviewed.
- Candidate acquisition is an independently reviewable first stage. It reports request outcomes, bytes, response structure, and structural geometry characteristics only; it does not require or imply a chosen point-preparation algorithm, projection library, topology verdict, or general numerical-error policy. Those choices follow inspection of the preserved geometries.
- The aggregate request ceiling is four source requests: at most one candidate acquisition and one point query for each of layers 1 and 8. Each stage requires separate explicit live authorization. Retries, pagination, continuation, and reassignment of unused requests are out of scope.
- Point-query output is limited to the saved metadata fields `objectid` and `anp_nomb`, with no returned geometry. `objectid` is an OID identifier; `anp_nomb` remains an original source attribute of unconfirmed meaning. Point-stage feature limits and response/stage read-stop thresholds require later acceptance; the candidate-acquisition thresholds are accepted separately.

### Richard's Scoped Acceptance

Richard accepts Stage 1 candidate acquisition and observation only. The accepted decisions are: one GET per approved `/query` endpoint for layers 1 then 8, sequentially, using `URLSearchParams` and exactly the fixed parameters `where=1=1`, `outFields=objectid,anp_nomb`, `returnGeometry=true`, `returnIdsOnly=false`, `returnCountOnly=false`, `orderByFields=objectid ASC`, `resultRecordCount=1`, and `f=json`; required CLI arguments `--stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>`; the Feature 002 timeout integer range with an independent timer through each body read and no default; 16 MiB per-response and 32 MiB acquisition-stage read-stop thresholds; structural observation without topology/eligibility/point claims; query-specific exclusive evidence with bodies/snapshots before records and manifest last; and the documented Stage 1 exit codes in the CLI contract.

The authorization reference is documentary and does not itself authorize a live request. This acceptance authorizes recording these decisions and generating Stage 1 tasks only. It does not authorize implementation or live execution, accept the entire Feature 003 plan, select geometry dependencies, or accept stages 2–4. Stages 2–4 and all point-query limits remain Draft; live execution requires separate explicit authorization.

## Out of Scope

- Territorial or district coverage determination, risk scoring, alert severity, or selection of a product control.
- Point queries against layers other than 1 and 8, layer-wide downloads, broad candidate searches, or repeated searching for a live empty result.
- User project or lot coordinates, project-boundary inference, ownership, legal determinations, buildability, or purchase-safety conclusions.
- Authentication implementation, access-control bypass, automatic retries, automatic pagination, and source reliability conclusions.
- Production connectors, application interfaces, storage services, dependency installation, deployment, or changes to feature 002 evidence.

