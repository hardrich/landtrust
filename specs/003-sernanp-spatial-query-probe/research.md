# Research: SERNANP Point-Query Feasibility

**Status**: Draft — documentary research and local evidence review; no SERNANP request made for Feature 003.  
**Date**: 2026-10-27

## Decision Summary

| Topic | Draft decision | State |
| --- | --- | --- |
| Candidate choice | One fixed query per layer, ordered by `objectid ASC`, requesting `resultRecordCount=1`; no separate search and no replacement candidate | Proposed for Richard review |
| Point derivation | Deterministic pole-of-inaccessibility search per validated polygon component, then independent strict-interior and numerical-clearance verification on the exact serialized point | Proposed; dependency, topology, CRS, and error-policy review required |
| Geometry work | Counted probe budget of 1,000,000 evaluations per candidate, total across components; stop with no usable point when exhausted | Draft proposal; unmodified polylabel does not expose a stop-budget hook |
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

ArcGIS polygon rings use clockwise exterior rings and counterclockwise holes, and service-returned polygons are described as topologically simple in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). The following is a concrete Draft adapter contract, not behavior proven by the isolated experiment:

- Accept only a polygon with an own `rings` array, an explicitly recognized spatial reference, and finite two-dimensional numeric coordinate pairs. Require closed rings with at least four positions and nonzero area. Reject `curveRings`, `hasZ`, `hasM`, extra ordinates, missing/unknown CRS, non-finite values, open or degenerate rings, and unsupported projection extents.
- Classify exterior and hole rings by the documented ArcGIS winding convention, independent of array position. Build a containment tree: each hole must be contained by exactly one smallest enclosing exterior and must not cross or touch its boundary. A nested exterior island becomes a separate polygon component; its holes attach to that exterior. Ring order that cannot be resolved unambiguously is rejected rather than guessed.
- Treat each disjoint exterior as a separate polygon component. Validate simple topology: no self-intersection, zero-length segment, ring crossing, overlapping exteriors, hole overlap, or invalid containment. A production topology validator must be selected or implemented and independently tested; neither polylabel nor Turf's point-in-polygon operation establishes all these input-validity properties.
- Pass one exterior and its assigned holes to polylabel per component. Verify the candidate against that component and every ring. Select the component result with greatest measured clearance; break exact ties by original exterior-ring index, then numeric x/y order. If any component cannot be classified or verified, fail the candidate closed rather than silently ignoring that component.

The reported experiment tested simple synthetic convex/concave polygons, one hole, and multipart components processed separately. Its temporary structural guard rejected curves, Z/M, extra ordinates and an open ring. It did not test ArcGIS winding-based ring grouping, nested islands, invalid topology, non-finite coordinates, or a production topology validator. Those cases require deterministic implementation tests before the contract can be accepted.

### Isolated Geometry Feasibility Experiment (Reported)

This is a report of the previously completed isolated experiment, not a repository implementation test. It used Windows PowerShell, Node.js `v24.21.0`, npm `11.19.0`, project Jest/Babel-Jest `30.5.2`, and only synthetic geometries. The three proposed direct packages were installed with lifecycle scripts disabled in a unique test-owned directory under `%TEMP%`; that directory was removed after the run. No project manifest, lockfile, configuration, source file, or evidence was changed.

Reported commands and outcomes:

| Command/action | Reported result |
| --- | --- |
| `node --version`; `npm.cmd --version` | `v24.21.0`; `11.19.0` |
| `npm.cmd install --prefix <temporary-directory> --save-exact --ignore-scripts --no-audit --no-fund polylabel@2.1.0 proj4@2.22.0 @turf/boolean-point-in-polygon@7.4.0` | Initial sandboxed attempt stalled without output and was interrupted (exit 1); normal approved retry added 12 packages (exit 0) |
| `npm.cmd ls --prefix <temporary-directory> --all` | 12 installed packages listed; exit 0, with an unmet optional `geotiff@*` peer reported for proj4 |
| `node <temporary-directory>\geometry-experiment.mjs` | Native ESM synthetic harness passed (exit 0) |
| Jest executable with a temporary CommonJS test/config and transforms disabled, launching the native ESM harness twice and a bounded stress child | 1 suite, 2 tests passed; exit 0 |
| Jest executable with a temporary `.test.js`, copied project Babel config, and installed Babel-Jest, launching the native ESM harness | 1 suite, 1 test passed; exit 0 |
| Standalone `spawnSync` stress invocation of the native harness at precision `1e-12`, with a 2,000 ms child timeout | Parent command exited 0 and reported child `ETIMEDOUT`; no result point was produced |

