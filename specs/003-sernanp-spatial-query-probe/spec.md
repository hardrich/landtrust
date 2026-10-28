# Feature Specification: SERNANP Point-Query Feasibility

**Feature Branch**: `003-sernanp-spatial-query-probe`

**Created**: 2026-10-27

**Status**: Draft — proposals revised; Richard review required

**Input**: User description: Evaluate bounded point-query feasibility for SERNANP layers 1 and 8, preserving query inputs, original responses, provenance, interpretation, and limitations.

## User Scenarios & Testing

### User Story 1 — Prepare and review a candidate point (Priority: P1)

Richard prepares a candidate source polygon and a point derived from that source geometry for one of the two approved SERNANP layers. He reviews the original geometry, feature identity, coordinate reference system, point, and derivation before authorizing any point query.

**Why this priority**: A point-query result is meaningful only if the test location and its relationship to source geometry are traceable and reviewed before the query is made.

**Independent Test**: Using controlled candidate packages, verify that incomplete or unreviewed geometry, point, coordinate reference system, or derivation prevents a point-query stage from starting.

**Acceptance Scenarios**:

1. **Given** an explicitly authorized candidate-geometry acquisition stage, **When** the approved candidate source response is received, **Then** the feature preserves it for review and does not issue a point query in that stage.
2. **Given** a candidate geometry and derived point whose provenance and review are complete, **When** Richard separately authorizes the point-query stage, **Then** the query uses only the reviewed layer and point inputs.
3. **Given** a missing, rejected, or changed candidate geometry, point, coordinate reference system, or derivation, **When** a point-query stage is requested, **Then** no source point query is made until the changed candidate is reviewed and explicitly authorized.

### User Story 2 — Observe a bounded point query (Priority: P1)

Richard authorizes a separate point-query stage for the reviewed candidate inputs and an explicit timeout for each attempt. The observation reports only what the approved layer returned for that point and query.

**Why this priority**: The research goal is to determine whether the approved layers can return point-intersection observations under recorded, reviewable inputs.

**Independent Test**: With controlled response outcomes, verify that point inputs, requested layer, timeout, response facts, and retained bytes remain associated with the correct attempt and that no unapproved stage starts.

**Acceptance Scenarios**:

1. **Given** an explicitly authorized point-query stage with reviewed inputs and valid per-attempt timeout configuration, **When** it runs, **Then** it queries only approved SERNANP layers 1 and 8 using the reviewed point-intersection semantics.
2. **Given** a successful complete response with a valid feature-set shape and one or more matches, **When** it is interpreted, **Then** the observation records the returned matches as a result for that point, layer, and query only.
3. **Given** a successful complete response with a valid feature-set shape and no matches, **When** it is interpreted, **Then** the observation records an empty result without claiming coverage or absence of risk.

### User Story 3 — Preserve and explain every outcome (Priority: P1)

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
- **FR-003**: Candidate acquisition MUST be followed by a separate offline derivation and human-review stage. At most one candidate polygon MAY be acquired per layer. Before a live point query is authorized, the candidate package MUST identify the source feature and preserve enough provenance to review its source geometry, source reference, coordinate reference system, derived point, derivation, and consultation facts. Planning MUST research and propose a method for deriving and independently checking a strictly interior point, including handling holes, multipart geometries, and boundaries. No geospatial dependency may be selected without review. The candidate geometry, derivation, and point MUST be reviewed before a point query; an unusable candidate leaves that layer unresolved and MUST NOT trigger automatic acquisition of another candidate.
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
- **FR-017**: Controlled offline verification MUST cover positive, empty, malformed, unexpected-shape, ArcGIS-error, HTTP-error, interrupted-body, timeout, no-response, true/false/absent/invalid transfer flags, candidate-set limitation with independently eligible geometry, response and stage threshold crossings including whole-chunk overshoot, invalid identifiers, and local-persistence-failure outcomes without contacting SERNANP.
- **FR-018**: A live empty result MUST NOT be required for acceptance. The feature MUST NOT repeat or broaden live searches to find an empty result.
- **FR-019**: Reports MUST distinguish a query match, an empty result, an incomplete result, a source failure, and a local persistence failure. A positive result establishes only the observed point/layer/query relationship. The feature MUST NOT make product risk, district coverage, ownership, buildability, purchase-safety, or future service-reliability conclusions.

### Draft deterministic validation and limits proposal (not accepted)

FR-008 wording refinement: the earlier “label field” description is replaced with “original source attribute of unconfirmed semantics.” This retains the same requested field but no longer claims it is a verified display label; Richard's review remains pending.

