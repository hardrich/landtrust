# Module Interfaces: SERNANP Metadata Probe

**Status**: Draft - proposed internal interfaces; implementation pending.

References:
- [Plan](../plan.md)
- [Data model](../data-model.md)
- [CLI contract](./cli.md)

These interfaces describe implementation responsibilities. They do not introduce a production connector framework or new dependencies.

## Request Module

Proposed file: `scripts/sernanp-request.js`

Operation: `requestLayer(options, dependencies)`.

Input:
- options.requestedLayerId: approved integer layer ID, 1 or 8.
- options.timeoutMs: validated explicit timeout.
- Dependencies expose HTTP access, consultation time, monotonic elapsed time and timer scheduling/cancellation for deterministic tests.

The module resolves the approved URL internally. It does not accept arbitrary source URLs.

Output:
- Request identity and consultation timestamp.
- Configured timeout, elapsed duration and last observed stage.
- Available HTTP status, response URL and Content-Type.
- Complete or partial body bytes, or null when no HTTP response was received.
- Body completeness, retained byte count and request/body findings.

Behavior:
- One GET without request body or automatic retries.
- Timeout remains active through body reading.
- Clear the timer on every completion or failure path.
- Expected source failures return observable outcomes instead of discarding received evidence.
- Unexpected local programming or configuration failures may reject and follow the CLI local-error path.
- Do not decode, validate metadata, write files or assign territorial risk.

## Metadata Module

Proposed file: `scripts/sernanp-metadata.js`

Operation: `interpretLayerResponse(input)`.

Input:
- Requested layer ID.
- Observed HTTP status.
- Body completeness and original retained bytes.

Output:
- decodingStatus.
- jsonParsingStatus.
- metadataValidation with ordered reasons.
- Extracted metadata.
- Interpretation findings.

Behavior:
- Deterministic interpretation without network, filesystem or clock access.
- Apply the reviewed UTF-8 policy and FR-20.
- Preserve source values and input bytes.
- Return explicit not_run states when interpretation cannot proceed.
- Keep HTTP, parsing, ArcGIS and validation facts distinct.
- Do not mutate or erase request/body findings; orchestration combines them with interpretation findings.

## Evidence Module

Proposed file: `scripts/sernanp-evidence.js`

Operations:
- `prepareExecutionDirectory(options)`.
- `writeLayerEvidence(options)`.
- `writeExecutionRecord(options)`.

Responsibilities:
- Prepare the exclusive execution directory under the approved local evidence root.
- Write applicable body bytes before their corresponding layer JSON record.
- Write execution.json only after both layer records have been persisted.
- Use exclusive file creation and await completed writes.
- Return written paths only after successful operations.
- Reject with available path and original error context on local failures.
- Preserve existing and partially written evidence without automatic retry, overwrite or deletion.

Filesystem operations are replaceable in tests. The evidence module does not make source requests, interpret metadata or choose territorial conclusions.

## CLI and Orchestration Module

Proposed file: `scripts/sernanp-metadata-probe.js`

Responsibilities:
- Parse and validate arguments according to cli.md.
- Keep argument parsing separately testable.
- Handle help and configuration errors before evidence creation or requests.
- Generate execution identity and prepare storage.
- Process layer 1 followed by layer 8.
- Combine request facts, interpretation results and execution identity into the per-layer contract.
- Persist each outcome independently.
- Continue after a successfully recorded source failure.
- Stop further source requests when a local error prevents reliable continuation.
- Write the final execution record and apply exit-code precedence.
- Report outcomes without claiming source feasibility or territorial coverage.

Importing modules for unit tests must not initiate requests, create evidence or terminate the process. Direct CLI invocation is the explicit execution boundary.

## Error Ownership

- Request/body source failures become request-module outcomes.
- Decoding, parsing and FR-20 failures become metadata-module results.
- Configuration and local persistence failures follow the CLI local-error path.
- No layer outcome is fabricated for an unattempted layer.
- Failure to save evidence must not be described as a source failure.
- No module automatically changes timeout settings or retries requests.

## Verification Status

These interfaces are design proposals. No implementation, tests or live execution are claimed. Detailed task decomposition follows final planning review.
