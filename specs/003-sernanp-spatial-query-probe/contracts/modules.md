# Module Contracts: SERNANP Point-Query Feasibility

**Status**: Stage 1 candidate-acquisition behavior accepted by Richard; internal interfaces remain Draft pending implementation review. Later-stage contracts remain Draft.
**References**: [plan.md](../plan.md), [data-model.md](../data-model.md), [CLI contract](./cli.md), [Feature 003 spec](../spec.md).

These contracts keep source access, geometry derivation, result interpretation, orchestration, and persistence separate. They do not modify or extend Feature 002 interfaces or evidence schemas.

## Approved Source Boundary

Only internally assembled operations for MapServer layers 1 and 8 are accepted:

```text
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1/query
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8/query
```

No API accepts a caller-supplied source URL, layer ID outside 1/8, credentials, arbitrary SQL, discovery endpoint, or service path. For Stage 1, issue GET requests encoded with `URLSearchParams`; this choice is accepted and does not change the fixed request semantics or request ceiling.

## Request Module

Proposed file: `scripts/sernanp-spatial-query-request.js`.

Responsibilities:

- Resolve one of the two fixed layer query operations internally.
- Accept only the stage-specific fixed parameter set and an explicit `timeoutMs`.
- Issue exactly one source request for each attempted layer; no retries or pagination.
- Keep an application timer and cancellation active through response-body reading. Preserve response bytes exactly, including empty and interrupted bodies. For Stage 1, accepted per-response and stage read-stop thresholds stop further chunk requests only after preserving every complete chunk delivered to the application, including the full crossing chunk. Record received/preserved counts, threshold scope/value, and overshoot; mark the capture incomplete and skip interpretation. A crossing chunk may overshoot the threshold; thresholds are not hard memory, network-transfer, or storage bounds. Candidate acquisition uses 16 MiB per response and 32 MiB per stage; point-stage values remain proposals. This does not change FR-011/SC-002.
- Return requested layer, exact parameters, consultation time, elapsed time, observed stage, HTTP facts, bytes, completeness, and request/body findings. Never return a live response or stream.
- Distinguish no response, headers with incomplete body, and completed body. Preserve HTTP facts and partial bytes even after later failures.
- Keep fetch/timers/clocks replaceable for deterministic tests. The request boundary does not decode JSON or decide result validity.

### Candidate Request Parameters

`where=1=1`, `outFields=objectid,anp_nomb`, `returnGeometry=true`, `returnIdsOnly=false`, `returnCountOnly=false`, `orderByFields=objectid ASC`, `resultRecordCount=1`, `f=json`.

The request asks for at most one feature; a response with multiple features is preserved and reported as a selection-contract violation, with no feature selected after the response. The acquisition observer records transfer-flag state independently from the returned feature. A true or invalid flag does not discard a structurally observed single feature; absent/false does not establish coverage or topology validity. Zero features is retained; it is `empty` only when the response is otherwise complete/valid and the flag is false or absent. No next candidate is requested.

### Candidate Observation Contract

The candidate-acquisition interpreter operates only on completely captured response bytes. It decodes/parses complete bodies and reports response structure even when HTTP status is unsuccessful, while retaining the independent HTTP failure. A structurally expected response has a non-array object root with an own `features` array; each feature is a non-array object with an own non-array `attributes` object, and requested attribute-key presence is recorded separately from its values. It records decoding, JSON parsing, response shape, feature count, candidate-set flag presence/value, and per-feature own-key presence plus original `objectid`/`anp_nomb` values and types, with one ordered structural geometry observation per returned feature. A missing requested key is a response-shape defect; present values are not type-normalized. It may create an immutable, unapproved `candidate-package.json` and extracted geometry snapshot only for a complete, captured 2xx, parsed non-ArcGIS-error response with exactly one feature object and a non-null object geometry member, even if another structural finding means the stage criterion is not passed. The original ArcGIS error value is retained as a finding when an own root `error` exists; such a response does not yield a package. A snapshot does not assert identifier eligibility, recognized CRS, polygon validity, ring roles, topology, point suitability, or human approval. Each geometry observation includes member kind, raw spatial-reference declaration, `rings` member kind/count, coordinate-position count/dimensions when safely countable, and extent only when all coordinates are finite numeric pairs. Do not infer components, ring roles, closure validity, self-intersection, or topology.

Use distinct outcomes: `candidate_observed`, `empty`, request/timeout/HTTP/body/threshold/decode/parse/ArcGIS/shape failures, `candidate_selection_contract_violated`, `candidate_set_incomplete`, and `geometry_not_structurally_observable`. Preserve overlapping findings. A valid empty observation is a complete expected-shape response with zero features and transfer flag false/absent. Zero features with transfer true/invalid is incomplete, not empty. Keep source and interpretation outcomes separate from local persistence failure.

### Point Query Parameters