An initial harness run failed because the open-ring fixture was shorter than the minimum ring length and therefore exercised the earlier guard, not the expected closure check. The fixture was corrected in the temporary workspace and the synthetic harness then passed. A separate Babel/Jest attempt that included the extreme stress child did not return a captured exit code; it is not counted as a successful check. The subsequent ordinary Babel/Jest native-boundary run passed. No reported result above is a repository test or implementation result.

The native ESM harness imported all three direct packages under Node 24.21.0. It exercised a convex square, a concave polygon, a polygon with a hole, separate multipart components, a narrow polygon, boundary handling, a synthetic WGS84-to-UTM-to-WGS84 transform, exact JSON serialization/parse of the returned source-CRS point, a simplified UTM-zone extent check, and repeated deterministic outputs. Turf's `ignoreBoundary:true` returned false for a boundary point; an independent point-to-segment check measured zero clearance. For the projected synthetic case, the exact serialized point remained strictly inside under Turf and its measured projected boundary distance was about 967.25 m; the measured projection round-trip residual for that point was about `1.16e-10 m`.

Observed polylabel probe results included: convex square, 615 probes at precision 0.01; concave polygon, 187 probes at precision 0.01; holed polygon, 535 probes at precision 0.01; and the 100-by-1-unit narrow rectangle, 201,782 probes at precision 0.001, taking about 49.6 ms in that run. The concave fixture used 99, 139, 187, and 211 probes at precisions 1, 0.1, 0.01, and 0.001. Multipart components were evaluated separately and the component with larger measured clearance was selected. These are measurements from those fixtures and that machine, not bounds on algorithm accuracy or runtime. At `1e-12` the stress child did not finish within its 2-second diagnostic timeout; that timeout is not proposed as a production setting.

The temporary structural guard rejected curve-ring input, Z/M input, a coordinate with an extra ordinate, and an open ring. The experiment did not establish ArcGIS ring grouping, nested-island handling, self-intersection/topology validation, nonfinite-coordinate handling, all projection extents, or robustness across arbitrary geometries. The simple synthetic zone test is not a validation of a complete UTM area-of-use policy.

### Resolved Versions and Dependency Proposal

The direct pins resolved as proposed: `polylabel@2.1.0` (ISC), `proj4@2.22.0` (MIT), and `@turf/boolean-point-in-polygon@7.4.0` (MIT). The observed transitive graph and package-manifest licenses were:

| Package | Observed resolution | Manifest license / notice |
| --- | --- | --- |
| `tinyqueue` | 3.0.0 | ISC |
| `mgrs` | 1.0.0 | Manifest MIT; README identifies OpenMap-derived portions with LGPL-origin licensing and a separate OpenMap license document |
| `wkt-parser` | 1.6.0 | MIT |
| `@turf/helpers` | 7.4.0 | MIT |
| `@turf/invariant` | 7.4.0 | MIT |
| `@types/geojson` | 7946.0.16 | MIT; type package |
| `point-in-polygon-hao` | 1.2.4 | MIT |
| `robust-predicates` | 3.0.3 | Unlicense |
| `tslib` | 2.8.1 | 0BSD |

The observed graph differs from earlier transitive proposals: proj4's `wkt-parser@^1.5.5` resolved to 1.6.0 rather than the proposed 1.5.6, and `point-in-polygon-hao`'s `robust-predicates@^3.0.2` resolved to 3.0.3 rather than 3.0.2. Both satisfy the declared semver ranges. Do not silently add overrides. Direct exact pins constrain only direct package versions. A future committed `package-lock.json`, generated and reviewed with the accepted npm version and consumed with `npm ci`, would reproduce the complete resolved graph; any change to direct pins or lockfile must be reviewed as a dependency change. No lockfile or repository installation was made in this experiment.

