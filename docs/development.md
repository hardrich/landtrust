# Development Guide

**Scope:** E0 research scripts
**Status:** Ratified
**Last updated:** 2026-10-15

This guide records the accepted E0 development baseline. Unresolved choices are listed explicitly. It does not finalize the application stack or claim that configuration already exists.

## Accepted Decisions

- JavaScript for E0 research scripts; no TypeScript. Scripts run directly in Node.js without a build step.
- Native ESM for scripts using import/export and package.json type set to module.
- babel-jest transforms modules to CommonJS only during Jest tests; no --experimental-vm-modules flag.
- npm as package manager.
- Prettier for formatting and ESLint for code-quality checks.
- Local evidence with explicitly selected, reviewed samples committed to Git.
- Node.js 24.21.0.
- Jest for unit tests.
- English for maintained documentation, identifiers, comments, test descriptions, and commit messages.
- UTF-8 for text files.
- JSON for structured evidence and Markdown for conclusions.
- Spec Kit for bounded implementation features after initialization.

## Accepted Configuration Conventions

These conventions are accepted; actual configuration still requires implementation:

- npm as the package manager; commit package-lock.json after dependencies are added.
- .js source and .test.js test files.
- One private root package for research; no workspace or production monorepo packages yet.
- A .nvmrc containing 24.21.0, plus package.json engines identifying that exact baseline.
- Explicit runtime verification before probes. engines and .nvmrc do not enforce version selection by themselves.
- Two-space indentation, semicolons, single-quoted JavaScript strings, and trailing commas in multiline JavaScript structures.
- LF line endings, a final newline, and no trailing whitespace.

At implementation setup, select the latest stable npm and Jest versions compatible with Node.js 24.21.0. Record exact installed versions and commit the dependency lockfile. Do not automatically upgrade on subsequent installations.

Use babel-jest with @babel/core and @babel/preset-env, configured to target the agreed Node runtime and transform modules to CommonJS for Jest only. Verify compatible package versions during setup. Use a .cjs Babel configuration where needed by the ESM package. Test source files retain import/export; npm.cmd test runs Jest without experimental VM flags.

Tests execute transformed modules. Real script probes must separately verify native Node.js execution. Pass external functions such as fetch into testable functions where appropriate; do not introduce unnecessary module mocking.

Prettier owns formatting; ESLint owns code-quality rules. Avoid duplicated formatting rules in ESLint. Their exact versions, configuration, and commands must be established and verified during setup; do not claim those commands already exist.

## Baseline Environment

The following tool versions were recorded during setup:

- Node.js 24.21.0
- npm 11.19.0
- jest 30.5.2
- babel-jest 30.5.2
- @babel/core 8.0.7
- @babel/preset-env 8.0.7
- eslint 10.13.0
- prettier 3.9.10

## Implementation Status

### Configuration Files Created

The following configuration files were implemented and verified:

- `package.json` - private ESM package with exact dependency versions
- `.nvmrc` - Node.js version specification (24.21.0)
- `jest.config.cjs` - Jest configuration for Node test environment and babel-jest transformation
- `babel.config.cjs` - Babel preset-env configuration targeting Node 24.21.0
- `eslint.config.mjs` - ESLint flat configuration with code-quality rules
- `.prettierrc.json` - Prettier configuration (two-space indent, semicolons, single quotes)
- `.prettierignore` - Bounded ignore patterns
- `.gitignore` - Git ignore rules for node_modules and evidence/local/

### npm Scripts Implemented

The following npm scripts were added to `package.json`:

- `test` - Deterministic Jest unit tests (`npm.cmd test`)
- `lint` - ESLint code-quality check (`npm.cmd run lint`)
- `format:check` - Prettier format verification (`npm.cmd run format:check`)
- `format` - Alias for format:check (non-mutating, do not use --write)
- `verify-offline` - Native ESM synthetic verification (`npm.cmd run verify-offline`)

These commands are Windows-compatible and use npm.cmd in terminal examples.
The `format` alias is a non-mutating check; it does not write changes to files.

### Synthetic Probe Scripts Implemented

The following scripts were created for offline validation:

- `scripts/offline-check.js` - Async verification module (Jest-transformed)
- `scripts/sample-probe.js` - Native ESM example importing offline-check
- `scripts/__tests__/offline-check.test.js` - Jest unit tests (12 test cases)