For point responses, accept only a complete body with 2xx status, strict UTF-8 and JSON success, a non-array object root, an own `features` array, and each feature as a non-array object with an own non-array `attributes` object containing the exact requested keys `objectid` and `anp_nomb`. Explicit null `anp_nomb` is retained; a missing requested key or unexpected attribute key makes shape invalid. Preserve each row's exact `objectid` and `anp_nomb` JSON values when representable; raw body bytes remain authoritative. An identity is eligible for equality only as a nonnegative safe-integer number; strings, fractions, negative values, and unsafe integers are `identifier_invalid`, with no coercion. For unsafe numeric tokens do not expose JSON.parse's rounded value as exact. Invalid identifiers make the query result incomplete and the expected-positive check incomplete, while all valid observed rows remain preserved. An unexpected `anp_nomb` type is preserved and flagged but does not alone block OID identity matching; missing `anp_nomb` is a shape error. A malformed row makes shape interpretation invalid while already observed valid rows remain preserved. An own top-level `error` property is an ArcGIS error regardless of value/truthiness. Shape/HTTP/ArcGIS errors are `not_interpretable`; body interruption or a response/stage read-stop threshold is `not_run`; transfer-limit, invalid identifier, and feature-limit outcomes are `incomplete`.

Record `exceededTransferLimit` by own-property presence: absent; boolean false; boolean true; or invalid with the original JSON value preserved. Any present non-boolean is `transfer_limit_flag_invalid`. A true or invalid flag makes the result incomplete/unresolved, even if valid rows are retained. True with zero rows is not empty. A candidate geometry may independently be eligible when exactly one returned feature has a valid identifier and supported polygon/CRS, even if the candidate-set flag is true or invalid; retain the separate candidate-set state and disclose that the candidate set is incomplete/unknown. Do not paginate. More than one candidate feature violates the one-feature selection contract and leaves the candidate unresolved.

Draft limits for review: candidate response threshold 16 MiB per request and 32 MiB total for the two-layer acquisition stage; point response threshold 8 MiB per request and 16 MiB total for the two-layer point stage. Point queries request at most 5,000 features (`resultRecordCount=5000`), below the saved server maximum of 200,000. The 5,000 proposal is a conservative test bound; based on the saved 150-character `anp_nomb` field and numeric OID, even worst-case JSON escaping leaves margin under 8 MiB, but this is not an empirical source-size guarantee. A threshold stops further body reading only after preserving every complete chunk already delivered, including the crossing chunk. Record received/preserved byte counts, threshold scope and value, and any overshoot; mark capture incomplete, skip interpretation and report `response_byte_threshold_reached`. The crossing chunk may exceed the threshold, and already in-flight data may still be delivered; these application-level stop thresholds are not hard memory, network-transfer, or storage bounds. They preserve FR-011's all-delivered-bytes requirement and do not revise SC-002's byte-preservation criterion. All figures remain proposals pending review.

### Key Entities

- **Candidate Geometry Package**: A reviewed source-feature candidate and its preserved geometry provenance, coordinate reference system, derived point, derivation description, and approval state.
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

## Assumptions

- Feature 002 remains accepted and unchanged. Its explicit per-attempt timeout behavior, source-observation distinctions, original-byte preservation, and exclusive evidence principles are the starting context for this feature.
- The saved feature 002 metadata observations describe layers 1 and 8 as polygon Feature Layers with Query capability and source spatial reference WKID 4326 at the time of those observations; they do not prove current availability or point-query behavior.
- Candidate geometry and point inputs are research fixtures derived from official source geometry, not user project locations. Their exact identities and coordinates are intentionally not specified in this draft.
- Every candidate-geometry acquisition and every point-query stage remains a separate live research action requiring explicit authorization; acceptance of this specification does not authorize requests.
- A controlled empty response is sufficient for offline empty-result verification; no live empty result is required.

## Resolved Scope Decisions

- Candidate acquisition is limited to one polygon feature per layer and is separate from offline derivation and human review. The candidate-set transfer flag and single-feature geometry eligibility are independent states. The point-derivation method, projection, tolerances, dependency, and byte/feature limits remain proposals requiring review; no live point query may proceed before the candidate geometry, derivation, and point are reviewed.
- The aggregate request ceiling is four source requests: at most one candidate acquisition and one point query for each of layers 1 and 8. Each stage requires separate explicit live authorization. Retries, pagination, continuation, and reassignment of unused requests are out of scope.
- Point-query output is limited to the saved metadata fields `objectid` and `anp_nomb`, with no returned geometry. `objectid` is an OID identifier; `anp_nomb` remains an original source attribute of unconfirmed meaning. Proposed lower feature limits and response/stage read-stop thresholds require acceptance.

These decisions bound the scope but do not authorize live requests. Planning remains responsible for proposing and reviewing the derivation method and resolving supported point-query response limits.

## Out of Scope

- Territorial or district coverage determination, risk scoring, alert severity, or selection of a product control.
- Point queries against layers other than 1 and 8, layer-wide downloads, broad candidate searches, or repeated searching for a live empty result.
- User project or lot coordinates, project-boundary inference, ownership, legal determinations, buildability, or purchase-safety conclusions.
- Authentication implementation, access-control bypass, automatic retries, automatic pagination, and source reliability conclusions.
- Production connectors, application interfaces, storage services, dependency installation, deployment, or changes to feature 002 evidence.

