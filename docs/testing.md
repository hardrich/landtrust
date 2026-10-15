# Testing Guide

**Scope:** E0 research scripts
**Status:** Ratified
**Last updated:** 2026-10-15

## Accepted Baseline

- JavaScript with Node.js 24.21.0.
- Jest for unit tests.
- import/export in source and test files.
- babel-jest transforms modules to CommonJS during tests only.
- No --experimental-vm-modules flag.
- Scripts execute as native ESM in Node.js without a build step.
- Tests live in scripts/__tests__/.
- Test data and mocks live inside the relevant test files; no fixtures directory.
- English test descriptions and UTF-8 files.

This document defines testing policy, not installed configuration. No packages, commands, or test executions are created by accepting it.

## Unit Tests and Live Probes

| Operation | Purpose | External network |
| --- | --- | --- |
| Jest unit test | Verify behavior using controlled inputs | Never |
| Explicit source probe | Investigate actual service behavior and preserve evidence | Yes, within task scope |
| Native script verification | Verify direct execution and entry-point behavior | Only if explicitly a live probe |

Passing unit tests does not prove source availability, coverage, precision, or suitability for assessment.
Live probes are not part of npm.cmd test and must not run automatically when modules are imported.

## Organization

Create behavior-focused .test.js files as needed under scripts/__tests__/.
Examples, not files that already exist:

- source-request.test.js: request construction and validation.
- source-response.test.js: response interpretation and errors.
- evidence-output.test.js: evidence structure and persistence behavior.

Names should describe the script or behavior tested. Do not split every assertion into a separate file.
Define small synthetic response objects inside the tests. Use local builders within a test file when they reduce duplication.
Do not introduce shared test helpers unless actual reuse justifies them in the assigned task.

## Jest and Babel Setup Requirements

At setup, select the latest stable Jest and npm versions compatible with Node.js 24.21.0. Record actual versions. Select compatible Babel dependencies and preserve the dependency lockfile.

The setup must:

1. Configure the Node test environment.
2. Discover .test.js files under scripts/__tests__/.
3. Transform JavaScript modules through babel-jest into CommonJS for tests.
4. Target the agreed Node.js runtime.
5. Keep Babel out of direct script execution.
6. Avoid experimental VM flags.
7. Define npm.cmd test to run Jest.
8. Verify an import/export example and a controlled asynchronous dependency.

Use configuration formats compatible with the ESM package, such as .cjs where appropriate. Do not assume configuration files already exist.
Do not configure passWithNoTests to mask missing tests for implementation tasks that require them.

## Test Design

- Arrange controlled inputs, execute behavior, and assert externally meaningful outcomes.
- Trace meaningful scenarios to task acceptance criteria when useful.
- Prefer explicit assertions over broad snapshots of source responses.
- Test observable behavior rather than private function structure.
- Use test.each for concise variations when it improves clarity.
- Avoid arbitrary sleeps, dependence on execution order, or unrelated environment state.
- Await asynchronous work; verify promise rejections explicitly.

Not every function needs its own test. Tests should cover decisions, transformations, and failure handling with material consequences.
Documentation-only tasks do not need artificial unit tests.

## Mocking External Dependencies

Prefer passing external functions, such as fetch or an evidence writer, to testable code when appropriate. Use jest.fn() with controlled resolved or rejected values.

Mock the dependency boundary; preserve the real interpretation logic under test.
If code depends on native Response behavior, use a representative response or an equivalent contract-aware mock. A mock must not omit behavior needed by the implementation merely to make the test pass.

If replacing a global or using a spy:

- Restore the original after the test.
- Do not leak mocks into other tests.
- Distinguish clearing call history from resetting implementations and restoring spies.

Use module mocking only when justified by the implementation. Do not add a dependency-injection framework for a small probe.

## Required Scenarios When Applicable

| Behavior | Scenarios |
| --- | --- |
| Input validation | Invalid coordinates, non-finite numbers, missing required parameters |
| Request construction | Approved URL, encoded parameters, coordinate order and reference system |
| Response handling | Expected success, valid empty result, HTTP failure, application-level error |
| Parsing | Malformed JSON, unexpected HTML, missing or incompatible fields |
| Completeness | Pagination/truncation indicators and incomplete responses |
| Evidence | Source IDs, parameters, consultation date, unknown data date, preserved raw information |
| Persistence | Successful write, write failure, preservation of earlier runs |
| Isolation | No live requests, no side effects merely from importing a module |

A valid empty query is not itself an execution error. It also does not establish absence of risk.
Probe tests must not fabricate assessment severity or convert findings into a risk indicator unless that implementation is explicitly in scope.
No automatic retries are planned. Do not write tests for a retry mechanism that has not been approved.
Timeout-specific behavior is tested only after a timeout policy is defined for the task.

## Filesystem, Clock, and Logging

Use a mocked writer for unit tests where adequate. If exercising actual filesystem behavior is necessary, use an isolated temporary directory and clean up only resources created by the test.
Never write test outputs into reviewed evidence or overwrite real probe runs.

Use a controlled clock only when timestamp behavior matters. Restore fake timers after use and avoid real waiting.
Assert exact timestamps only when controlled.

Logs are not proof of success by themselves. Assert execution outcomes and evidence behavior. Do not include credentials or unnecessary personal data in test data.

## ESM Verification Limitation

Jest executes transformed modules. Unit test success does not prove that native ESM imports, CLI entry points, or runtime-only features work identically.

The setup task must separately verify native import/export execution with Node.js 24.21.0.
For each executable probe, verify direct invocation and expected exit behavior as required by its task. This can use an approved controlled setup; external network access must remain explicit.
Do not execute all probes merely to confirm unit tests.

## Live Source Evidence

Live runs use evidence/local/ and remain ignored by Git.
Only explicitly reviewed samples and summaries are selected into evidence/reviewed/.

Record:

- Source/layer, request and operation.
- Consultation time and actual runtime.
- Response or failure.
- Truncation, unknown coverage, and other limitations.
- Code revision when known.

Real evidence is not a test fixture by default. Synthetic data must be labeled and must not be presented as actual source results.

## Commands and Verification

Intended commands after setup:

```powershell
npm.cmd test
npm.cmd test -- --runTestsByPath scripts/__tests__/source-response.test.js
npm.cmd test -- --coverage
```

These examples require an implemented npm.cmd test script and verified configuration. Do not claim they currently run.
Coverage collection is optional unless required by a task. No arbitrary percentage target is imposed.
Inspect relevant missing branches instead of writing trivial tests to inflate metrics.

After implementing a task:

1. Run relevant unit tests.
2. Run the full small unit suite when shared behavior or configuration changed.
3. Verify native execution when the task affects executable probes or ESM behavior.
4. Run configured lint/format checks appropriate to the change.
5. Review the diff for unintended edits.

Do not keep repeating checks after they pass unless subsequent changes or unresolved failures justify it.

## Completion Report

Report the task ID, changed files, actual versions, commands executed, outcomes, and remaining limitations.

- "Tests passed" requires execution evidence.
- A skipped, missing, or unexecuted check must be disclosed.
- A source failure during a probe is a recorded research result, not proof that unit tests failed.
- Generated code or accepted specifications do not imply completed implementation.

## Adoption

Richard has accepted this policy; setup remains pending. The setup task will supply exact versions and configuration.
Reconcile older instructions that still treat Jest or its Babel configuration as undecided.
This guide does not change the accepted assessment rules or authorize production implementation.
## Windows and PowerShell

Use npm.cmd in terminal examples. Package scripts must not require Bash or Unix-only executables. Record the actual operating system used; verification elsewhere does not establish Windows compatibility.
