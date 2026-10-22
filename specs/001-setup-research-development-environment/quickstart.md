# Planned Validation: E0 Research Development Environment

**Status:** Not executed; requires implementation
**Updated:** 2026-10-20
**Plan:** [plan.md](./plan.md)

Run from the repository root in Windows PowerShell after the selected implementation tasks are complete. These are expected outcomes, not recorded results. No personal directory or feature branch name is required.

## Prerequisites

- Node.js 24.21.0 and the compatible npm version recorded during implementation.
- Implemented package.json, committed package-lock.json, configuration, sample script, and tests.
- Network access for dependency installation when packages are not cached.

Check the actual environment:

```powershell
node --version
npm.cmd --version
Get-Content .nvmrc
```

Expected Node output: v24.21.0. A mismatch must be resolved before recording baseline verification; .nvmrc and engines metadata do not automatically switch the runtime.

## Reproducible Installation

```powershell
npm.cmd ci
$LASTEXITCODE
git diff --exit-code -- package.json package-lock.json
$LASTEXITCODE
```

Both exit codes should be zero. npm ci consumes the matching lockfile without modifying either manifest. The initial lockfile is generated during implementation using npm install, not npm ci.

Validate missing/inconsistent lockfile failures only in an isolated disposable copy: npm ci must return nonzero. Do not remove or deliberately corrupt the working repository's manifests.

## Native ESM Verification

```powershell
node scripts/sample-probe.js
$LASTEXITCODE
npm.cmd run verify-offline
$LASTEXITCODE
```

Both should exit zero with clearly labeled synthetic output. This executes the implemented sample using native imports and no Babel/build step. It does not query or verify a territorial source.

## Unit Tests

```powershell
npm.cmd test
$LASTEXITCODE
```

Expected: zero, with behavior tests for valid controlled input, invalid input, and a rejected asynchronous dependency. Test data/mocks stay in the relevant scripts/__tests__/*.test.js files. There must be no live requests or experimental VM flags. Jest transforms modules; its success does not replace the separate native ESM check.

## Non-Mutating Quality Checks

```powershell
npm.cmd run lint
$LASTEXITCODE
npm.cmd run format:check
$LASTEXITCODE
npm.cmd run format
$LASTEXITCODE
git status --short
```

Expected on compliant code: zero for each check, with no source edits caused by them. format is a compatibility alias for the same non-mutating formatting check.

In disposable copies, verify an intentional code-quality error causes lint to return nonzero and a formatting error causes Prettier --check to return 1. Do not leave deliberate failures in maintained files. Prettier exit 2 indicates a tool/configuration problem.

## Evidence and Review

```powershell
git check-ignore -- evidence/local/setup-check.json
git check-ignore -- evidence/reviewed/setup-check.json
git diff --check
git status --short
```

Expected: the local example path is ignored (exit 0); the reviewed example path is not ignored (exit 1). These commands do not create evidence. git diff --check should exit zero for tracked working changes. Review new files separately as well.

Review maintained text for English and UTF-8. Do not claim that successful JSON parsing proves every document's encoding or language.

After dependencies are installed, repeat native verification and tests without external service access. No live probes are part of these commands.

## Record Actual Results

Record OS/PowerShell, Node/npm and selected dependency versions, commands, exit codes, actual outcomes, and remaining limitations. No timing or coverage target is imposed.

These checks have not run yet. Planning produces design documents; /speckit-tasks subsequently creates tasks.md, and implementation creates the executable files. Do not report this feature complete until its implementation and required checks pass.
