# Quickstart: SERNANP Point-Query Feasibility

**Status**: Draft — implementation and live stages are not authorized by this guide.  
**References**: [specification](./spec.md), [plan](./plan.md), [research](./research.md), [data model](./data-model.md), [CLI contract](./contracts/cli.md).

## Scope and Stage Order

The feature is planned as two separately authorized live stages with a complete offline derivation/review workflow between them:

1. Candidate acquisition: at most one request per layer, in order 1 then 8. Preserve the response and at most one polygon candidate. No discovery call and no replacement candidate.
2. Offline derivation/review: each acquisition record assigns a stable UUID `candidatePackageId` per eligible geometry and links it to the source body and geometry snapshot. `candidate-package.json` is an immutable, exclusively created acquisition snapshot; it contains no mutable human-review fields. Invoke `--stage derive-review` with `--candidate-package-layer-1 <id>` and/or `--candidate-package-layer-8 <id>`. The CLI resolves only `candidate-packages/<UUID>/candidate-package.json`, derives a point and independent-check record into immutable `derivation.json`, and makes no source request. A human reviews the original geometry/body, OID, source CRS, transform, method/version, exact serialized point, tolerance/clearance and verifier outputs, then records approve/reject, reviewer/time/rationale, candidate-geometry hash and derivation hash exclusively in immutable `review.json`. Point-query mode requires matching hashes and an approved decision. Changed derivations or decisions are recorded as separate versions; existing artifacts are not overwritten.
3. Point query: only after separate explicit authorization and an approved review record. At most one request per approved layer, in order 1 then 8.

The total maximum is four SERNANP requests. Candidate acquisition and point query require distinct explicit authorizations and references. Candidate package IDs resolve under `evidence/local/sernanp-spatial-query/`, never as arbitrary paths. An unused request cannot be reassigned. Nothing in this draft or its commands authorizes a source request.

## Draft Limits and Response Handling (Pending Review)

Proposed limits are `resultRecordCount=1` for candidate acquisition and `resultRecordCount=5000` for point queries, below the saved source `maxRecordCount=200000`. Proposed application read-stop thresholds are 16 MiB per candidate response (32 MiB per acquisition stage) and 8 MiB per point response (16 MiB per point stage). These are not source guarantees and remain unaccepted. Once a threshold is reached, preserve every complete chunk already delivered, including the whole crossing chunk; record received/preserved bytes, threshold scope/value, and any overshoot; stop requesting more chunks, mark capture incomplete, and skip decoding/parsing. A crossing chunk and already in-flight data may exceed the threshold, so it is not a hard memory, network-transfer, or storage bound. This preserves FR-011/SC-002's all-delivered-bytes requirement. A transfer-limit flag describes candidate-set or point-result completeness separately from eligibility of one returned candidate geometry. Do not paginate or continue.

## Offline Verification (After Implementation)

Use controlled synthetic bodies and geometry fixtures only. No SERNANP request is part of unit testing. The test suite must cover:

- Candidate one-feature limit, stable candidate selection, no replacement, empty candidate, true/false/absent/invalid candidate transfer flag independent from single-geometry eligibility, unsupported/invalid geometry, holes, multipart geometry, CRS/transform failures, boundary points, precision round-trip, and independent-verifier disagreement.
- Query positive result including the candidate OID, multiple matches, valid empty and failed expected-positive cases, malformed UTF-8/JSON, unexpected roots/rows/attributes, ArcGIS error, HTTP error, interrupted body, timeout/no response, true/false/absent/invalid transfer flags, invalid/missing/unsafe identifiers, response/stage threshold crossings with whole-chunk overshoot, and local persistence errors.
- Sequential layer order, no overlap, each request's explicit timeout, the four-request ceiling, separate authorizations, and refusal to run a point query without reviewed candidate provenance.
- Preservation of every complete chunk delivered, including a threshold-crossing chunk, with matching received/preserved counters and overshoot; query-specific filenames and records, exclusive collisions, body-before-record ordering, stage-manifest ordering, and no mutation of Feature 002 evidence.
- Import safety and bounded output without raw bodies or credentials.

Intended focused commands once the test file exists:

```powershell
npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-spatial-query-probe.test.js
npm.cmd exec -- eslint scripts/sernanp-spatial-query-probe.js scripts/sernanp-spatial-query-probe-core.js scripts/sernanp-spatial-query-request.js scripts/sernanp-candidate-geometry.js scripts/sernanp-query-interpretation.js scripts/sernanp-spatial-query-evidence.js
npm.cmd exec -- prettier --check scripts/sernanp-spatial-query-probe.js scripts/sernanp-spatial-query-probe-core.js scripts/sernanp-spatial-query-request.js scripts/sernanp-candidate-geometry.js scripts/sernanp-query-interpretation.js scripts/sernanp-spatial-query-evidence.js scripts/__tests__/sernanp-spatial-query-probe.test.js
```

These commands are proposals; they have not been run, and the named source/test files do not exist as part of this planning task.

## Live Candidate Acquisition

Only after implementation review and separate explicit authorization for this stage, supply an explicit timeout for each request and run candidate acquisition once. It makes no more than one request per approved layer. Review body/record and confirm the requested layer and OID. If exactly one returned feature has usable polygon geometry and CRS, it may proceed to offline review even when the candidate-set transfer flag is true or invalid; retain that set-level limitation. Empty, more than one feature, failure, or unusable geometry leaves the layer unresolved. Do not search for another candidate.

## Offline Candidate Review Gate

Before any point-query command:

- Verify the preserved source body, candidate feature ID, requested layer and source CRS.
- Review the geometry and its ring/component interpretation, derivation method and exact version, working CRS and transformations, derivation precision, independently measured strict-interior/boundary clearance, exact serialized query point, and verifier result.
- Record human approval linked to the exact geometry and derivation. Any changed geometry, method, CRS or point requires new review.
- Treat `anp_nomb` as an original source attribute with unconfirmed meaning, not an official name or verified display label. Review the proposed feature/byte thresholds, whole-chunk overshoot behavior, dependencies, projection and distinct tolerance/error quantities in [research.md](./research.md).

If any item is unknown or fails, no point query is made for that layer. A true/invalid candidate-set flag does not alone disqualify a usable single geometry, but its incomplete/unknown set status remains visible in the package and review.

## Live Point Query

Only after the offline gate and separate explicit point-query authorization, run one request per approved reviewed layer with an explicit independent timeout and layer-specific candidate package ID. Use the fixed operation, reviewed point/CRS, `esriGeometryPoint`, `esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, and proposed `resultRecordCount=5000`. No retry, pagination, continuation, or automatic empty-result search is allowed.

Review byte counters/capture status, HTTP/body state, decoding/parsing/shape, ArcGIS errors, transfer-limit state, every returned `objectid` and original `anp_nomb` value, candidate-ID inclusion, and persistence separately. Compare only nonnegative safe-integer numeric OIDs without coercion. `anp_nomb` semantics remain unconfirmed. A transfer-limited response preserves observed matches but is incomplete. A valid empty result is recorded as `empty`, but fails expected-positive verification; proposed CLI exit is 1. Empty is not evidence of coverage or no risk. Positive establishes only the point/layer/query relationship.

Keep all Feature 003 evidence under its query-specific local path. Do not write to Feature 002 evidence, print raw bodies, or commit local live evidence without separate review. Neither a positive nor empty result establishes district coverage, territorial risk, ownership, buildability, purchase safety, or future source reliability.