These are synthetic examples, not live territorial probes. They validate the setup but do not query external services.
Actual source probes will use scripts/probes/ and scripts/lib/, which remain future paths.

## Target Repository Layout

| Path | Purpose |
| --- | --- |
| README.md | Entry point and current project status |
| AGENTS.md | Agent operating instructions |
| .specify/ | Spec Kit principles and generated process assets |
| specs/ | Feature artifacts if the selected Spec Kit setup uses this layout |
| docs/ | Context, decisions, research specifications, and conclusions |
| scripts/probes/ | Executable source research entry points |
| scripts/lib/ | Small reusable research helpers when justified |
| scripts/__tests__/ | Deterministic Jest tests for research scripts |
| evidence/ | Local probe outputs, with selected reviewed evidence versioned explicitly |

This is a target code layout, not a claim that script directories exist. E0 documents are grouped by feature under f01-assessment-outcome-contract, f02-territorial-check-catalog, and f03-data-source-feasibility.
Use paths generated by the installed Spec Kit version rather than inventing its internal structure.

## Naming

- Variables and functions: camelCase.
- Constants representing fixed configuration: UPPER_SNAKE_CASE.
- New files and directories: kebab-case, without spaces.
- Tests: behavior-oriented English descriptions.
- Existing assessment values and task IDs: preserve accepted spellings.
- Official names and external field names: preserve original values; map explicitly to internal names when necessary.

Do not rename existing documents or contracts as a side effect of an unrelated task.

## Code Structure

Separate:

1. Building and validating the request.
2. Executing HTTP access.
3. Parsing and inspecting the response.
4. Writing evidence.
5. Producing a human-readable research summary.

Keep helpers small. Avoid generic connector frameworks, orchestration services, databases, and production assessment engines in probe tasks.
Prefer pure interpretation functions. Inject external access or filesystem behavior where it makes meaningful unit testing possible.
Do not create layers solely to mirror this list.

Use async/await for asynchronous operations. Await all work required before process completion. Do not suppress errors or leave background requests untracked.
Use explicit units in parameters, such as distanceMeters, when distance behavior is approved.

## Inputs and Configuration

Validate coordinates as finite numbers in the expected order and reference system. Preserve the source coordinate system and transformation provenance where relevant.
Separate lotAreaM2 from projectAreaM2. Neither creates a project boundary.
Use task-approved endpoints and parameters. External URLs supplied dynamically must be validated against the task's approved source scope.

The probe specification must define:

- Source and layer identifiers.
- Request operation and parameters.
- Timeout only if approved; its adoption and value remain pending.
- No automatic retries: record failures and rerun explicitly when requested.
- Pagination and response-size handling.
- Evidence destination and exit behavior.

These values are not universal defaults. If missing, resolve them in the plan before implementing network behavior.

## HTTP and Response Handling

Prefer native fetch and URL/URLSearchParams where adequate.

- Check HTTP status and expected response structure.
- Handle ArcGIS or other application-level error objects even with HTTP 200.
- Distinguish malformed JSON, unexpected HTML, timeout, access denial, and service errors.
- Do not disable TLS verification to make a source query succeed.
- Do not infer coverage from an empty response.
- Inspect truncation/pagination indicators rather than assuming the response is exhaustive.
- Treat raster sampling and vector querying as different operations.
- Do not use a map image as proof of vector intersection.

Read-only, bounded requests are the default research behavior. Bulk extraction, authentication changes, and expanded source access require explicit scope.

## Evidence Persistence

Use a unique run identifier and preserve earlier runs rather than silently overwriting them. Store timestamps in UTC ISO 8601 and record the actual runtime.

A run should preserve:

- Task/probe identifier and source/layer.
- Request parameters with secrets removed.
- Consultation timestamps and execution outcome.
- Original response or raw text where useful for diagnosis.
- Inspection summary, limitations, and unresolved questions.
- Reference to code revision when available; otherwise record it as unknown.

Do not assume invalid responses are JSON. Preserve raw content separately when necessary, with bounded size.
Use UTF-8 and readable JSON indentation. Real responses must remain distinct from synthetic fixtures.
Prevent output paths from escaping the intended evidence directory.

Store generated runs under evidence/local/ and ignore that directory in Git. Store deliberately selected, reviewed samples and summaries under evidence/reviewed/ for version control. No automatic deletion policy is required for E0. Do not commit credentials, personal data, oversized dumps, or every repeated run. Define retention and ignore rules in the setup task.

