# Research: SERNANP Point-Query Feasibility

**Status**: Stage 1 candidate-acquisition decisions accepted by Richard; later-stage research/design remains Draft. No SERNANP request has been made for Feature 003.
**Date**: 2026-10-27

## Decision Summary

| Topic | Draft decision | State |
| --- | --- | --- |
| Research sequence | Acquire and preserve candidates first; inspect the actual geometries before selecting point-preparation design | Stage 1 can be implemented independently; later choices remain deferred |
| Candidate choice | One GET per approved `/query` endpoint, `URLSearchParams`, fixed parameters, layers 1 then 8 sequentially, at most one feature/request | Accepted for Stage 1; does not authorize a live request |
| Point preparation | Compare bounded offline methods after inspecting the preserved candidate geometries; independently verify the exact serialized point | No method, projection, or general error policy selected |
| Geometry work | If polylabel remains a candidate, evaluate a counted one-million-probe proposal per candidate package | Draft alternative only; unmodified polylabel does not expose a stop-budget hook |
| Point query | Fixed MapServer layer Query operation, point geometry, explicit input CRS, point-intersection relation, only `objectid,anp_nomb`, no geometry, JSON | `anp_nomb` is an unconfirmed-semantics source attribute |
| Point feature cap | `resultRecordCount=5000` proposal, far below the saved 200,000 source maximum | Proposed operational limit; Richard review pending |
| Response read-stop thresholds | Candidate 16 MiB/request, 32 MiB/stage; point 8 MiB/request, 16 MiB/stage | Candidate values accepted for Stage 1; point values remain Draft. Preserve all complete chunks delivered, record possible crossing-chunk overshoot, and retain FR-011/SC-002 unchanged |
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

The saved metadata advertises order-by and pagination support; Esri documents `orderByFields` and `resultRecordCount`. The proposed selection is the lowest OID from that one ordered request; it is not representative or geographically relevant. Keep candidate-set transfer state separate from structural observations. If exactly one feature is returned, preserve/package its response for offline inspection even when `exceededTransferLimit` is true or invalid; disclose the incomplete/unknown set state. Acquisition may report absent or malformed structures, but does not decide topology validity or geometry eligibility. Zero features, more than one returned feature, or source/HTTP/ArcGIS error leaves no candidate package for that layer. Never make another request or select a replacement.

Candidate output fields are specified by the current Feature 003 requirement. The raw body and response facts must be retained even when the candidate is rejected. Candidate selection cannot be adjusted after seeing an unusable result within this feature's request cap.

## Interior-Point Method Proposal

### Alternative: Pole-of-Inaccessibility Method

