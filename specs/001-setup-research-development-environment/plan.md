# Implementation Plan: E0 Research Development Environment

**Status:** Proposed; implementation and runtime verification pending
**Feature:** [spec.md](./spec.md)
**Source branch:** `chore/initialize-spec-kit`
**Planning correction branch:** `docs/fix-research-environment-plan`
**Updated:** 2026-10-20

## Goal and Scope

Implement a small private root package for JavaScript research on Node.js 24.21.0. Deliver development configuration, an offline executable example, meaningful Jest tests, and Windows/PowerShell instructions. This feature includes code and configuration; only this planning change is documentation-only.

No live probes, assessment rules, application framework, database, hosting, or production services are included. Existing E0 IDs and accepted requirements remain unchanged.

## Decisions

| Concern | Planned implementation |
| --- | --- |
| Runtime | Declare 24.21.0 in .nvmrc and package.json engines.node; check the actual runtime before verification. Declarations alone do not enforce selection. |
| Package | Private root package with type set to module; source and tests use import/export. |
| Dependencies | At implementation, select latest stable compatible npm/Jest and compatible Babel/ESLint/Prettier dependencies. Inspect engines and peer dependencies; pin direct devDependencies without ranges and preserve package-lock.json. |
| npm version | Record actual selected npm separately, such as packageManager metadata and development instructions; do not add npm as a project dependency. Metadata does not install or enforce npm. |
| Initial installation | npm install creates the initial lockfile after exact dependencies are chosen. |
| Reinstallation | npm ci requires a matching committed lockfile and does not modify package.json or the lockfile. |
| Jest | Root jest.config.cjs; Node environment; discover scripts/__tests__/*.test.js; explicitly transform JavaScript source and tests through babel-jest. Do not mask missing tests. |
| Babel | Root babel.config.cjs; @babel/preset-env targeting Node 24.21.0 with modules set to commonjs for tests. No Babel execution in native scripts. |
| ESLint | Root eslint.config.mjs using flat configuration and code-quality rules, with Node globals and test globals scoped appropriately. No formatting rules duplicated from Prettier. |
| Prettier | Root .prettierrc.json using accepted formatting conventions; --check for verification. |
| Evidence | Ignore evidence/local/; allow explicitly reviewed evidence/reviewed/ files. Do not create real evidence or automatically delete it. |

Implementation must check compatibility rather than infer it from documentation. Exact versions remain unresolved until setup, as required by [decisions.md](../../docs/decisions.md).

## Planned Files

| Path | Responsibility |
| --- | --- |
| package.json, package-lock.json, .nvmrc | Runtime declaration, scripts, exact dependencies, locked installation |
| jest.config.cjs, babel.config.cjs | Test-only CommonJS transformation |
| eslint.config.mjs, .prettierrc.json, .prettierignore | Separate quality and formatting configuration |
| .gitignore | Ignore node_modules, generated coverage, and evidence/local/ without hiding reviewed evidence |
| scripts/offline-check.js | Small pure asynchronous validation function using controlled input and an injected async dependency |
| scripts/sample-probe.js | Native ESM executable importing the function and supplying synthetic local input; no live probe |
| scripts/__tests__/offline-check.test.js | Success, invalid-input, and rejected-dependency behavior using inline data/mocks |
| docs/development.md, docs/testing.md, docs/decisions.md | Actual selected versions, commands, configuration, and verification limitations |

Names above are planned files, not a claim that they exist. Keep the example minimal: no geospatial/risk interpretation, reusable connector framework, shared fixture directory, or artificial domain model.

## Command Contract

All terminal examples use npm.cmd. npm package scripts invoke local tools directly and avoid Bash-only syntax; PowerShell is the interactive terminal, while npm normally uses cmd.exe for scripts on Windows.

| Terminal command | Planned responsibility |
| --- | --- |
| npm.cmd test | Jest suite, without experimental VM flags |
| npm.cmd run lint | ESLint check over owned research scripts and root JavaScript configuration; no --fix |
| npm.cmd run format:check | Prettier --check over owned setup files and scripts |
| npm.cmd run format | Non-mutating alias for format:check, preserving the specification's command name |
| npm.cmd run verify-offline | node scripts/sample-probe.js; native ESM behavior with synthetic inputs |

Run all checks separately; verify-offline is the native example, not another test runner or a recursive orchestrator. Each executable returns zero on success and nonzero on failure. The example reports synthetic verification only.

Limit initial formatting/lint scope to files owned by this feature. Exclude generated evidence, dependency trees, and vendored Spec Kit assets; do not reformat unrelated accepted documents.

## Verification Design

1. Check actual Node/npm versions. A mismatch is reported, not counted as baseline verification.
2. Install selected exact dependencies and generate the lockfile. Reinstall with npm ci and confirm both manifests remain unchanged.
3. Run the native example directly with Node, then via verify-offline. This is distinct from transformed Jest execution.
4. Run Jest: assert actual asynchronous validation results, invalid-input handling, and dependency failures. No network, arbitrary waits, configuration-only tests, or artificial coverage target.
5. Run lint and format:check; confirm they do not edit files.
6. Check failure behavior using isolated disposable copies for missing/inconsistent lockfiles and deliberate lint/format violations. Preserve working manifests and remove only temporary files created for verification.
7. Verify ignore behavior with git check-ignore, then inspect the final diff and actual platform/results.

Dependency installation may need network access. After installation, native verification and tests require none. Windows verification is required; results on another OS cannot establish Windows compatibility.

## Constitution Review

Design review only, not executed verification:
- Principles I-III: no territorial findings or inferred risk; synthetic data stays explicit.
- Principle IV: scope remains the bounded research environment.
- Principle V: specification, plan, tasks, and implementation remain separate review steps.
- Principle VI: meaningful offline behavior tests plus separate native ESM verification follow [testing.md](../../docs/testing.md).
- Preserve the constitution and accepted decisions. No amendment is proposed.

## Artifacts and Next Step

[research.md](./research.md) records documentation support and pending compatibility checks. [quickstart.md](./quickstart.md) describes future validation. No application data model or external API contract is needed; the command contract above is sufficient.

After plan review, run /speckit-tasks to generate tasks.md. Implement only the task subsequently selected by Richard. No dependencies were installed and no runtime tests were run for this planning revision.
