# Quickstart: SERNANP Metadata Probe

**Status**: Draft - instructions for future implementation verification.

References:
- [Specification](./spec.md)
- [Plan](./plan.md)
- [Data model](./data-model.md)
- [CLI contract](./contracts/cli.md)
- [Module interfaces](./contracts/modules.md)

## Current State

Feature 002 implementation is pending. Commands targeting the SERNANP scripts and tests below must not be executed until those files have been implemented and reviewed.

No command result, source availability or territorial coverage is claimed by this guide.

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

Metadata success does not establish spatial-query feasibility, district coverage, absence of risk or purchase safety. No performance guarantee or permanent source-unavailability conclusion follows from one execution.
