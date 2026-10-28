# Research: SERNANP Point-Query Feasibility

**Status**: Draft — documentary research and local evidence review; no SERNANP request made for Feature 003.  
**Date**: 2026-10-27

## Decision Summary

| Topic | Draft decision | State |
| --- | --- | --- |
| Candidate choice | One fixed query per layer, ordered by `objectid ASC`, requesting `resultRecordCount=1`; no separate search and no replacement candidate | Proposed for Richard review |
| Point derivation | Deterministic pole-of-inaccessibility search per polygon component, then independent strict-interior and boundary-clearance verification on the exact serialized point | Proposed; dependency/CRS review required |
| Point query | Fixed MapServer layer Query operation, point geometry, explicit input CRS, point-intersection relation, only `objectid,anp_nomb`, no geometry, JSON | `anp_nomb` is an unconfirmed-semantics source attribute |
| Point feature cap | `resultRecordCount=5000` proposal, far below the saved 200,000 source maximum | Proposed operational limit; Richard review pending |
| Response read-stop thresholds | Candidate 16 MiB/request, 32 MiB/stage; point 8 MiB/request, 16 MiB/stage | Draft proposals; preserve all complete chunks delivered, record possible crossing-chunk overshoot, and retain FR-011/SC-002 unchanged |
| Candidate transfer state | Preserve `exceededTransferLimit`; assess the one returned geometry independently | A limited candidate set does not by itself invalidate its one geometry |
| Point transfer state | Strict boolean/absent/invalid classification; no pagination | A true or invalid flag prevents complete/matched/empty classification |

## Evidence Reviewed

The local Feature 002 evidence for execution `3e457406-f16f-40bb-8847-fb757ab386bb` was present and read without modification. The retained layer metadata bodies report for both layers:

- Polygon Feature Layer, source spatial reference WKID 4326.
- `maxRecordCount=200000`.
- `advancedQueryCapabilities.supportsPagination=true` and `supportsOrderBy=true`.
- `objectid` with type `esriFieldTypeOID`.
- `anp_nomb` with type `esriFieldTypeString`, alias `anp_nomb`, length 150.

The saved layer metadata has different `displayField` values (`anp_codi` for layer 1, `c_nomb` for layer 8) and no description for `anp_nomb`. The difference alone does not prove a conflict. Preserve `objectid` as an OID identifier and `anp_nomb` as an original string source attribute whose semantics are unconfirmed. Keep it in the requested/preserved field set as FR-008 directs; this uncertainty does not block the technical identity-match test. Do not call it an official name or verified display label.

The prior successful Feature 002 metadata execution establishes only that those particular metadata responses were received and parsed then. It does not establish current layer limits, current field semantics, point-query operation, point-query completeness, local coverage, or a suitable candidate geometry. No Feature 003 live request or point query was made.

## Official ArcGIS Query Contract

The SERNANP service is a MapServer, so the directly applicable reference is Esri's [Query (Map Service/Layer)](https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/). Esri documents the `geometry`, `geometryType`, `inSR`, `spatialRel`, `where`, `outFields`, `returnGeometry`, `orderByFields`, `resultRecordCount`, and `f` parameters. For this scope:

- `geometry`: an ArcGIS point JSON object containing `x`, `y`, and `spatialReference`, or documented point short syntax. JSON object form is proposed so the CRS is explicit and the exact input is readily recorded.
- `geometryType=esriGeometryPoint`.
- `inSR=4326`, matching the reviewed point and the saved source spatial reference. If the candidate metadata or reviewed derivation identifies another CRS, stop and resolve the mismatch rather than assuming 4326.
- `spatialRel=esriSpatialRelIntersects`, explicitly specifying the accepted point-intersection semantics.
- `where=1=1` to avoid an attribute filter; this is not a location discovery step. The spatial filter is the reviewed point.
- `outFields=objectid,anp_nomb`; `objectid` is the OID identifier and `anp_nomb` is a retained source attribute with unconfirmed semantics.
- `returnGeometry=false` so response features contain attributes only; the candidate polygon is preserved separately.
- `returnIdsOnly=false`, `returnCountOnly=false`, and `f=json` to request a feature-set JSON response rather than only an ID list, count, or HTML page.
- `resultRecordCount=5000` proposed for a point query, below the saved `maxRecordCount=200000`; it is a deliberately smaller operational test cap, not a source maximum. For candidate acquisition use `resultRecordCount=1`.