One deferred alternative is a pinned JavaScript implementation of the **pole of inaccessibility** (polylabel) algorithm. Its upstream description gives a deterministic iterative subdivision approach and an explicit precision parameter; it supports polygon ring arrays with outer rings and holes. If later selected, evaluate it separately per validated component, including assigned holes, and define stable tie-breaks. This avoids relying on an unchecked centroid but still needs independent verification. It is not preferred or selected before the actual candidate geometries are inspected. See the [Mapbox polylabel algorithm documentation](https://github.com/mapbox/polylabel).

ArcGIS polygon rings use clockwise exterior rings and counterclockwise holes, and service-returned polygons are described as topologically simple in [Geometry objects](https://developers.arcgis.com/rest/services-reference/enterprise/geometry-objects/). The following is a candidate Draft adapter contract for later comparison against the acquired geometries, not a stage 1 requirement or behavior proven by the isolated experiment:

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

### Deferred Geometry Alternatives and Proposals (Stage 2)

No point-preparation approach is selected. After stage 1 preserves candidate geometries, compare bounded derivation and independent-verification methods against their actual component, hole, coordinate, CRS, and topology characteristics. The exact serialized point must be checked, not merely a pre-serialization search result. The isolated package experiment informs this comparison but did not validate the ArcGIS geometry adapter or production topology checks.

Deferred alternatives include `polylabel@2.1.0`, `proj4@2.22.0`, and Turf `booleanPointInPolygon`, a deterministic scanline method, and Esri `labelPointOperator`. Their synthetic feasibility, dependency/notice questions, geometry support, projection policy, deterministic tie behavior, work bounds, and numerical acceptance must be compared after candidate inspection. None is selected. If later considering the prior projection proposal, it uses a reviewed local working CRS and a declared area rule; do not silently use Web Mercator or angular distances. Any component grouping, hole handling, topology validator, projection rule, precision, and unsupported cases must be derived from the actual observed candidates and approved before point preparation.

### Draft Offline Work Limit and Termination

If polylabel is retained after stage 2 review, evaluate a deterministic maximum of **1,000,000 probe/cell evaluations per candidate package total across all components**. Count each initial-cell and subdivision-cell distance evaluation before it is performed. The reported narrow synthetic polygon used 201,782 probes at precision 0.001, but that single observation does not establish representative headroom or guarantee that actual candidates will finish. This remains an operation-count alternative, not a duration, memory, or source-size bound.

If an accepted algorithm has an explicit work budget, exhaustion should stop offline preparation with no point, preserve a `work_limit_exceeded` outcome and count, and block point authorization; do not use a partial result or acquire a replacement candidate. The polylabel API does not expose a probe budget/cancellation hook; the proposed count would require a reviewed implementation seam or another method. No production wall-clock default is proposed. Resolve the budget only after comparing approaches against acquired geometry; the experiment's two-second stress timeout is not a production proposal.

Keep five quantities distinct: (1) **source XY tolerance**, a source editing/topology or snapping parameter in declared units, not a statement of positional accuracy; (2) **computational error**, numerical error in transformations, point-to-segment distance, and point-in-polygon calculations; (3) **round-trip residual**, the measured difference after transforming particular coordinates out and back, which is an observation and not a general error bound; (4) **serialization residual**, the observed change after serializing and parsing the exact query coordinates; and (5) **geographic accuracy**, the real-world positional accuracy of the source geometry, which the saved metadata does not establish. Taking a maximum of observed residuals, dividing it for search precision, or multiplying it for clearance does not establish a combined error bound. The earlier `max(t_src,e_rt,e_floor)`, quarter-search-precision, and double-clearance formula is withdrawn as a demonstrated bound. A generic 1 mm floor is not justified by an API default tolerance or metadata precision as a positional-accuracy statement.

**Unknown source XY tolerance does not prevent a topological check against the exact preserved polygon.** A robust point-in-polygon check can report whether the exact parsed, serialized query point lies strictly inside those saved coordinates and outside their holes. Unknown XY tolerance does prevent a claim that the point's clearance exceeds that source tolerance; it remains an explicit limitation and is not converted into a positional-accuracy estimate. This distinction is a research consideration for stage 2, not a stage 1 gate.

One numerical-policy alternative is to serialize once, independently check strict interior in source and working CRS, compute distance to all boundaries, and require clearance beyond `E_num`, a sum of justified operation-specific upper bounds. Measured round-trip and serialization residuals are diagnostics, not bounds; geographic accuracy is separate. No component bounds or threshold values were established. Compare this alternative with practical review policies after candidate inspection; if no defensible bound can be established, explicitly leave geometry unresolved or seek Richard's decision on a clearly non-proven operational margin. Do not make that choice during stage 1.

If a search-based method is selected, its precision is an optimization stopping criterion, not coordinate accuracy or interior validity. Stage 2 must define how synthetic/adversarial verification reflects the actual observed geometry classes. The experiment's clearances and residuals are fixture observations only, not numerical bounds; no synthetic test establishes real-world source positional accuracy.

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

The interpreter records the own-property state and exact value of `exceededTransferLimit`: absent, boolean false, boolean true, or invalid (any other JSON value). Never coerce. For point query any true/invalid state makes result incomplete/unresolved; retain valid observed rows but do not classify as matched/empty. Candidate acquisition records this set-level flag separately; a structurally observed single geometry can proceed to offline inspection despite set-level true/invalid, with the set limitation preserved. No pagination. Validate complete 2xx response, strict UTF-8/JSON, non-array object root, own array `features`, each row a non-array object with own non-array `attributes`. Preserve rows and field values even if another row is invalid; any malformed row sets shape invalid and prevents complete matched/empty classification. An own root `error` property is an ArcGIS error irrespective of truthiness. `objectid` identity is eligible only as a nonnegative safe integer number; compare without coercion, and preserve strings/fractions/unsafe numbers as invalid observed values (raw body remains exact). `anp_nomb` is preserved verbatim as a source attribute with no semantic inference. A valid zero-row complete point response is `empty`; it is not a successful expected-positive verification. The separate expected-positive check passes only when candidate `objectid` is present in an otherwise complete, valid response. Empty does not prove coverage or absence of restrictions.

HTTP status and body facts remain visible even when later parsing finds an ArcGIS error or query result. Query errors are identified by an own `error` property; preserve the original value. A failure to read the body can retain partial bytes and HTTP facts but is not a query result. A source failure is distinct from an interpreter failure and a local persistence failure. A successful persistence record does not upgrade an incomplete query to a complete one.

## Evidence and Privacy

Use a new query-specific evidence root, never Feature 002's path. Under proposed thresholds, preserve every complete chunk delivered to the application and record `receivedByteCount`, `preservedByteCount`, threshold value/scope, and response/stage overshoot counters. Preserve the whole crossing chunk; do not report omitted bytes from a delivered chunk. Stop requesting more chunks after the threshold and do not decode/parse the resulting incomplete capture. A threshold may be exceeded by its crossing chunk and is not a hard memory, network-transfer, or storage bound. Candidate packages and offline derivation/review records are content-linked to the exact preserved candidate response. Do not print bodies. Evidence may contain public geometry/locations; keep local and ignored.

## Unresolved Planning and Acceptance Issues

1. **Stage authorization**: Stage 1 CLI syntax and scope are accepted: require `--stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>` and attempt layers 1 then 8 sequentially. The reference documents, but cannot enforce, out-of-band Richard approval; separate explicit authorization is still required before any live execution. Later-stage authorization syntax remains Draft.
2. **Candidate package CLI references**: derive-review and point-query commands accept one unapproved snapshot package reference per layer (`--candidate-package-layer-1 <id>` and/or `--candidate-package-layer-8 <id>`); at least one is required and lookup remains constrained beneath the query-evidence root. Do not accept arbitrary paths. A package ID does not mean geometry eligibility or human approval.
3. **Exit codes**: Stage 1 codes are accepted in [contracts/cli.md](./contracts/cli.md): `0` requires both requested layers to be persisted and structurally observed; `1` means available attempted outcomes were persisted but either layer missed that criterion, including empty, source failure, incomplete response, or a stage threshold preventing the next attempt; `2` means configuration or local execution/persistence failure. Help returns 0. This is structural observation only and does not assert geometry eligibility. True/invalid candidate-set transfer state does not discard the observed feature. Later point-stage codes remain Draft. Empty is a valid observation, not a transport/parse error.
4. **Operational limits**: the Stage 1 candidate limit is accepted at 16 MiB/request and 32 MiB/stage, with whole-chunk preservation, overshoot counters, and no hard resource-bound claim. The 5,000 point feature limit and 8 MiB/request, 16 MiB/stage point thresholds remain Draft proposals. These decisions do not revise FR-011/SC-002.
5. **Stage 2 geometry/dependency proposals**: after inspecting preserved candidates, review resolved transitive versions/notices only for methods still under consideration; then choose supported geometry/topology handling and projection policy, and determine whether an algorithm work budget is needed. Direct package pins and the report's lockfile results remain unaccepted.
6. **Numerical acceptance**: decide whether the proposed `E_num` sum of independently justified upper bounds is implementable. Unknown source XY tolerance does not block exact topological membership against the preserved polygon, but it must remain unknown and cannot support a clearance-beyond-tolerance claim. Missing conservative computational bounds leaves numerical-clearance verification indeterminate. No numerical policy is accepted.
7. **Snapshot staleness**: current source capability/field metadata may differ from the saved 2026-10-27 observation. The four-request limit leaves no discovery refresh; decide whether the snapshot suffices or change scope explicitly.

The remaining issues concern later stages or source snapshot sufficiency. None authorizes a SERNANP request. Stage 1 design acceptance is not live authorization; candidate acquisition and point-query execution each require separate explicit authorization.

## Incremental Research Sequence and Stage 1 Gate

1. **Candidate acquisition and observation**: the bounded first implementation uses the accepted fixed layer endpoints and one-feature request. Preserve exact response bytes and record request outcome, elapsed time, received/preserved byte counts, HTTP facts, parse/response structure, candidate-set transfer state, returned feature count, identifiers/attributes, and one descriptive geometry observation per returned feature (for example geometry/rings member kinds, spatial-reference declaration, coordinate dimensions/counts, and raw-coordinate extent when safely computable). No component count, point, topology-validity, or geographic-accuracy claim is made.
2. **Offline inspection and point preparation**: inspect the acquired, preserved geometry packages before choosing which supported geometry classes, topology validator, algorithm, projection, dependency, work limit, precision, and numerical acceptance policy are practical. Compare alternatives against actual observed ring counts, holes, multipart structure, dimensions and CRS. Unsupported candidates remain unresolved research findings; no automatic replacement acquisition occurs.
3. **Separately authorized point queries**: only reviewed geometry/point packages may proceed under a new explicit authorization, with the existing request ceiling and per-attempt timeout.
4. **Findings and design follow-up**: summarize source and offline observations separately, limitations, unsupported cases, and any specification/model changes required. Neither an empty nor positive point response makes coverage or product-risk claims.

Stage 1 request, authorization-reference/timeout inputs, candidate thresholds, structural-observation boundary, persistence rules, and exit behavior are accepted and recorded in the feature documents. The Stage 1 task list translates those decisions into implementation and offline verification work. Geometry choices are not prerequisites. Remaining review items concern stages 2–4, point-query response limits, current metadata sufficiency, and future live authorization.

## Recommended Draft Decisions and Specification Follow-Up

### Richard's Scoped Acceptance — Stage 1 Only

Richard accepted candidate acquisition and observation only. The accepted Stage 1 choices are the exact GET/`URLSearchParams` request to each approved layer `/query` endpoint, fixed parameters and layer order in [spec.md](./spec.md), required CLI stage/authorization-reference/timeout arguments, independent Feature 002-range timeouts through body reading, 16 MiB per-response and 32 MiB stage read-stop thresholds, structural interpretation without topology or point readiness, query-specific exclusive persistence, and Stage 1 exit-code behavior. The authorization reference documents an external approval and is not itself authorization. This acceptance records design decisions and permits Stage 1 task generation only; it does not authorize implementation or a live request. Stages 2–4, point-query limits, and all geometry/dependency/projection/numerical choices remain Draft.

The earlier stage-1-specific open questions below are resolved by this acceptance. They are not a prerequisite to Stage 1 task generation. Remaining research decisions apply to later stages or implementation details that do not alter the accepted behavior.

| Decision | Recommendation | Alternative / limitation |
| --- | --- | --- |
| Stage 1 | Implement acquisition/observation independently with accepted fixed GET requests, exact-byte preservation, response facts and descriptive structural summaries | Structural observations do not validate topology; implementation and live execution remain separately gated |
| Derivation approach | Defer selection until the preserved candidate geometries have been inspected; compare polylabel, scanline/triangulation, and Esri operator alternatives against those geometries | The isolated synthetic experiment is preliminary feasibility evidence only and may not reflect actual candidates |
| Geometry contract | Derive a supported-geometry/rejection contract from observed candidate structures and reviewed topology requirements | The earlier simple 2D rings contract remains a draft alternative; it is not a stage 1 gate or established source fact |
| Work limit | Decide after selecting a candidate stage 2 method; if polylabel remains under consideration, review the one-million evaluation proposal and no-point-on-exhaustion outcome | Unmodified polylabel cannot enforce the count; budget implementation may favor another method |
| Numeric acceptance | Separate exact serialized-polygon membership from real-world geographic accuracy; decide practical clearance treatment after the CRS and candidate geometry are known | `E_num` upper bounds are not established; unknown source XY tolerance does not itself prevent exact-polygon membership |
| Dependencies | Do not select/install a dependency for stage 1; review actual graph and included-file notices only if a stage 2 dependency is selected | The isolated versions/licenses and lockfile reproducibility findings are inputs to later review, not an adoption decision |

Stage 1 decisions have been accepted and are reflected in its task list; this acceptance does not authorize implementation or a live request. Do not wait for a derivation algorithm, projection library, topology verdict, or general numerical-error policy to implement Stage 1. After acquisition, update the specification/contracts and data model for whichever stage 2 method and verification policy are later accepted, including unsupported outcomes and any work-limit termination. Reconcile the quickstart's review gate with that accepted stage 2 policy. Those later follow-up edits are deferred.