License review remains open. In particular, determine which `mgrs` distributed files derive from OpenMap/Community Mapbuilder, the applicable LGPL version and OpenMap terms, and the resulting notice/source/distribution obligations; do not treat its MIT manifest field as resolving those included-file notices. Review the Apache-2.0 notice in a proj4 projection source file alongside proj4's package MIT license. Confirm the accepted treatment and notice-retention requirements for the Unlicense `robust-predicates` package. The other observed manifests declare ISC, MIT, or 0BSD as tabulated, but their exact license files and notices still belong in the eventual dependency review. `geotiff@*` was an unmet optional peer and was not installed or exercised.

The packages were installed only in the isolated temporary workspace and were not adopted or installed in the repository. The reported Jest-to-native-subprocess checks support the proposed test boundary: Babel-Jest can run a transformed test that starts a separate native ESM Node process. Directly importing the ESM-only polylabel package into Babel-transformed Jest tests was not tested and is not proposed; orchestration tests can inject geometry functions.

### Concrete Draft Algorithm and Dependency Proposal

Retain `polylabel@2.1.0` as the candidate pole-of-inaccessibility algorithm, `proj4@2.22.0` for reviewed local transforms, and Turf `booleanPointInPolygon` as one independent strict-interior check. This remains a proposal pending package/notice review, supported-geometry contract, projection review, and computational policy below. The exact transformed/serialized point must be checked, not merely the pre-serialization search result. The package experiment demonstrated operation on its synthetic planar inputs; it did not validate the ArcGIS geometry adapter or production topology checks.

Projection proposal: candidate source CRS must be explicitly identified as geographic WGS84 (WKID 4326) or another reviewed supported CRS. For 4326, select the southern WGS84 UTM zone containing the candidate geometry's bounding-box midpoint, solely as a working-distance CRS (not as the query point). Require the entire candidate extent to fall within that zone's area and reject geometry spanning unsupported zones/areas or requiring an unreviewed datum transformation. Record the EPSG zone and full transform. Do not silently use Web Mercator or angular distances. Derive independently per polygon component and include all holes; rank by greatest clearance, with source component order then numeric x/y lexicographic order as deterministic ties. Reject malformed/ambiguous ring grouping, curves, self-intersections, zero-area rings, non-finite coordinates, unsupported CRS, and transform failures.

### Draft Offline Work Limit and Termination

Propose a deterministic maximum of **1,000,000 polylabel probe/cell evaluations per candidate package total across all polygon components**. Count every initial-cell and subdivision-cell distance evaluation before it is performed. The reported 100-by-1-unit narrow synthetic polygon required 201,782 debug-reported probes at precision 0.001; the proposed ceiling is about five times that one observed case. This provides headroom for the tested shape while making no guarantee that all valid source geometries finish. It is an operation-count proposal, not a duration, memory, or source-size bound.

When the budget is exhausted before all components are evaluated, stop before the next probe, discard any provisional best point, return no query point, record `work_limit_exceeded` with the count/limit, and mark derivation and verification incomplete. Do not use a partial candidate to authorize a point query. This is offline work, so it creates no source request or replacement candidate. The unmodified `polylabel@2.1.0` API does not expose a probe budget or cancellation hook; enforcing this deterministic limit requires a reviewed instrumented fork/implementation or a different algorithm with an equivalent budget interface. A wall-clock watchdog is not a substitute for this deterministic work count and no production wall-clock default is proposed. Package choice and the enforcement seam remain for review.

