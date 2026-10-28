# Research: SERNANP Point-Query Feasibility

**Status**: Draft — documentary research and local evidence review; no SERNANP request made for Feature 003.  
**Date**: 2026-10-27

## Decision Summary

| Topic | Draft decision | State |
| --- | --- | --- |
| Candidate choice | One fixed query per layer, ordered by `objectid ASC`, requesting `resultRecordCount=1`; no separate search and no replacement candidate | Proposed for Richard review |
| Point derivation | Deterministic pole-of-inaccessibility search per polygon component, then independent strict-interior and boundary-clearance verification on the exact serialized point | Proposed; dependency/CRS review required |
| Point query | Fixed MapServer layer Query operation, point geometry, explicit input CRS, point-intersection relation, only `objectid,anp_nomb`, no geometry, JSON | Consistent with current spec; `anp_nomb` label meaning remains uncertain |
| Point feature cap | At most 200,000 returned features per response based on the saved layer metadata and no result-type override | Observed snapshot, not a guarantee about current service configuration |
| Response byte cap | No byte-size maximum was found in the saved metadata or official Query documentation | Unresolved acceptance limit; do not invent a number |
| Transfer limit | Preserve all observed features and raw bytes; `exceededTransferLimit=true` means incomplete, with no pagination | Required by spec and documented by Esri |

## Evidence Reviewed

The local Feature 002 evidence for execution `3e457406-f16f-40bb-8847-fb757ab386bb` was present and read without modification. The retained layer metadata bodies report for both layers:

- Polygon Feature Layer, source spatial reference WKID 4326.
- `maxRecordCount=200000`.
- `advancedQueryCapabilities.supportsPagination=true` and `supportsOrderBy=true`.
- `objectid` with type `esriFieldTypeOID`.
- `anp_nomb` with type `esriFieldTypeString`, alias `anp_nomb`, length 150.

The saved layer metadata has `displayField=anp_codi` for layer 1 and `displayField=c_nomb` for layer 8. It has no field-description property explaining `anp_nomb`. `objectid` is supported as an identifier by its OID type. `anp_nomb` is plainly a named string attribute, but the available metadata does not establish that it is the display label; the display-field discrepancy is unresolved. The accepted Feature 003 specification currently names `anp_nomb` as the label field. This plan follows that field selection provisionally and requires Richard to review its label meaning before live point-query authorization.

The prior successful Feature 002 metadata execution establishes only that those particular metadata responses were received and parsed then. It does not establish current layer limits, current field semantics, point-query operation, point-query completeness, local coverage, or a suitable candidate geometry. No Feature 003 live request or point query was made.

## Official ArcGIS Query Contract

The SERNANP service is a MapServer, so the directly applicable reference is Esri's [Query (Map Service/Layer)](https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/). Esri documents the `geometry`, `geometryType`, `inSR`, `spatialRel`, `where`, `outFields`, `returnGeometry`, `orderByFields`, `resultRecordCount`, and `f` parameters. For this scope:

- `geometry`: an ArcGIS point JSON object containing `x`, `y`, and `spatialReference`, or documented point short syntax. JSON object form is proposed so the CRS is explicit and the exact input is readily recorded.
- `geometryType=esriGeometryPoint`.
- `inSR=4326`, matching the reviewed point and the saved source spatial reference. If the candidate metadata or reviewed derivation identifies another CRS, stop and resolve the mismatch rather than assuming 4326.
- `spatialRel=esriSpatialRelIntersects`, explicitly specifying the accepted point-intersection semantics.
- `where=1=1` to avoid an attribute filter; this is not a location discovery step. The spatial filter is the reviewed point.
- `outFields=objectid,anp_nomb`, as currently required by FR-008 and subject to the label-field review above.
- `returnGeometry=false` so response features contain attributes only; the candidate polygon is preserved separately.
- `returnIdsOnly=false`, `returnCountOnly=false`, and `f=json` to request a feature-set JSON response rather than only an ID list, count, or HTML page.
- `resultRecordCount=200000` for a point query, the `maxRecordCount` captured for both layers, with no `resultType` override. For candidate acquisition use `resultRecordCount=1`.

