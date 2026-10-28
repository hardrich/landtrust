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
| Retained response bytes | Candidate 16 MiB/request, 32 MiB/stage; point 8 MiB/request, 16 MiB/stage | Proposed local caps; require an explicit FR-011/SC-002 behavior change |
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

The saved 200,000 is a source feature-count maximum, not a request count or byte limit. Propose a 5,000 point result cap. This is a bounded diagnostic allowance for multiple matches and is below the source maximum. The saved `anp_nomb` maximum length (150) and OID type suggest a conservative 8 MiB allowance for 5,000 compact JSON attribute rows, but actual body serialization and service behavior are unmeasured. Propose 8 MiB retained per point response and 16 MiB for the two-layer stage. For candidate acquisition propose 16 MiB per response and 32 MiB per stage because geometry vertex counts are not bounded by one feature. These rounded caps trade completeness for bounded retained data; exceeding one leaves the affected response uninterpretable and the layer unresolved, with exact prefix plus byte counters persisted. A streamed chunk can exceed the remaining cap before cancellation; this caps retained evidence, not network transfer or peak chunk allocation. The accepted FR-011/SC-002 currently require every exposed byte; an explicit proposed amendment is needed to permit prefix-only persistence at the local cap. The figures are engineering proposals, not measured source guarantees.

Response-byte handling alternatives for review:

| Alternative | Preservation and behavior | Tradeoff |
| --- | --- | --- |
| A. No local byte cap; stream directly to exclusive evidence file | Retain complete/partial bytes as observed; stream limits memory better than buffering | Disk use has no explicit ceiling, parsing a large complete body may consume substantial memory; request/feature caps do not bound bytes |
| B. Proposed retained-byte cap with exact prefix | Retain exact prefix, record observed/retained/omitted counts, cancel, mark incomplete and skip interpretation | Bounded retained evidence, but does not preserve all source bytes and may not bound one delivered chunk/in-flight bytes; requires FR-011/SC-002 amendment |
| C. Hard response rejection using Content-Length before reading | If a trustworthy declared length exceeds cap, do not retain body; record response facts and local rejection | Content-Length may be absent, incorrect, or transfer-encoded; cannot replace streaming enforcement and preserves less evidence |

Recommendation for review is B with the stated caps because it defines bounded retained artifacts and an honest incomplete outcome. A remains the alternative if preserving every received byte is higher priority than a local evidence ceiling. C may be an early optimization only, never the sole limit.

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

Precision proposal: use source XY tolerance transformed conservatively into working metres (`t_src`), measured maximum round-trip error of all candidate vertices and the point (`e_rt`), and a 1 mm floor (`e_floor`) based on Esri's documented default tolerance for projected coordinates and the saved metadata's approximate millimetre-scale geographic tolerance ([Esri IGeometryServer tolerance documentation](https://developers.arcgis.com/enterprise-sdk/api-reference/net/IGeometryServer/)). Define `tau=max(t_src,e_rt,e_floor)`. Search precision `tau/4` is proposed so the optimizer's stated distance precision is materially smaller than the acceptance clearance. Require independently measured clearance `>2*tau`, giving a two-times margin above the combined source/transform/numeric allowance. Preserve full precision, do not round/nudge, and verify exact serialized coordinates. This margin is conservative engineering judgment, not a validated positional-accuracy guarantee. If layer-specific source XY tolerance is unavailable, record it as unknown and leave the candidate unresolved pending review; do not substitute a generic value silently.

Preserve full available precision, serialize once, then test the exact serialized source-CRS coordinates. Ring distance must be calculated to every exterior and hole segment; holes count as outside. Multipart candidate selection uses the best component result with the stated stable tie-break. Boundary contact or clearance at/below `2*tau` rejects the candidate.

### Independent Verification

Verify using Turf boolean-point-in-polygon's distinct implementation with boundary ignored, then an independently implemented point-to-segment minimum-distance pass over every ring; neither calls polylabel. Verify both the working-coordinate candidate and the exact serialized query point after inverse/forward transformation. Store both results, measured clearances, `tau` inputs, CRS, package versions, and transformation. Any disagreement or indeterminate calculation blocks live point authorization.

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

Use a new query-specific evidence root, never Feature 002's path. Under proposed caps, retain the exact response prefix and record `streamBytesObserved`, `bytesRetained`, `crossingChunkBytesOmitted`, cap, capture-complete flag and limit finding. Cancel reading at cap; do not decode/parse partial data. Candidate packages and offline derivation/review records are content-linked to the exact retained candidate response. Do not print bodies. Evidence may contain public geometry/locations; keep local and ignored.

## Unresolved Planning and Acceptance Issues

1. **Stage authorization**: CLI must require an explicit authorization reference per invocation; it documents but cannot enforce out-of-band Richard approval. Exact accepted syntax and stage/layer scope remain for review.
2. **Candidate package CLI references**: point-query command must accept one package reference per layer (`--candidate-package-layer-1 <id>` and/or `--candidate-package-layer-8 <id>`); at least one is required and package lookup remains constrained beneath the query-evidence root. Do not accept arbitrary paths.
3. **Exit codes**: proposed `0` = stage evidence persisted and stage criterion met; for point stage all responses complete/valid and each candidate identifier observed. `1` = attempted outcomes persisted but stage criterion not met, including valid empty observations (reported as `empty`, with expected-positive check false), transfer-limited/invalid results, or source/interpretation failures. Candidate acquisition with a valid single geometry but set flag true/invalid may return `1` while retaining an eligible package for review. `2` = configuration, authorization-reference, or local execution/persistence failure. Help returns 0. An empty result remains a valid observation, not a transport/parse failure.
4. **Operational caps and spec amendment**: review 5,000 point features; candidate 16 MiB/request, 32 MiB/stage; point 8 MiB/request, 16 MiB/stage; and prefix retention/cancellation semantics. These revise FR-011/SC-002 and require acceptance.
5. **Geometry proposal**: review packages, licenses, ESM/Jest compatibility, projection rule, unsupported cases, and tolerance formula; no dependency is selected.
6. **Snapshot staleness**: current source capability/field metadata may differ from the saved 2026-10-27 observation. The four-request limit leaves no discovery refresh; decide whether the snapshot suffices or change scope explicitly.

None of these issues authorizes a SERNANP request. The candidate acquisition stage and point-query stage require separate explicit authorization after planning/spec review.
