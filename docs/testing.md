# Testing Guide

**Scope:** E0 research scripts
**Status:** Ratified
**Last updated:** 2026-10-22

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

This guide records accepted testing policy and the implemented synthetic setup. Recorded checks passed on Windows. T016 documentation and T017 final acceptance remain pending.

## Installed Configuration

| Item | Recorded configuration |
| --- | --- |
| Runtime | Node.js 24.21.0; npm 11.19.0 |
| Runner and transform | Jest 30.5.2; babel-jest 30.5.2 |
| Babel | @babel/core 7.29.7; @babel/preset-env 7.29.7 |
| Jest file | Root jest.config.cjs; testEnvironment: node |
| Discovery | scripts/__tests__/**/*.test.js |
| Babel file | Root babel.config.cjs; Node 24.21.0 target; modules: commonjs |
| Native execution | package.json type: module; direct Node execution without Babel |

Source and test modules are transformed only when loaded by Jest. passWithNoTests is not enabled. ESLint permits Jest globals only under the test-file pattern; lint declarations do not supply runtime mocks.

## Implemented Synthetic Suite

scripts/__tests__/offline-check.test.js tests runOfflineCheck from scripts/offline-check.js. scripts/sample-probe.js is the separate native executable. None queries territorial sources.

| Behavior | Cases | Assertions |
| --- | --- | --- |
| Async success | 1 | Trimmed input, one dependency call, returned object identity |
| Invalid input | 5 | undefined, null, number, empty string, whitespace; TypeError and exact message; dependency not called |
| Invalid dependency | 4 | undefined, null, number, object; TypeError and exact message |
| Validation order | 1 | Both arguments invalid; input error takes precedence |
| Dependency rejection | 1 | Original error identity and one call with trimmed input |

Richard recorded 1 passing suite and 12 passing tests, exit 0. Rejection assertions are awaited, with one promise per case for type/message checks. Only the dependency boundary is mocked; the function under test remains real.

Both direct Node invocation and npm.cmd run verify-offline exited 0 and printed Synthetic offline verification passed. The sample checks the returned object before announcing success. These are recorded results, not executions performed by editing this guide.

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
Examples for future probe tasks, not implemented files:

- source-request.test.js: request construction and validation.
- source-response.test.js: response interpretation and errors.
- evidence-output.test.js: evidence structure and persistence behavior.

Names should describe the script or behavior tested. Do not split every assertion into a separate file.
Define small synthetic response objects inside the tests. Use local builders within a test file when they reduce duplication.
Do not introduce shared test helpers unless actual reuse justifies them in the assigned task.

## Maintaining Jest and Babel

Keep the installed Node environment, .test.js discovery, and explicit babel-jest transform. babel.config.cjs configures @babel/preset-env with the agreed Node target and modules: commonjs. Native scripts do not invoke Babel. Configuration uses .cjs files within the ESM package.

Do not add duplicate presets, place modules outside the preset options, enable experimental VM flags, or mask missing required tests with passWithNoTests. Dependency changes require explicit scope, exact version recording, lockfile updates, and relevant verification.

## Dependency Compatibility Record

The earlier Babel 8.0.7 installation emitted ERESOLVE override warnings
because transitive syntax plugins declared Babel 7 peer requirements.
Both direct Babel packages were changed to 7.29.7.

The recorded reinstall completed with exit code 0 and no reported Babel
peer override warnings. Full SHA-256 comparisons confirmed unchanged
manifests, npm ls --all exited 0, and all 12 Jest tests passed. Native ESM,
lint, and formatting checks also exited 0.

These results establish the recorded installed-tree and execution checks,
not compatibility with every possible use case. T017 acceptance remains
pending. See [development.md](./development.md) for separate deprecation
and unconfirmed audit notices.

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

Native import/export execution with Node.js 24.21.0 was verified for the synthetic sample. Preserve a separate native check for future executable changes.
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

Run from the repository root in Windows PowerShell after successful dependency installation:

```powershell
npm.cmd test
$LASTEXITCODE

npm.cmd test -- --runTestsByPath scripts/__tests__/offline-check.test.js
$LASTEXITCODE

node scripts/sample-probe.js
$LASTEXITCODE

npm.cmd run verify-offline
$LASTEXITCODE

npm.cmd run lint
$LASTEXITCODE

npm.cmd run format:check
$LASTEXITCODE
```

Expect exit 0 for compliant setup code, all 12 current tests passing, and the synthetic success message from native execution. Capture numeric exit codes immediately. npm.cmd run format is a non-mutating alias for format:check, not a command that rewrites files.

These npm scripts exist. Future example test paths are not runnable until implemented. Optional coverage can be requested with npm.cmd test -- --coverage; this document does not claim that coverage ran.

### Other Recorded Setup Checks

| Check | Recorded result |
| --- | --- |
| Jest/Babel configuration | Configuration loaded; Babel API produced CommonJS output; exit 0 |
| ESLint scope checks | Valid ESM passed; undefined identifiers, Jest globals outside tests, and require in ESM produced expected no-undef errors |
| Prettier API checks | Expected configuration, compliant input, ignore patterns, and LF/no-BOM/final-newline checks passed |
| Matching lockfile | npm ci exited 0; full SHA-256 comparisons confirmed unchanged manifests |
| Missing lockfile in disposable copy | npm ci exited 1 with EUSAGE requiring an existing lockfile |
| Inconsistent lockfile in disposable copy | npm ci exited 1 with EUSAGE identifying locked Jest 30.5.2 versus declared 30.0.0 |
| Intentional lint failure in disposable copy | lint exited 1 for unknownIdentifier under no-undef |
| Intentional formatting failure in disposable copy | format:check exited 1 and preserved the malformed file |

Negative installation checks used --ignore-scripts --no-audit --no-fund. They were not Jest tests. The temporary dependency mismatch did not change selected project versions.

An expected negative check requires the intended diagnostic. Missing executables, malformed verification commands, permissions failures, and nonexistent package versions do not prove the requested behavior.

Temporary resources remain outside the repository. If a disposable copy uses a Windows junction to the project's node_modules, limit it to read-only tool execution: do not install dependencies or recursively clean linked dependency trees. Clean up only resources created for the check.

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

Richard has accepted this policy. Configuration and the synthetic suite are implemented; recorded checks passed. T016 documentation and T017 final acceptance remain pending.
Reconcile stale instructions without treating successful tests as evidence of checks that have not run.
This guide does not change the accepted assessment rules or authorize production implementation.

## Windows and PowerShell

Use npm.cmd in terminal examples. Package scripts must not require Bash or Unix-only executables. Record the actual operating system used; verification elsewhere does not establish Windows compatibility.