## Error and Exit Behavior

Each probe must define its acceptance condition. A failed request cannot be reported as an empty successful query.
Return a nonzero exit code when required operations or evidence persistence fail; a valid empty response is not itself an execution failure.
Keep research execution outcomes separate from assessment conclusions and severity.
If evidence writing fails, report the failure; do not claim a complete recorded run.

## npm Commands

The following npm commands are used for verification:

- `npm.cmd ci` - Reproducible dependency installation requiring package-lock.json or npm-shrinkwrap.json
- `npm.cmd test` - Deterministic Jest unit tests (`node_modules/.bin/jest`)
- `npm.cmd run lint` - ESLint code-quality check (--fix disabled)
- `npm.cmd run format:check` - Prettier format verification
- `npm.cmd run format` - Alias for format:check (non-mutating check)
- `npm.cmd run verify-offline` - Native ESM synthetic verification

Note: npm ci exits nonzero when no package-lock.json or npm-shrinkwrap.json exists. Passing tests does not guarantee full dependency compatibility.

## Task Workflow

1. Read AGENTS.md, the constitution, relevant specification, and approved decisions.
2. Confirm runtime, dependencies, scope, and acceptance criteria.
3. Propose a bounded plan identifying files and material decisions.
4. Implement the assigned task after the agreed review.
5. Execute appropriate verification and inspect the diff.
6. Report outcomes, limitations, and next steps.

Do not mark a task complete based solely on generated code. Do not commit, push, merge, rewrite history, or advance to another task without the corresponding user instruction.

## Testing

Jest is selected. Unit tests are deterministic and independent of live sources.
Script unit tests live in `scripts/__tests__/`.
Split tests into behavior-focused `.test.js` files as needed.
Define test data and mocks within the relevant test file; do not create a fixtures directory.
Extract shared test helpers only when actual reuse justifies them.
Jest discovery targets `.test.js` files.

### Verification Performed by Richard on Windows

- **12 Jest tests passed** (`npm.cmd test` exit code 0).
- Native ESM example passed (`node scripts/sample-probe.js` exit code 0).
- ESLint lint check passed (`npm.cmd run lint` exit code 0).
- Prettier format check passed (`npm.cmd run format:check` exit code 0).
- Missing and inconsistent lockfiles were rejected by npm ci.
- Intentional lint violations (unknown identifier) were detected.
- Intentional formatting errors (missing semicolon) were detected.

### Documented Script Paths

The following scripts are implemented:

- `scripts/offline-check.js` - Async verification module (Jest-transformed)
- `scripts/sample-probe.js` - Native ESM example
- `scripts/__tests__/offline-check.test.js` - Jest unit tests (12 test cases)

Future implementation paths include `scripts/probes/` for live source queries and `scripts/lib/` for reusable helpers.

## Known Limitations

- **Babel 8 peer-dependency warnings**: Transitive Babel 7 plugins from certain packages generate peer-dependency warnings that remain unresolved.
- **Passing tests ≠ full compatibility**: Test success does not guarantee complete dependency compatibility across all toolchains.
- **T017 final acceptance pending**: Environment verification task has not yet been executed.
- **EPERM on watcher.node**: An access-denied error occurred during reinstallation; the exact cause has not been established.

## Decisions Still Pending

- Exact compatible npm, Jest, Babel, Prettier, and ESLint versions, resolved at setup.
- Verified configuration files and commands for the accepted tools.
- Whether to adopt a configurable timeout and its per-probe values; no complex rate-limit or retry mechanism is planned.
- Implementation of the accepted testing policy in docs/testing.md.

Application stack, persistence, and hosting are deferred to later implementation features and do not block E0.
The configurable timeout remains a proposal pending explicit acceptance; no timeout value is fixed here.

## Adoption

Richard has accepted these conventions. Acceptance does not install tools or create configuration.

Keep README.md and AGENTS.md aligned with these accepted decisions. Use a dedicated setup task to create and verify configuration before E0-T07 execution.

## PowerShell Compatibility

Windows with PowerShell is the reference environment. Use npm.cmd in terminal examples; do not change execution policy as a setup prerequisite. npm package scripts must also be Windows-compatible and must not assume PowerShell is npm's script shell. Avoid Bash-only variable assignments, Unix-only file commands, and shell-specific chaining. Prefer Node.js scripts for filesystem operations. Record the actual platform used for verification; non-Windows checks do not prove Windows compatibility.