Keep five quantities distinct: (1) **source XY tolerance**, a source editing/topology or snapping parameter in declared units, not a statement of positional accuracy; (2) **computational error**, numerical error in transformations, point-to-segment distance, and point-in-polygon calculations; (3) **round-trip residual**, the measured difference after transforming particular coordinates out and back, which is an observation and not a general error bound; (4) **serialization residual**, the observed change after serializing and parsing the exact query coordinates; and (5) **geographic accuracy**, the real-world positional accuracy of the source geometry, which the saved metadata does not establish. Taking a maximum of observed residuals, dividing it for search precision, or multiplying it for clearance does not establish a combined error bound. The earlier `max(t_src,e_rt,e_floor)`, quarter-search-precision, and double-clearance formula is withdrawn as a demonstrated bound. A generic 1 mm floor is not justified by an API default tolerance or metadata precision as a positional-accuracy statement.

**Unknown source XY tolerance does not prevent a topological check against the exact preserved polygon.** A robust point-in-polygon check can report whether the exact parsed, serialized query point lies strictly inside those saved coordinates and outside their holes. Unknown XY tolerance does prevent a claim that the point's clearance exceeds that source tolerance; it remains an explicit limitation and is not converted into a positional-accuracy estimate. Under this proposal, missing source tolerance alone does not block point-query review if the following numerical acceptance checks pass and the reviewer accepts the limitation.

Proposed numerical acceptance policy: serialize the candidate once and parse those exact source-CRS coordinates; require independent robust point-in-polygon checks against the preserved polygon in source CRS and its reviewed working CRS to report strict interior; compute minimum working-CRS distance to every exterior and hole segment; and require that distance to exceed `E_num`, the sum of separately justified conservative upper bounds for forward/inverse transformation, numeric distance evaluation, and coordinate serialization/representation. The sum is a valid acceptance margin only if every component is an upper bound for the actual coordinate and operation domain. Record measured round-trip and serialization residuals as diagnostics, but do not substitute them for such bounds. Do not include source XY tolerance in `E_num`; report it separately, and only add a source-tolerance margin if a reviewed source semantic establishes that it is appropriate. No such component bounds or threshold values are established by the experiment. If the independent strict-interior checks fail, boundary distance is zero, a required numerical upper bound is unavailable, or the measured clearance does not exceed the justified `E_num`, mark numerical verification indeterminate/ineligible and block point-query authorization. This policy makes no claim about geographic accuracy. If implementing a defensible `E_num` is impractical, Richard must choose a separately labeled conservative operational margin and accept that it is not a proven error bound; do not silently treat that alternative as equivalent.

Search precision is the algorithm's stopping criterion for optimizing clearance, not a coordinate-accuracy or interior-validity tolerance. Record the chosen precision and its units, verify the returned point independently after exact serialization, and enforce the work budget below. Offline validation must use independent reference calculations and adversarial synthetic polygons covering holes, multipart components, narrow/near-degenerate interiors, near-boundary points, transform extents, and exact serialized coordinates. The experiment's nonzero clearances and residuals are fixture observations only, not numerical bounds. No finite synthetic test proves real-world source positional accuracy.

Preserve full available coordinate precision; never round or nudge a candidate to make a check pass. A boundary contact rejects the candidate. The exact source XY tolerance, if later found, remains a separate recorded fact. The former `2*tau` clearance test is withdrawn.

### Independent Verification

Verify using Turf boolean-point-in-polygon's distinct implementation with boundary ignored, then an independently implemented point-to-segment minimum-distance pass over every ring; neither calls polylabel. Verify both the working-coordinate candidate and the exact serialized query point after inverse/forward transformation. Store both results, measured residuals and clearances, each justified numerical upper bound and its applicability, source-tolerance value/units or unknown state, CRS, package versions, and transformation. Unknown source tolerance alone does not fail exact-polygon membership; a missing required numerical upper bound or any verifier disagreement blocks live point authorization.

### Alternatives and Limitations

