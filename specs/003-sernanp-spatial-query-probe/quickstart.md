# Quickstart: SERNANP Point-Query Feasibility

**Status**: Stage 1 design accepted; implementation and every live stage still require their applicable review and explicit authorization. Stages 2–4 remain Draft.
**References**: [specification](./spec.md), [plan](./plan.md), [research](./research.md), [data model](./data-model.md), [CLI contract](./contracts/cli.md).

## Scope and Stage Order

The feature proceeds in four reviewable stages:

1. **Candidate acquisition and observation**: after separate authorization, make at most one request per approved layer, in order 1 then 8. Preserve request/body outcomes and original bytes; report response structure, transfer state, and descriptive geometry characteristics. A single feature with a structurally present geometry object may receive an immutable, unapproved `candidatePackageId` snapshot. This does not assert valid topology, usable CRS/OID, geometric eligibility, a derived point, or human approval. No discovery or replacement request.
2. **Offline inspection, point preparation and independent verification**: inspect the actual preserved geometries before selecting a bounded method, projection, dependency, topology policy, work limit or numerical acceptance policy. Invoke `--stage derive-review` with `--candidate-package-layer-1 <id>` and/or `--candidate-package-layer-8 <id>`. The CLI resolves only `candidate-packages/<UUID>/candidate-package.json`, derives a point and independent-check record into immutable `derivation.json`, and makes no source request. Unsupported geometry remains unresolved. A human reviews the original geometry/body, OID, source CRS, method/version, exact serialized point and verifier outputs, then records approve/reject, reviewer/time/rationale, candidate-geometry hash and derivation hash exclusively in immutable `review.json`. Point-query mode requires matching hashes and an approved decision. Changed derivations or decisions are recorded as separate versions; existing artifacts are not overwritten.
3. **Separately authorized point queries**: only after an approved review record. At most one request per approved layer, in order 1 then 8.
4. **Findings and design follow-up**: report request and interpretation outcomes, unsupported cases and limitations. Do not infer coverage or product risk.

The total maximum is four SERNANP requests. Candidate acquisition and point query require distinct explicit authorizations and references. Candidate package IDs resolve under `evidence/local/sernanp-spatial-query/`, never as arbitrary paths. An unused request cannot be reassigned. Nothing in this draft or its commands authorizes a source request.

## Stage 1 Accepted Limits and Later-Stage Proposals

For accepted candidate acquisition, use `resultRecordCount=1`, one GET request per approved layer in order 1 then 8, and fixed parameters in the [module contract](./contracts/modules.md). Accepted application read-stop thresholds are 16 MiB per candidate response and 32 MiB per acquisition stage. For later point queries, `resultRecordCount=5000` and thresholds of 8 MiB per response/16 MiB per stage remain Draft proposals; the saved source `maxRecordCount=200000` is not an adopted operational limit. At an accepted Stage 1 threshold, preserve every complete chunk delivered, including the whole crossing chunk; record received/preserved bytes, threshold scope/value, and overshoot; stop requesting more chunks, mark capture incomplete, and skip decoding/parsing. A crossing chunk and already in-flight data may exceed the threshold, so it is not a hard memory, network-transfer, or storage bound. This preserves FR-011/SC-002's all-delivered-bytes requirement. A transfer-limit flag describes candidate-set completeness separately from eligibility of one returned geometry. Do not paginate or continue.

## Offline Verification (After Implementation)

Use controlled synthetic bodies and geometry fixtures only. No SERNANP request is part of unit testing. The test suite must cover:

- Candidate acquisition: exactly one request per approved layer, fixed `objectid ASC` request ordering, one-feature response limit, sequential persistence, and no post-response selection or replacement. Cover valid empty versus true/invalid transfer-limited zero-feature response, source failure versus local persistence failure, incomplete/threshold-stopped/malformed body, unexpected shape, multiple returned features, all transfer-flag states, exact byte counts, and structural geometry fields without topology claims. Verify any candidate snapshot is unapproved and has no derived point or human-review fields.
- Offline preparation after acquisition: inspect synthetic geometries, then test only the selected method's supported/unsupported geometry cases, holes, multipart geometry, CRS/transform behavior, boundary points, precision round-trip, work limits, and independent-verifier disagreement.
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

Only after implementation review and separate explicit authorization for this stage, supply an explicit timeout for each request and run candidate acquisition once. It makes no more than one request per approved layer. Review each record's request outcome, elapsed time, received/preserved bytes, HTTP facts, decoding/parsing/shape status, feature count, transfer flag, and structural geometry observations. A valid zero-feature response with false/absent transfer flag is an `empty` observation; true/invalid flag with zero features is incomplete, not empty. A source failure with successfully persisted evidence is distinct from an empty response. A local persistence failure is exit 2 and must not claim successful evidence. Multiple features violate the selection contract; no feature is selected after the fact. A single geometry-object snapshot remains unapproved and may proceed to offline inspection without topology/eligibility claims. No replacement request.

For accepted candidate acquisition, exit 0 means both layers produced persisted, complete 2xx, parseable responses with no ArcGIS error, expected feature/row shape, exactly one feature, own `objectid` and `anp_nomb` keys, and a non-null object geometry member. Values are preserved without type coercion. This structural result does not mean the geometry is valid or point-ready. Exit 1 means available outcomes were persisted but either layer did not meet that criterion, including empty, source failure, incomplete, malformed, unexpected shape, or threshold preventing the next request. Exit 2 means configuration or local execution/persistence failure. See the [CLI contract](./contracts/cli.md). Point-stage exit criteria remain Draft.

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