`where=1=1`, `geometry=<serialized reviewed ArcGIS point JSON>`, `geometryType=esriGeometryPoint`, `inSR=<reviewed source WKID>`, `spatialRel=esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, `returnIdsOnly=false`, `returnCountOnly=false`, `resultRecordCount=5000` (proposed), `f=json`.

The point's source CRS must match the reviewed candidate package; saved evidence indicates WKID 4326. `objectid` is the OID identifier; `anp_nomb` is an original string source attribute with unconfirmed semantics, not an official name or verified display label. Preserve both raw JSON values and types; only nonnegative safe-integer numbers participate in OID equality. Candidate acquisition thresholds are accepted at 16 MiB per response/32 MiB per stage. Point thresholds of 8 MiB per response/16 MiB per stage remain proposals. Preserve the entire chunk that reaches or crosses a threshold and record received/preserved counts and overshoot; do not slice or report bytes from that delivered chunk as omitted. Stop requesting further chunks, mark incomplete/threshold-stopped, and skip decoding/parsing. Thresholds are not hard memory, network-transfer, or storage bounds.

## Geometry Derivation and Review Boundary

Proposed file: `scripts/sernanp-candidate-geometry.js`.

The operation accepts only a preserved, unapproved acquisition snapshot and produces a proposed point plus method provenance only after the candidate geometries have been inspected and a bounded approach selected. It makes no requests. Acquisition does not perform this operation or determine whether its input is eligible.

No derivation method is selected for this contract. Compare bounded methods only after inspecting the preserved candidate geometries. Any selected method must define supported inputs, holes/multipart/boundary behavior, CRS handling, work limit, independent verification, exact serialization, and fail-closed outcomes. The experiment's polylabel/projection/verifier approach remains one deferred alternative, not a prerequisite to acquisition.

The method package and transform are not accepted dependencies. Review license, maintenance, Node ESM compatibility, transitive dependencies, numeric precision, holes/multipart behavior, and determinism before installation. Human review must approve the original geometry, source identity/CRS, derivation/method/version, exact point/query coordinates, independent verification, and provenance. No point request can run before that review. Changed source geometry, method, CRS, or coordinates invalidate approval.

## Query Interpretation Module

Proposed file: `scripts/sernanp-query-interpretation.js`.

Responsibilities:

- Operate only on completed body bytes returned by the request boundary; incomplete bodies remain decode/parse/validation `not_run`.
- Strictly decode and parse while preserving the original bytes.
- Recognize own `error` properties without relying on truthiness; preserve the original ArcGIS error value.
- Validate the expected ArcGIS query feature-set shape and each returned feature's attributes.
- Preserve each `objectid` and `anp_nomb` JSON value and type. `anp_nomb` semantics remain unknown; this does not block OID identity checking.
- Record own `exceededTransferLimit` presence and exact value as true, false, absent, or invalid; never coerce. For point results true/invalid means incomplete. Candidate acquisition preserves the set flag independently from structural observation and never uses it to claim topology or set completeness.
- Require object root, own `features` array, and each row's non-array object `attributes`; malformed rows make shape invalid while retaining already observed valid rows. Missing requested attributes are distinct from explicit null. An own root `error` is an ArcGIS error regardless of its value.
- A response identity is eligible only as a nonnegative safe-integer JSON number; compare without coercion. Preserve invalid values and original body.
- Return `incomplete` with observed valid features for true/invalid transfer flags, even with zero features. Never paginate.
- Classify empty only for a complete, parseable, expected, non-error response with zero features and transfer flag false or absent. Empty is a valid observation but fails expected-positive verification.
- Candidate identity passes only on exact safe-integer OID equality; a valid response lacking the candidate OID remains an observation but does not pass expected-positive verification.

The module has no network, clock, filesystem, console, or process side effects.

## Evidence Module

Proposed file: `scripts/sernanp-spatial-query-evidence.js`.

Operations prepare an exclusive stage directory and persist its records using a replaceable filesystem boundary. Use a distinct root and fixed Feature 003 filenames. Write a response body before the record referencing it, and write the stage manifest only after all attempted records are persisted. Collisions and write/close errors report path and original cause. Preserve partial and earlier files. No retry, overwrite, repair, or automatic cleanup is allowed. The evidence module does not request or interpret source data.

## Orchestration and Entry Point

Proposed files: `scripts/sernanp-spatial-query-probe-core.js` and native ESM entry `scripts/sernanp-spatial-query-probe.js`.

The core exposes separate candidate-acquisition, offline derive/review, and point-query operations; it never invokes a later stage automatically. Stage 1 processes both approved layers sequentially (1, then 8), passes the explicit timeout independently, and persists each available source observation before beginning the next request. Continue after a source failure only when its available outcome was persisted. Stop on local persistence/execution failure or when the accepted stage byte threshold prevents the next attempt; do not fabricate an unattempted layer record. Acquisition may create an immutable unapproved source snapshot for one structurally observed feature but does not decide topology/eligibility or derive a point. Offline preparation is selected after inspecting those snapshots. Point stage requires a separately reviewed candidate package, derivation, and human decision for each attempted layer.

The direct entry handles CLI reporting only when the actual module is invoked directly. Importing either module is side-effect free. Dependencies for requests, clock/timers, geometry, evidence, and output are replaceable in tests. Console output is bounded; raw bodies, credentials, and full proxy URLs are never printed.

## Error Ownership

- Transport/HTTP/body failures belong to the request outcome.
- UTF-8/JSON/ArcGIS shape, ArcGIS error, and transfer-limit interpretation belong to the interpretation result.
- Unsupported source geometry, CRS, point derivation, or independent verification belongs to candidate preparation/review; it does not become a source-query failure.
- Configuration, human approval gate, and local persistence failures belong to the stage/CLI result.
- The same observed event is not deduplicated by matching message strings. Preserve boundary findings in their original order.
- No state implies district coverage, territorial risk, project/lot overlap, purchase safety, or permanent source availability.