Esri documents that `inSR` declares the input geometry CRS and that the default spatial relation is intersects; the request will nevertheless provide both explicitly. The geometry JSON format is described in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). Esri documents that `resultRecordCount` is subject to `supportsPagination` and cannot exceed the layer's `maxRecordCount`; the saved snapshot advertises pagination and 200,000. Esri's Query documentation also describes result-type-specific record limits. This proposal omits `resultType`, so the saved default `maxRecordCount` is the applicable snapshot value. These saved properties can become stale; without an extra metadata request (which would exceed the accepted request budget), current capability drift must leave the stage unresolved.

The saved 200,000 is a source feature-count maximum, not a request count or byte limit. Propose a 5,000 point result cap. This is a bounded diagnostic allowance for multiple matches and is below the source maximum. The saved `anp_nomb` maximum length (150) and OID type suggest a conservative 8 MiB allowance for 5,000 compact JSON attribute rows, but actual body serialization and service behavior are unmeasured. Propose application read-stop thresholds of 8 MiB per point response and 16 MiB for the two-layer stage. For candidate acquisition propose 16 MiB per response and 32 MiB per stage because geometry vertex counts are not bounded by one feature. These thresholds stop further body reads only after retaining every complete chunk delivered to the application. The complete threshold-crossing chunk is preserved and may overshoot the threshold; record received/preserved byte counts, threshold scope and value, and overshoot. Stop further chunk requests, leave capture incomplete, and skip decoding/parsing. A reached stage threshold also prevents starting another layer request. The thresholds trade the possibility of unresolved large responses for stopping continued acquisition, but do not impose hard memory, network-transfer, or storage bounds: a delivered chunk and in-flight data can exceed them. FR-011/SC-002's all-delivered-bytes requirement remains intact. Figures are engineering proposals, not measured source guarantees.

Response-byte handling alternatives for review:

| Alternative | Preservation and behavior | Tradeoff |
| --- | --- | --- |
| A. No local byte cap; stream directly to exclusive evidence file | Retain complete/partial bytes as observed; stream limits memory better than buffering | Disk use has no explicit ceiling, parsing a large complete body may consume substantial memory; request/feature caps do not bound bytes |
| B. Proposed application read-stop thresholds | Preserve every complete chunk delivered, including the full threshold-crossing chunk; record received/preserved counts, scope and overshoot; stop requesting more chunks, mark incomplete and skip interpretation | Preserves all bytes delivered to the application, but crossing chunks/in-flight data may exceed the threshold; not a hard memory, network-transfer, or storage bound |
| C. Hard response rejection using Content-Length before reading | If a trustworthy declared length exceeds cap, do not retain body; record response facts and local rejection | Content-Length may be absent, incorrect, or transfer-encoded; cannot replace streaming enforcement and preserves less evidence |

Recommendation for review is B with the stated thresholds because it stops continued body acquisition while preserving all complete chunks already delivered and provides an honest incomplete outcome. A remains the alternative if reading through completion is preferred; C may be an early optimization only, never the sole threshold policy. Thresholds do not promise a hard resource bound.

## Candidate-Acquisition Proposal

Use exactly one candidate-acquisition request for each approved layer, in layer order 1 then 8. This is the acquisition itself, not a preliminary discovery call:

| Parameter | Proposed value |
| --- | --- |
| `where` | `1=1` |
| `outFields` | `objectid,anp_nomb` |
| `returnGeometry` | `true` |
| `returnIdsOnly` | `false` |
| `returnCountOnly` | `false` |
| `orderByFields` | `objectid ASC` |
| `resultRecordCount` | `1` |
| `f` | `json` |

The saved metadata advertises order-by and pagination support; Esri documents `orderByFields` and `resultRecordCount`. The proposed selection is the lowest OID from that one ordered request; it is not representative or geographically relevant. Keep candidate-set transfer state separate from the one feature's geometry eligibility. If exactly one returned feature has a valid identifier and usable polygon/CRS, package it for offline review even when `exceededTransferLimit` is true or invalid; preserve and prominently disclose the incomplete/unknown set state. Zero features, more than one returned feature, source/HTTP/ArcGIS error, or unusable geometry leaves that layer unresolved. Never make another request or select a replacement.

Candidate output fields are specified by the current Feature 003 requirement. The raw body and response facts must be retained even when the candidate is rejected. Candidate selection cannot be adjusted after seeing an unusable result within this feature's request cap.

## Interior-Point Method Proposal