Esri documents that `inSR` declares the input geometry CRS and that the default spatial relation is intersects; the request will nevertheless provide both explicitly. The geometry JSON format is described in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). Esri documents that `resultRecordCount` is subject to `supportsPagination` and cannot exceed the layer's `maxRecordCount`; the saved snapshot advertises pagination and 200,000. Esri's Query documentation also describes result-type-specific record limits. This proposal omits `resultType`, so the saved default `maxRecordCount` is the applicable snapshot value. These saved properties can become stale; without an extra metadata request (which would exceed the accepted request budget), current capability drift must leave the stage unresolved.

The 200,000 feature count is a source feature-count ceiling, not a request-count ceiling and not a response-byte limit. The Query documentation does not establish a fixed maximum response size in bytes. With geometry excluded and two fields selected, a point-query response is smaller than one including polygon geometry, but its actual byte length still depends on result count, source values, serialization, and service behavior. A one-feature candidate limit also does not bound polygon vertex count or geometry bytes. FR-011 requires retaining the original body, and the request budget does not define a local byte cap. A per-response byte limit is therefore an explicit open acceptance decision for both stages. Until Richard decides whether the one-feature/200,000-feature ceilings without byte caps are acceptable or adds a byte limit, the plan can describe the behavior but cannot claim a hard response-size bound.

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

The saved metadata advertises order-by and pagination support; Esri documents that MapServer Query accepts `orderByFields` and that `resultRecordCount` caps the response count where pagination is supported. The proposed stable selection is the lowest ordered OID returned by that single query. It does not promise a representative or geographically relevant feature. It is a technical test fixture only. The source query must be treated as unresolved if it returns zero features, more than one feature, `exceededTransferLimit=true`, an ArcGIS/HTTP/source error, no usable polygon geometry, or a CRS/shape not handled by the reviewed geometry method. Do not issue a second request or select the next OID.

Candidate output fields are specified by the current Feature 003 requirement. The raw body and response facts must be retained even when the candidate is rejected. Candidate selection cannot be adjusted after seeing an unusable result within this feature's request cap.

## Interior-Point Method Proposal

### Preferred Algorithm to Evaluate

Evaluate a pinned JavaScript implementation of the **pole of inaccessibility** (polylabel) algorithm. Its upstream description gives a deterministic iterative subdivision approach and an explicit precision parameter; it supports polygon ring arrays with outer rings and holes. Run it separately for each polygon component, including that component's hole rings. Select the candidate with greatest computed clearance; use source component order and then numeric coordinate order as stable tie-breakers. This avoids using an unchecked centroid and can locate a point in concave shapes away from holes and boundaries. See the [Mapbox polylabel algorithm documentation](https://github.com/mapbox/polylabel).

ArcGIS polygon rings use clockwise exterior rings and counterclockwise holes, and service-returned polygons are described as topologically simple in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). The geometry adapter must still group rings into components and holes correctly, including nested rings and multipart polygons; it must not assume a single exterior ring. Curve rings, non-finite coordinates, invalid/degenerate topology, ambiguous grouping, and unsupported spatial references are candidate-rejection outcomes.

The polylabel search precision must be expressed in the same units as the coordinates. Running it directly on longitude/latitude preserves point-in-polygon topology locally but distorts Euclidean distance by latitude and direction, so this plan proposes projecting each candidate to a documented local planar CRS before ranking clearance. The projection must cover the whole candidate and preserve the geometry's topology for this use; choose it only after inspecting the candidate's extent and CRS and reviewing the transformation. If no suitable single projection exists, leave the candidate unresolved. The exact projection-selection rule and projection library remain unapproved design choices.

Use the source spatial-reference XY tolerance and transformation/round-trip error to set the minimum required clearance; do not invent a global decimal rounding rule. Preserve the calculated point at full available numeric precision. Serialize the query point once in the reviewed source CRS, then parse and validate those exact serialized coordinates. If transformation or serialization puts the point on a boundary, in a hole, outside the polygon, or within the agreed tolerance of any ring, reject it rather than nudging it automatically.

### Independent Verification

Verify the serialized point with a separately implemented/maintained point-in-polygon and boundary-distance operation that is not the polylabel code path. It must evaluate every part, exterior and interior ring, treat holes as outside, distinguish boundary from strict interior, and require clearance greater than the reviewed tolerance. Repeat the check after converting the point back to source CRS and serializing it as the point-query input. Store verifier name/version and the boolean results, measured clearance, tolerance, CRS and transformation details. A failed or indeterminate check blocks live point-query authorization.

