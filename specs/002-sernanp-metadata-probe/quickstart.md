# Quickstart: SERNANP Metadata Probe

**Status**: Implemented; offline verification and two authorized live executions are recorded below.

References:
- [Specification](./spec.md)
- [Plan](./plan.md)
- [Data model](./data-model.md)
- [CLI contract](./contracts/cli.md)
- [Module interfaces](./contracts/modules.md)

## Current State

Feature 002 implementation is present. Recorded offline verification and two explicitly authorized live executions appear below. Any future live execution still requires explicit authorization; this guide does not authorize one.

The first recorded live attempt did not receive an HTTP response from either layer. The second received and validated metadata from both layers. Neither execution establishes territorial coverage or spatial-query feasibility.

Run commands from the repository root in Windows PowerShell.

## Environment

```powershell
node --version
npm.cmd --version
```

Expected baseline: Node.js v24.21.0 and npm 11.19.0.

If dependencies need restoration after checkout:

```powershell
npm.cmd ci
$LASTEXITCODE
```

Dependency installation may contact the package registry. It is not a SERNANP probe or an offline unit test. Stop on installation failure and retain the actual error.

The previously accepted dependency vulnerability remains a recorded limitation. Successful installation does not establish a clean security audit.

## Offline Verification After Implementation

The proposed feature test files are:

- scripts/__tests__/sernanp-metadata-probe.test.js
- scripts/__tests__/sernanp-request.test.js
- scripts/__tests__/sernanp-metadata.test.js
- scripts/__tests__/sernanp-evidence.test.js

Run the full unit suite and existing quality checks:

```powershell
npm.cmd test
$LASTEXITCODE

npm.cmd run lint
$LASTEXITCODE

npm.cmd run format:check
$LASTEXITCODE
```

Inspect each result separately. Existing setup tests passing does not prove that the new feature tests exist or passed. Confirm that the four feature test files are discovered and their cases execute.

Unit tests must use controlled data and mocks without live source requests. Do not add passWithNoTests or bypass failing checks.

## Help and Invalid Configuration After Implementation

```powershell
node scripts/sernanp-metadata-probe.js --help
$LASTEXITCODE
```

Expected: usage information, exit 0, no requests and no execution evidence.

```powershell
node scripts/sernanp-metadata-probe.js
$LASTEXITCODE
```

Expected: missing-timeout configuration error, exit 2, no requests and no execution evidence.

## Explicit Live Research Execution

Run only after implementation review and explicit authorization for live execution.

Choose the timeout deliberately. There is no default. The accepted integer range is 1 through 2147483647 milliseconds.

```powershell
$probeTimeoutMs = Read-Host 'Enter the explicit timeout in milliseconds'
node scripts/sernanp-metadata-probe.js --timeout-ms "$probeTimeoutMs"
$probeExitCode = $LASTEXITCODE
Write-Output "ProbeExitCode: $probeExitCode"
```

One valid execution processes layers 1 and 8 sequentially, once each, without automatic retries. Each layer has an independent timeout through body reading.

- Exit 0: both layers produced valid metadata and required evidence was persisted.
- Exit 1: both outcomes were persisted, but at least one did not produce valid metadata.
- Exit 2: configuration or local execution/persistence failure; evidence may be absent or incomplete.

A source failure can provide useful research evidence. Do not rerun automatically or overwrite previous records.

## Evidence Review

Use the execution location reported by the CLI under:

`evidence/local/sernanp/<executionId>/`

Review:
- execution.json and its layer-record references.
- layer-1.json and layer-8.json.
- Available body files, including incomplete responses.
- Timeout configuration, elapsed durations and observed stages.
- HTTP facts, findings and metadata-validation reasons.
- Preservation of original source values.

A body.bin file contains original body bytes exposed by the HTTP client. It is not necessarily text or valid JSON. Do not overwrite it while inspecting its contents.

The existence of execution.json alone does not prove complete or valid evidence. Verify the referenced records and applicable body files.

Keep live evidence separate from synthetic examples and unit-test data. Do not automatically commit evidence/local/ or promote files to evidence/reviewed/.

## Recording Results

For each explicitly executed verification, record actual commands, runtime, exit codes, test discovery and observed limitations. Preserve failure reports instead of substituting expected results.

Metadata success does not establish spatial-query feasibility, district coverage, absence of risk or purchase safety. No performance guarantee or permanent source-unavailability conclusion follows from the recorded executions.

## Verification Record

This record separates controlled offline verification from the two authorized live executions. The local execution evidence remains under the ignored `evidence/local/` path and is referenced here without copying response bodies.

### Offline Verification

Previously reported T013 offline verification:

| Command | Exit code | Result |
| --- | ---: | --- |
| `npm.cmd test` | 0 | 5 suites, 140 tests passed |
| `npm.cmd run lint` | 0 | Passed |
| `npm.cmd run format:check` | 0 | Passed |

After the console-diagnostic changes, a later full offline verification was also reported:

| Command | Exit code | Result |
| --- | ---: | --- |
| `npm.cmd test` | 0 | 5 suites, 147 tests passed |
| `npm.cmd run lint` | 0 | Passed |
| `npm.cmd run format:check` | 0 | Passed |

The runtime reported during readiness verification was Node.js v24.21.0 and npm 11.19.0. Before the T013 results above, a focused run covering the four feature suites was reported as passing with 4 suites and 128 tests (exit code 0). The 140-test T013 full run was followed by the later 147-test full run after the console-diagnostic changes. All results in this section are previously reported; none of these commands were rerun for this documentation update.

### First Authorized Live Attempt

The first authorized execution used a 30000 ms timeout independently for each layer. The exact command and captured exit code were:

```powershell
node scripts/sernanp-metadata-probe.js --timeout-ms 30000
$probeExitCode = $LASTEXITCODE
Write-Output "ProbeExitCode: $probeExitCode"
```

Actual console output:

```text
Execution ID: d0fdcec0-7de6-4be6-a54b-73a9300f648e
Evidence location: E:\DOCUMENTOS\github\landtrust\evidence\local\sernanp\d0fdcec0-7de6-4be6-a54b-73a9300f648e
Layer 1: metadata not_run; findings: request_failed (fetch failed)
Layer 8: metadata not_run; findings: request_failed (fetch failed)
Exit code: 1
ProbeExitCode: 1
```

The existing execution record reports `startedAt` `2026-10-27T04:22:39.375Z`, `finishedAt` `2026-10-27T04:22:39.502Z`, and exit code 1. The referenced layer records and observations are:

| Requested layer | Consulted at (UTC) | Elapsed (ms) | Stage | HTTP status | Body complete | Metadata validation | Findings |
| ---: | --- | ---: | --- | ---: | --- | --- | --- |
| 1 | `2026-10-27T04:22:39.378Z` | 118.31419999999999 | `no_response` | null | false | `not_run` | `request_failed` (`TypeError`, `fetch failed`) |
| 8 | `2026-10-27T04:22:39.499Z` | 2.2659000000000162 | `no_response` | null | false | `not_run` | `request_failed` (`TypeError`, `fetch failed`) |

`execution.json` and both referenced layer records exist. The manifest references layer 1 then layer 8, and each layer record has the same execution ID and configured timeout. Both records have `bodyFile: null` and `receivedByteCount: 0`; no body files are applicable because neither request received a response. The ignored local evidence reference is `evidence/local/sernanp/d0fdcec0-7de6-4be6-a54b-73a9300f648e/`.

### Second Authorized Live Execution

Richard later authorized one additional execution with a 30000 ms timeout independently for each layer. It ran once from the repository root using:

```powershell
node scripts/sernanp-metadata-probe.js --timeout-ms 30000
$probeExitCode = $LASTEXITCODE
Write-Output "ProbeExitCode: $probeExitCode"
```

The reported process exit code was 0. The execution ID is `3e457406-f16f-40bb-8847-fb757ab386bb`; its ignored local evidence is at `evidence/local/sernanp/3e457406-f16f-40bb-8847-fb757ab386bb/`.

The saved manifest records `startedAt` `2026-10-27T13:18:34.665Z`, `finishedAt` `2026-10-27T13:18:34.814Z`, timeout 30000 ms, exit code 0 and layer order 1 then 8. Both referenced layer records and applicable body files exist. The body-file lengths match their recorded byte counts.

| Requested layer | Saved metadata `layerId` | Saved `layerName` | Saved `layerType` | Consulted at (UTC) | Elapsed (ms) | HTTP status | Content-Type | Stage | Body bytes / complete | Validation | Findings |
| ---: | ---: | --- | --- | --- | ---: | ---: | --- | --- | --- | --- | --- |
| 1 | 1 (matches requested ID) | `ANP Nacional Definitiva` | `Feature Layer` | `2026-10-27T13:18:34.668Z` | 122.5266 | 200 | `text/plain; charset=UTF-8` | `body_complete` | 6213 / true | `valid` | none |
| 8 | 8 (matches requested ID) | `Zona Amortiguamiento` | `Feature Layer` | `2026-10-27T13:18:34.795Z` | 16.677600000000012 | 200 | `text/plain; charset=UTF-8` | `body_complete` | 5983 / true | `valid` | none |

Both records report successful decoding and JSON parsing, no metadata validation reasons, and no findings. The saved `metadata.layerId` matches `requestedLayerId` for each record. The body files are `layer-1-body.bin` and `layer-8-body.bin`; their contents are not copied here.

### Limitations

- In the first execution, both failures occurred before an HTTP response. The records preserve `TypeError` and `fetch failed`, but do not establish the underlying cause. The second execution's successful metadata responses do not explain the first failures.
- Successful metadata retrieval does not establish spatial-query feasibility, territorial coverage, purchase safety or future source reliability. The first failed and second successful executions are observations from those runs only.
- The previously accepted dependency vulnerability remains a separate deferred limitation; neither execution addressed it.