- Esri's [ArcGIS Maps SDK `labelPointOperator`](https://developers.arcgis.com/javascript/latest/references/core/geometry/operators/labelPointOperator/) documents a point guaranteed on the geometry interior and describes polygon points near the centroid of the greatest-area ring. It is a credible alternative, but the cited API does not define a stable tie-break/version-independent deterministic point, explicit boundary-clearance tolerance, or the full review process. Its dependency size/license and exact multipart/hole behavior would need review.
- Esri's remote [Geometry Service `labelPoints`](https://developers.arcgis.com/rest/services-reference/enterprise/label-points/) computes interior points and calls simplify on input polygons. It would introduce an additional external service call and service provenance; it is not proposed for live use because it complicates the four-request cap and removes local reproducibility.
- A centroid can be outside a concave polygon or fall in a hole and is not accepted without independent strict-interior verification.
- A scanline or triangulation implementation could avoid a third-party dependency but adds topology and numeric edge cases; it should be considered only if dependency review rejects the proposed local algorithm.

The direct packages were installed only in the reported isolated temporary experiment; they are not installed or adopted in the repository. The simpler alternative is deterministic scanline construction plus one robust point-in-polygon implementation, which avoids the polylabel queue and projection dependency but requires LandTrust to own more topology, tie-breaking, and clearance code. Esri `labelPointOperator` is another local alternative, but its stable tie behavior and clearance precision are not specified by the cited API. The polylabel proposal showed useful synthetic behavior but requires an enforceable work-budget seam, in addition to its three direct packages and ESM/Jest boundary. Review licenses/notices, complete lockfile graph, security/maintenance, reproducibility, and Node/Jest behavior before selection.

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
5. **Geometry/dependency proposal**: review resolved transitive versions and notices; choose the supported ring/topology validator; approve the projection area rule; and decide whether a small instrumented algorithm is acceptable to enforce the proposed 1,000,000-probe budget. Direct package pins and the report's lockfile results remain unaccepted.
6. **Numerical acceptance**: decide whether the proposed `E_num` sum of independently justified upper bounds is implementable. Unknown source XY tolerance does not block exact topological membership against the preserved polygon, but it must remain unknown and cannot support a clearance-beyond-tolerance claim. Missing conservative computational bounds leaves numerical-clearance verification indeterminate. No numerical policy is accepted.
7. **Snapshot staleness**: current source capability/field metadata may differ from the saved 2026-10-27 observation. The four-request limit leaves no discovery refresh; decide whether the snapshot suffices or change scope explicitly.

None of these issues authorizes a SERNANP request. The candidate acquisition stage and point-query stage require separate explicit authorization after planning/spec review.

## Recommended Draft Decisions and Specification Follow-Up

| Decision | Recommendation | Alternative / limitation |
| --- | --- | --- |
| Derivation approach | Retain polylabel per validated component, local reviewed projection, and separate strict-interior/distance checks for further review | Deterministic scanline derivation avoids the queue/dependency but transfers topology and numeric maintenance to LandTrust; Esri `labelPointOperator` has unverified tie behavior and dependency details |
| Geometry contract | Accept only the 2D ArcGIS rings contract and fail closed on ambiguous grouping, invalid topology, unsupported ordinates/curves, CRS, or projection extent | Broader geometry support requires separate design and tests; the isolated experiment did not validate ring grouping or topology |
| Work limit | Review 1,000,000 counted evaluations per candidate; exhaustion produces no point and blocks that layer's point stage | Unmodified polylabel cannot enforce the count; choose an instrumented fork/implementation or another bounded algorithm before implementation |
| Numeric acceptance | Require exact serialized-point containment plus clearance greater than a sum of justified numeric upper bounds; keep source XY tolerance and geographic accuracy separate | If bounds cannot be established, leave numerical verification indeterminate. An operational margin can be considered only if labeled as a non-proven policy and explicitly accepted |
| Dependencies | Review the actually resolved versions and included-file notices, then commit a reviewed lockfile if adopted | Do not add overrides solely to force earlier proposed transitive versions; alternative dependencies remain open |

Before implementation, update the appropriate specification/contracts to include a deterministic offline work-limit-exhaustion case and the accepted geometry/topology rejection contract. Update the data model if it needs to persist the work budget/count/termination and numerical-bound components used by review. Reconcile the quickstart's current rule that any unknown review item blocks point query: an unknown source XY tolerance alone need not block exact-polygon membership under this proposal, while missing required computational bounds still blocks numerical clearance acceptance. These follow-up edits are not made here.