### Alternatives and Limitations

- Esri's [ArcGIS Maps SDK `labelPointOperator`](https://developers.arcgis.com/javascript/latest/references/core/geometry/operators/labelPointOperator/) documents a point guaranteed on the geometry interior and describes polygon points near the centroid of the greatest-area ring. It is a credible alternative, but the cited API does not define a stable tie-break/version-independent deterministic point, explicit boundary-clearance tolerance, or the full review process. Its dependency size/license and exact multipart/hole behavior would need review.
- Esri's remote [Geometry Service `labelPoints`](https://developers.arcgis.com/rest/services-reference/enterprise/label-points/) computes interior points and calls simplify on input polygons. It would introduce an additional external service call and service provenance; it is not proposed for live use because it complicates the four-request cap and removes local reproducibility.
- A centroid can be outside a concave polygon or fall in a hole and is not accepted without independent strict-interior verification.
- A scanline or triangulation implementation could avoid a third-party dependency but adds topology and numeric edge cases; it should be considered only if dependency review rejects the proposed local algorithm.

The polylabel and independent verifier dependencies are proposals, not installed or accepted. Before use, review license, maintenance, Node 24 ESM support, dependency tree/security, coordinate handling, ring semantics, deterministic behavior under a pinned version, and exact precision guarantees. No new dependency may be installed before that review.

## Transfer-Limit and Query-Outcome Semantics

The response interpreter should record `exceededTransferLimit` as `true`, `false`, absent, or invalid/unexpected without coercion. A complete, well-formed response with `true` retains all observed features but is incomplete; even zero features with the flag true is not an empty result. Do not paginate. A positive result requires a fully read, decoded, parsed expected feature-set shape, successful HTTP/body interpretation, at least one observed match including the candidate OID for the expected-positive test, and no ArcGIS error or transfer-limit flag. An empty result requires the same eligibility and zero observed features with no transfer-limit true. Empty does not prove coverage or absence of restrictions.

HTTP status and body facts remain visible even when later parsing finds an ArcGIS error or query result. Query errors are identified by an own `error` property; preserve the original value. A failure to read the body can retain partial bytes and HTTP facts but is not a query result. A source failure is distinct from an interpreter failure and a local persistence failure. A successful persistence record does not upgrade an incomplete query to a complete one.

## Evidence and Privacy

Use a new query-specific evidence root, never Feature 002's `evidence/local/sernanp/<executionId>/`. Retain every response's body bytes exactly when available, the fixed requested URL and all parameters (including the point and CRS), HTTP facts, consultation time, timeout, stage, byte count/completeness, parsed fields, transfer-limit state, source identifiers, findings, and local persistence state. Store candidate geometry in a separate candidate-package record linked to its acquisition response, and record derivation and human-review decisions separately. Do not copy full body content to console output. Local evidence may contain public source geometry and locations; keep it ignored, access-controlled, and out of commits unless separately reviewed.

## Unresolved Planning and Acceptance Issues

1. **Field semantics conflict**: accepted FR-008 calls `anp_nomb` the label field, but saved `displayField` metadata names `anp_codi` (layer 1) and `c_nomb` (layer 8). The `anp_nomb` field names/aliases and types are known; a display-label meaning is not. Richard must decide whether to retain it as a source-name attribute or revise the accepted spec to use layer-specific fields before point-query authorization.
2. **Response byte limit**: the source provides a one-feature candidate limit and a configured point-query feature-count ceiling in the saved metadata, but neither a byte ceiling nor the largest body size is documented. Decide whether those feature-count limits without a byte cap are acceptable research bounds, or amend scope to define a local maximum body size and corresponding incomplete-state behavior.
3. **Geometry/dependency**: review the proposed polylabel plus independent verifier and local CRS transformation, or approve an alternative. No candidate point can be derived until ring support, transformation, tolerance and determinism are validated offline.
4. **Snapshot staleness**: a fresh metadata request is excluded by the four-request cap. The current metadata may differ from the saved 2026-10-27 response. Decide whether the saved snapshot is sufficient for authorization or whether the request budget must be revised in a later approved spec change.

None of these issues authorizes a SERNANP request. The candidate acquisition stage and point-query stage require separate explicit authorization after planning/spec review.