### Preferred Algorithm to Evaluate

Evaluate a pinned JavaScript implementation of the **pole of inaccessibility** (polylabel) algorithm. Its upstream description gives a deterministic iterative subdivision approach and an explicit precision parameter; it supports polygon ring arrays with outer rings and holes. Run it separately for each polygon component, including that component's hole rings. Select the candidate with greatest computed clearance; use source component order and then numeric coordinate order as stable tie-breakers. This avoids using an unchecked centroid and can locate a point in concave shapes away from holes and boundaries. See the [Mapbox polylabel algorithm documentation](https://github.com/mapbox/polylabel).

ArcGIS polygon rings use clockwise exterior rings and counterclockwise holes, and service-returned polygons are described as topologically simple in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). The geometry adapter must still group rings into components and holes correctly, including nested rings and multipart polygons; it must not assume a single exterior ring. Proposed supported input is two-dimensional polygon ring coordinates only. Curve rings, hasZ/hasM geometry, non-finite coordinates, invalid/degenerate topology, unclosed rings, ambiguous ring grouping, unsupported spatial references, or unsupported projection extent are candidate-rejection outcomes. Preserve source body and limitation findings.

### Concrete Draft Algorithm and Dependency Proposal

Propose `polylabel@2.1.0` (ISC) for pole-of-inaccessibility derivation, with `tinyqueue@3.0.0` (ISC; no runtime dependencies). Propose `proj4@2.22.0` (MIT) for transforms; its manifest requires `mgrs@1.0.0` (MIT package, with upstream notice of LGPL-origin components) and `wkt-parser@^1.5.5` (pin proposed at 1.5.6, MIT; no runtime dependencies). For independent point-in-polygon verification, propose `@turf/boolean-point-in-polygon@7.4.0` (MIT), using `ignoreBoundary:true`; its manifest dependencies are `@turf/helpers@7.4.0` (MIT), `@turf/invariant@7.4.0` (MIT), `point-in-polygon-hao@1.2.4` (MIT; dependency `robust-predicates@3.0.2`, Unlicense), `@types/geojson@7946.0.16` (MIT; typing package), and `tslib@2.8.1` (0BSD). Exact runtime pins are proposed for reproducibility; a generated lockfile would have to verify the entire graph. Primary manifests: [polylabel 2.1.0](https://raw.githubusercontent.com/mapbox/polylabel/v2.1.0/package.json), [proj4 2.22.0](https://raw.githubusercontent.com/proj4js/proj4js/v2.22.0/package.json), [Turf point-in-polygon 7.4.0](https://raw.githubusercontent.com/Turfjs/turf/v7.4.0/packages/turf-boolean-point-in-polygon/package.json), and [robust-predicates 3.0.2](https://raw.githubusercontent.com/mourner/robust-predicates/v3.0.2/package.json). The package tree/licenses are research proposals, not a license/security approval; recheck manifests, licenses, notices, and resolved versions before adoption.

Node 24 supports native ESM. polylabel@2.1.0 declares type=module and no CommonJS export, so the existing Jest/babel-jest CommonJS transform (which normally ignores node_modules) cannot be assumed to import it directly. @turf/boolean-point-in-polygon@7.4.0 provides conditional import and require exports; proj4@2.22.0 declares a CommonJS main plus a bundler module entry. Proposed compatibility path: keep the native ESM geometry module and test polylabel through an offline Node subprocess launched by Jest; orchestration tests inject geometry functions. No Jest/Babel configuration change or runtime experiment has been performed. Native Node 24 compatibility is supported by package format declarations, but the project's exact Jest interop remains unverified.

Projection proposal: candidate source CRS must be explicitly identified as geographic WGS84 (WKID 4326) or another reviewed supported CRS. For 4326, select the southern WGS84 UTM zone containing the candidate geometry's bounding-box midpoint, solely as a working-distance CRS (not as the query point). Require the entire candidate extent to fall within that zone's area and reject geometry spanning unsupported zones/areas or requiring an unreviewed datum transformation. Record the EPSG zone and full transform. Do not silently use Web Mercator or angular distances. Derive independently per polygon component and include all holes; rank by greatest clearance, with source component order then numeric x/y lexicographic order as deterministic ties. Reject malformed/ambiguous ring grouping, curves, self-intersections, zero-area rings, non-finite coordinates, unsupported CRS, and transform failures.

Precision and tolerance proposal requires further justification before acceptance. Keep four quantities distinct: (1) **source XY tolerance**, a source editing/topology or snapping parameter in its declared units, not a statement of positional accuracy; (2) **computational error**, the numerical error of projection, distance, and point-derivation operations, which needs an analytical bound or a validated numerical method; (3) **round-trip residual**, the measured difference after transforming a defined set of coordinates out and back, which is an observation for those coordinates and not a general maximum error bound; and (4) **geographic accuracy**, the real-world positional accuracy of the source geometry, which the saved metadata does not establish. Serialization/decimal-parse residual is another separately measurable quantity. Taking a maximum of selected values, dividing it for search precision, or multiplying it for clearance does not establish a combined error bound. The earlier `max(t_src,e_rt,e_floor)`, quarter-search-precision, and double-clearance formula is withdrawn as a demonstrated bound; if retained for experiments, label it only as an unvalidated heuristic. A 1 mm generic floor is not justified by an API default tolerance or metadata precision as a positional-accuracy statement.

Before acceptance, obtain and record the layer-specific source tolerance and units, establish whether it applies to topology or coordinate accuracy, and document the supported CRS/transform domain. Bound or characterize computational error for the selected algorithm and transforms; measure round-trip and serialization residuals on the exact candidate vertices and serialized point; then provide a reasoned method for combining those distinct quantities into a conservative decision threshold without calling it geographic accuracy. Offline validation must use independent reference calculations and adversarial synthetic polygons covering holes, multipart components, narrow/near-degenerate interiors, near-boundary points, transform extents, and exact serialized coordinates. Tests must verify the stated numerical error/clearance policy and fail closed when inputs or bounds are unavailable. No finite synthetic test proves real-world source positional accuracy. If source tolerance, units, or a defensible error policy is unavailable, mark geometry verification indeterminate and keep live point queries blocked; do not silently substitute a generic value.

Preserve full available precision, serialize once, then test the exact serialized source-CRS coordinates. Ring distance must be calculated to every exterior and hole segment; holes count as outside. Multipart candidate selection uses the best component result with the stated stable tie-break. Boundary contact rejects the candidate. Any positive-clearance threshold and its relationship to source tolerance, computational error, round-trip residual, and serialization residual require explicit numerical justification and offline validation before acceptance; no `2*tau` threshold is currently established.

### Independent Verification

Verify using Turf boolean-point-in-polygon's distinct implementation with boundary ignored, then an independently implemented point-to-segment minimum-distance pass over every ring; neither calls polylabel. Verify both the working-coordinate candidate and the exact serialized query point after inverse/forward transformation. Store both results, measured residuals and clearances, source-tolerance value/units or unknown state, CRS, package versions, and transformation. Any disagreement, unavailable required bound, or indeterminate calculation blocks live point authorization.

### Alternatives and Limitations

- Esri's [ArcGIS Maps SDK `labelPointOperator`](https://developers.arcgis.com/javascript/latest/references/core/geometry/operators/labelPointOperator/) documents a point guaranteed on the geometry interior and describes polygon points near the centroid of the greatest-area ring. It is a credible alternative, but the cited API does not define a stable tie-break/version-independent deterministic point, explicit boundary-clearance tolerance, or the full review process. Its dependency size/license and exact multipart/hole behavior would need review.
- Esri's remote [Geometry Service `labelPoints`](https://developers.arcgis.com/rest/services-reference/enterprise/label-points/) computes interior points and calls simplify on input polygons. It would introduce an additional external service call and service provenance; it is not proposed for live use because it complicates the four-request cap and removes local reproducibility.
- A centroid can be outside a concave polygon or fall in a hole and is not accepted without independent strict-interior verification.
- A scanline or triangulation implementation could avoid a third-party dependency but adds topology and numeric edge cases; it should be considered only if dependency review rejects the proposed local algorithm.

The package set is proposed, not installed or accepted. The simpler alternative is deterministic scanline construction plus one robust point-in-polygon implementation, which avoids the polylabel queue and projection dependency but requires LandTrust to own more topology, tie-breaking, and clearance code. Esri `labelPointOperator` is another local alternative, but its stable tie behavior and clearance precision are not specified by the cited API. The proposed polylabel approach has a clearer optimization and precision parameter, at the cost of three direct packages and ESM/Jest friction. Review licenses, complete dependency manifests, security/maintenance, reproducibility, and Node/Jest behavior before selection.

## Transfer-Limit and Query-Outcome Semantics

The interpreter records the own-property state and exact value of `exceededTransferLimit`: absent, boolean false, boolean true, or invalid (any other JSON value). Never coerce. For point query any true/invalid state makes result incomplete/unresolved; retain valid observed rows but do not classify as matched/empty. Candidate acquisition records this set-level flag separately: one individually eligible geometry can be reviewed despite set-level true/invalid. No pagination. Validate complete 2xx response, strict UTF-8/JSON, non-array object root, own array `features`, each row a non-array object with own non-array `attributes`. Preserve rows and field values even if another row is invalid; any malformed row sets shape invalid and prevents complete matched/empty classification. An own root `error` property is an ArcGIS error irrespective of truthiness. `objectid` identity is eligible only as a nonnegative safe integer number; compare without coercion, and preserve strings/fractions/unsafe numbers as invalid observed values (raw body remains exact). `anp_nomb` is preserved verbatim as a source attribute with no semantic inference. A valid zero-row complete point response is `empty`; it is not a successful expected-positive verification. The separate expected-positive check passes only when candidate `objectid` is present in an otherwise complete, valid response. Empty does not prove coverage or absence of restrictions.

HTTP status and body facts remain visible even when later parsing finds an ArcGIS error or query result. Query errors are identified by an own `error` property; preserve the original value. A failure to read the body can retain partial bytes and HTTP facts but is not a query result. A source failure is distinct from an interpreter failure and a local persistence failure. A successful persistence record does not upgrade an incomplete query to a complete one.

## Evidence and Privacy

Use a new query-specific evidence root, never Feature 002's path. Under proposed thresholds, preserve every complete chunk delivered to the application and record `receivedByteCount`, `preservedByteCount`, threshold value/scope, and response/stage overshoot counters. Preserve the whole crossing chunk; do not report omitted bytes from a delivered chunk. Stop requesting more chunks after the threshold and do not decode/parse the resulting incomplete capture. A threshold may be exceeded by its crossing chunk and is not a hard memory, network-transfer, or storage bound. Candidate packages and offline derivation/review records are content-linked to the exact preserved candidate response. Do not print bodies. Evidence may contain public geometry/locations; keep local and ignored.

## Unresolved Planning and Acceptance Issues

1. **Stage authorization**: CLI must require an explicit authorization reference per invocation; it documents but cannot enforce out-of-band Richard approval. Exact accepted syntax and stage/layer scope remain for review.
2. **Candidate package CLI references**: point-query command must accept one package reference per layer (`--candidate-package-layer-1 <id>` and/or `--candidate-package-layer-8 <id>`); at least one is required and package lookup remains constrained beneath the query-evidence root. Do not accept arbitrary paths.
3. **Exit codes**: proposed `0` = stage evidence persisted and stage criterion met; candidate acquisition requires each attempted layer to yield one individually eligible geometry, regardless of whether its separate candidate-set transfer state is true, false, absent, or invalid. Point stage requires complete/valid responses and each candidate identifier observed. `1` = attempted outcomes persisted but stage criterion not met, including candidate geometry ineligibility, valid empty point observations (reported as `empty`, with expected-positive check false), transfer-limited/invalid point results, or source/interpretation failures. A candidate-set limitation remains prominently reported but does not alone change an eligible candidate's acquisition criterion. `2` = configuration, authorization-reference, or local execution/persistence failure. Help returns 0. An empty result remains a valid observation, not a transport/parse failure.
4. **Operational limits**: review 5,000 point features; candidate 16 MiB/request, 32 MiB/stage; point 8 MiB/request, 16 MiB/stage; and whole-chunk preservation with response/stage read-stop thresholds, overshoot counters, and no hard resource-bound claim. These remain Draft proposals and do not revise FR-011/SC-002.
5. **Geometry proposal**: review packages, licenses, ESM/Jest compatibility, projection rule, unsupported cases, and a justified tolerance/error policy. The previous max/quarter/double formula is not an established bound, and a generic 1 mm floor is not accepted as a positional-accuracy statement. Missing source tolerance or defensible error bounds leave candidates unresolved. No dependency or tolerance formula is accepted.
6. **Snapshot staleness**: current source capability/field metadata may differ from the saved 2026-10-27 observation. The four-request limit leaves no discovery refresh; decide whether the snapshot suffices or change scope explicitly.

None of these issues authorizes a SERNANP request. The candidate acquisition stage and point-query stage require separate explicit authorization after planning/spec review.
