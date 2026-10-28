# Module Contracts: SERNANP Point-Query Feasibility

**Status**: Draft — proposed internal interfaces; no code implemented.  
**References**: [plan.md](../plan.md), [data-model.md](../data-model.md), [CLI contract](./cli.md), [Feature 003 spec](../spec.md).

These contracts keep source access, geometry derivation, result interpretation, orchestration, and persistence separate. They do not modify or extend Feature 002 interfaces or evidence schemas.

## Approved Source Boundary

Only internally assembled operations for MapServer layers 1 and 8 are accepted:

```text
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1/query
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8/query
```

No API accepts a caller-supplied source URL, layer ID outside 1/8, credentials, arbitrary SQL, discovery endpoint, or service path. GET/POST choice and request encoding must be verified in implementation planning against the accepted URL/length constraints; no method may change the fixed request semantics or request ceiling.

## Request Module

Proposed file: `scripts/sernanp-spatial-query-request.js`.

Responsibilities:

- Resolve one of the two fixed layer query operations internally.
- Accept only the stage-specific fixed parameter set and an explicit `timeoutMs`.
- Issue exactly one source request for each attempted layer; no retries or pagination.
- Keep an application timer and cancellation active through response-body reading. Preserve response bytes exactly, including empty and interrupted bodies. Proposed per-response and stage read-stop thresholds stop further chunk requests only after preserving every complete chunk delivered to the application, including the full crossing chunk. Record received/preserved counts, threshold scope/value, and overshoot; mark the capture incomplete and skip interpretation. A crossing chunk may overshoot the threshold; thresholds are not hard memory, network-transfer, or storage bounds. These numeric thresholds remain proposals and do not change FR-011/SC-002.
- Return requested layer, exact parameters, consultation time, elapsed time, observed stage, HTTP facts, bytes, completeness, and request/body findings. Never return a live response or stream.
- Distinguish no response, headers with incomplete body, and completed body. Preserve HTTP facts and partial bytes even after later failures.
- Keep fetch/timers/clocks replaceable for deterministic tests. The request boundary does not decode JSON or decide result validity.

### Candidate Request Parameters

`where=1=1`, `outFields=objectid,anp_nomb`, `returnGeometry=true`, `returnIdsOnly=false`, `returnCountOnly=false`, `orderByFields=objectid ASC`, `resultRecordCount=1`, `f=json`.

The response must yield at most one feature. Any extra feature violates the one-feature contract. Preserve `exceededTransferLimit` separately from geometry eligibility: exactly one feature with individually usable geometry may be packaged for offline review even when the set flag is true or invalid; the package remains labeled set-incomplete/unknown. Zero features is retained and unresolved. No next candidate is requested.

### Point Query Parameters

`where=1=1`, `geometry=<serialized reviewed ArcGIS point JSON>`, `geometryType=esriGeometryPoint`, `inSR=<reviewed source WKID>`, `spatialRel=esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, `returnIdsOnly=false`, `returnCountOnly=false`, `resultRecordCount=5000` (proposed), `f=json`.

The point's source CRS must match the reviewed candidate package; saved evidence indicates WKID 4326. `objectid` is the OID identifier; `anp_nomb` is an original string source attribute with unconfirmed semantics, not an official name or verified display label. Preserve both raw JSON values and types; only nonnegative safe-integer numbers participate in OID equality. Proposed stop thresholds are 16 MiB per candidate response/32 MiB candidate stage and 8 MiB per point response/16 MiB point stage. Preserve the entire chunk that reaches or crosses a threshold and record received/preserved counts and overshoot; do not slice or report bytes from that delivered chunk as omitted. Stop requesting further chunks, mark incomplete/threshold-stopped, and skip decoding/parsing. The thresholds remain unaccepted numeric proposals and are not hard memory, network-transfer, or storage bounds.

## Geometry Derivation and Review Boundary

Proposed file: `scripts/sernanp-candidate-geometry.js`.

The operation accepts only a preserved, eligible candidate package and produces a proposal containing the candidate point and complete method provenance. It makes no requests and writes no files itself.

Proposed method for review: deterministic polylabel/pole-of-inaccessibility search, per polygon component with holes included, in a documented suitable projected CRS. Stable part order and coordinate tie-breaks resolve equal clearances. A separate verifier checks the exact serialized source-CRS point as strictly interior, outside every hole and boundary, and beyond reviewed tolerance. The derivation must fail closed for unsupported `curveRings`, invalid topology, unhandled CRS/transform, non-finite values, insufficient boundary clearance, or any verifier disagreement.

The method package and transform are not accepted dependencies. Review license, maintenance, Node ESM compatibility, transitive dependencies, numeric precision, holes/multipart behavior, and determinism before installation. Human review must approve the original geometry, source identity/CRS, derivation/method/version, exact point/query coordinates, independent verification, and provenance. No point request can run before that review. Changed source geometry, method, CRS, or coordinates invalidate approval.

## Query Interpretation Module

Proposed file: `scripts/sernanp-query-interpretation.js`.

Responsibilities:

- Operate only on completed body bytes returned by the request boundary; incomplete bodies remain decode/parse/validation `not_run`.
- Strictly decode and parse while preserving the original bytes.
- Recognize own `error` properties without relying on truthiness; preserve the original ArcGIS error value.
- Validate the expected ArcGIS query feature-set shape and each returned feature's attributes.
- Preserve each `objectid` and `anp_nomb` JSON value and type. `anp_nomb` semantics remain unknown; this does not block OID identity checking.
- Record own `exceededTransferLimit` presence and exact value as true, false, absent, or invalid; never coerce. For point results true/invalid means incomplete. Candidate-set state does not independently invalidate a usable single candidate geometry.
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

The core exposes separate candidate-stage and point-stage operations. It never invokes one after the other. Each stage processes eligible layer attempts sequentially (1, then 8), passes the timeout independently, and persists each observation before beginning the next request. Continue after a source failure only when its available outcome was persisted. Stop on a local persistence/execution failure. Point stage requires an already persisted, human-approved candidate package and derivation record for each attempted layer.

The direct entry handles CLI reporting only when the actual module is invoked directly. Importing either module is side-effect free. Dependencies for requests, clock/timers, geometry, evidence, and output are replaceable in tests. Console output is bounded; raw bodies, credentials, and full proxy URLs are never printed.

## Error Ownership

- Transport/HTTP/body failures belong to the request outcome.
- UTF-8/JSON/ArcGIS shape, ArcGIS error, and transfer-limit interpretation belong to the interpretation result.
- Unsupported source geometry, CRS, point derivation, or independent verification belongs to candidate preparation/review; it does not become a source-query failure.
- Configuration, human approval gate, and local persistence failures belong to the stage/CLI result.
- The same observed event is not deduplicated by matching message strings. Preserve boundary findings in their original order.
- No state implies district coverage, territorial risk, project/lot overlap, purchase safety, or permanent source availability.
