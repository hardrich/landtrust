# Decision Log

**Status:** Ratified
**Last updated:** 2026-10-22

This log records decisions explicitly accepted during project planning. Acceptance is distinct from implementation, installation, source verification, and deployment.

## Status Definitions

- Accepted: approved by Richard; implementation may still be pending.
- Proposed: not yet approved; do not assume adoption.
- Deferred: intentionally postponed and not a blocker for E0.
- Superseded: replaced by a later decision.

The constitution governs shared principles. Accepted specifications define detailed behavior. This log records decisions and rationale, not a duplicate specification. Surface conflicts before affected implementation.

## Product Decisions

### DEC-001 - Initial Territorial Assessment

**Status:** Accepted

v0.1 helps inexperienced natural-person buyers assess the approximate location and surroundings of a land development project before deeper investigation. The reference intention is to build a home later.

It is experimental, noncommercial, and not a scam detector or complete purchase assessment. Do not infer ownership, definitive buildability, or purchase safety.

### DEC-002 - Province-Wide Intake

**Status:** Accepted

Admit locations across the 12 districts of Trujillo Province. Do not restrict the first release to Trujillo District.
Source coverage may vary by control and location; province-wide intake does not establish uniform evidence coverage.

### DEC-003 - Approximate Location Without a Required Polygon

**Status:** Accepted

The user may provide coordinates, a map pin, or a Google Maps link. Record whether it represents the project, entrance, sales office, or an unknown reference.
Lot and project areas are optional, separate, and declared. Do not infer boundaries from a pin and area.
Office findings are not project findings. Exact link-resolution behavior remains unspecified.

### DEC-004 - Evidence and Explainable Indicators

**Status:** Accepted

Separate query execution, coverage, findings, evidence sufficiency, alert severity, and assessment completeness.
Use deterministic, versioned rules, not runtime LLM judgment.
Preserve point-versus-nearby attribution and unknown values. Failed or insufficient queries do not become favorable results.
Green remains disabled until an explicit minimum evidence/coverage policy is validated and approved.
Detailed behavior: E0-T01 and E0-T02.

### DEC-005 - Candidate Controls Are Not Implemented Commitments

**Status:** Accepted

Investigate flood/debris flow, ground instability, archaeology, watercourses/riparian boundaries, protected coastal zones, environmental protection, and residential planning context.
Exact source feasibility, classification, and coverage remain unverified where recorded as pending.
Detailed profiles: E0-T04; evidence and wording: E0-T05.

## Team and Workflow Decisions

### DEC-006 - Developer-Controlled Implementation

**Status:** Accepted

Richard is the sole developer and project owner. A local LLM implements bounded tasks under his control.
AI assistance supports product, urban planning, and legal analysis; it is not independent professional validation.
Programming does not depend on first running a manual commercial pilot.

### DEC-007 - Spec Kit

**Status:** Accepted

Use GitHub Spec Kit for bounded implementation features. Review specifications, plans, tasks, implementation, and verification in separate stages.
Project context and the constitution may be prepared before installation.
Do not claim Spec Kit is installed or initialized without checking the repository/environment.
Initialization was confirmed with Specify CLI 1.2.2 and Python 3.12.15. The repository uses the Copilot integration, skills mode, sequential feature numbering, and PowerShell scripts. Copilot recognizes the generated /speckit-* commands. The existing constitution was preserved. This records initialization, not completion of feature 001.

### DEC-008 - Repository-Based Tracking

**Status:** Accepted

Track work in Markdown and Git. Jira integration and CSV import were discarded to avoid duplicate administration.
GitHub is the shared review reference. Only pushed changes are visible through that reference.
Generating a file for download does not modify GitHub.

### DEC-009 - English and UTF-8

**Status:** Accepted

Maintained Markdown, code identifiers, comments, tests, and commit messages are in English. Text files use UTF-8.
Preserve original external values and official source provenance when necessary.
Conversation language may remain Spanish; the product's user-facing language is a separate decision.
E0 documents are maintained in English with accepted requirements and IDs preserved.

## E0 Engineering Decisions

### DEC-010 - JavaScript and Node.js

**Status:** Accepted

E0 research scripts use JavaScript with Node.js 24.21.0. No TypeScript.
Scripts run directly in Node.js without a build step. This does not finalize the application stack.
Richard verified Node.js v24.21.0 on Windows. .nvmrc records 24.21.0 and package.json declares the engine. Native ESM execution of the synthetic example passed. These declarations do not automatically select or enforce the runtime.

### DEC-011 - npm and Version Selection

**Status:** Accepted

Use npm. At setup, choose the latest stable npm and Jest releases compatible with Node.js 24.21.0.
Record exact installed versions and preserve package-lock.json. Subsequent dependency installation must not silently select newer versions.
The installed versions are recorded below. Direct development dependencies use exact versions without ^ or ~. npm 11.19.0 is recorded in packageManager metadata, not installed as a project dependency. Metadata alone does not enforce the npm version.

Initial installation generated package-lock.json; subsequent npm ci requires matching manifests and does not update them. The recorded Babel 7.29.7 reinstall produced no Babel peer override warnings; npm ls --all and project verification checks exited 0.

### DEC-012 - ESM Scripts and Jest With Babel

**Status:** Accepted

Use import/export and an ESM package for scripts.
Use Jest with babel-jest to transform modules to CommonJS during tests only. Babel dependencies/configuration must support the selected Jest version.
Do not use --experimental-vm-modules.
The earlier no-transformation test proposal is superseded.
Verify native script execution separately because Jest runs transformed modules.

Implemented files are root jest.config.cjs and babel.config.cjs. Jest uses the Node environment and discovers scripts/__tests__/**/*.test.js. babel-jest transforms JavaScript source and tests; @babel/preset-env targets Node.js 24.21.0 with modules: commonjs. The current 12-test suite and separate native example passed. No experimental VM flags were used. Both direct Babel packages were changed to 7.29.7, followed by successful reinstall and verification.

### DEC-013 - Unit Test Organization

**Status:** Accepted

Tests live in scripts/__tests__/ and use behavior-focused .test.js files.
Keep test data and mocks in the relevant test files. Do not create a fixtures directory.
Extract shared helpers only when actual reuse justifies them within an explicitly scoped task.
Unit tests are deterministic and do not query live sources. Jest replaces the earlier node:test proposal.

### DEC-014 - Formatting and Linting

**Status:** Accepted

Use Prettier for formatting and ESLint for code-quality rules, without duplicated formatting rules.
E0 conventions: two-space indentation, semicolons, single-quoted JavaScript strings, trailing commas in multiline JavaScript structures, LF endings, final newline, and no trailing whitespace.
Use camelCase variables/functions, UPPER_SNAKE_CASE fixed configuration constants, and kebab-case new files/directories.
Do not rename existing files incidentally.
Implemented tools are ESLint 10.13.0 with root eslint.config.mjs flat configuration and Prettier 3.9.10 with .prettierrc.json/.prettierignore. Lint, format:check, and the format alias are non-mutating. Jest globals are scoped to test files and CommonJS globals are excluded from ESM script scope. Positive checks and intentional negative checks passed.

.gitattributes declares LF for JavaScript, JSON, .nvmrc, and .prettierignore. Format checks target owned setup files/scripts; they exclude generated evidence and vendored Spec Kit assets.

### DEC-015 - Evidence Storage and Git Selection

**Status:** Accepted

Preserve real probe runs locally under evidence/local/ and ignore that directory in Git.
Version only explicitly selected, reviewed samples and summaries under evidence/reviewed/.
Do not commit every run or automatically delete evidence. Keep synthetic test data separate from real results.
Evidence includes source, query, consultation date, execution outcome, and limitations; unknown data dates remain unknown.

Implemented Git checks confirmed evidence/local/ is ignored and evidence/reviewed/ is not ignored. Prettier excludes both from formatting to preserve evidence content; formatting exclusion does not prevent selected reviewed files from being versioned. No real source evidence was generated during synthetic setup verification.

### DEC-016 - Minimal Network Behavior

**Status:** Accepted

No automatic retries or complex rate-limiting infrastructure for E0. Record failures and rerun explicitly when requested.
Read-only probes remain bounded to approved operations; this is not permission for bulk extraction.
A configurable request timeout was proposed but has not been explicitly accepted. Its adoption/value remain pending.

### DEC-017 - Small Research Setup

**Status:** Accepted

Use one private root package for research. Do not build a production services monorepo during E0.
Separate request access, response interpretation, and evidence persistence where useful.
Use native capabilities when adequate and justify extra dependencies.
The root private ESM package, tool configuration, synthetic scripts, and tests now exist. scripts/probes/ and scripts/lib/ remain future paths when justified by a probe task. Existing setup examples do not implement source access or assessment rules. Final feature acceptance remains pending under T017.

### DEC-018 - Windows and PowerShell

**Status:** Accepted

Windows with PowerShell is the reference environment. Use npm.cmd for terminal invocations. npm package scripts must also avoid Bash-only syntax and Unix-only commands. Do not require changing execution policy. Record the actual verification platform; checks on other systems do not prove Windows compatibility.

## Recorded Setup Baseline

These are installed versions and observed setup facts, not a declaration of warning-free compatibility or final acceptance.

| Tool | Recorded version |
| --- | --- |
| Node.js | 24.21.0 |
| npm | 11.19.0 |
| Jest | 30.5.2 |
| babel-jest | 30.5.2 |
| @babel/core | 7.29.7 |
| @babel/preset-env | 7.29.7 |
| ESLint | 10.13.0 |
| Prettier | 3.9.10 |
| Specify CLI | 1.2.2 |

Version selection followed the accepted latest-stable-compatible policy and inspected direct engine/peer declarations. The initial direct-package assessment was insufficient to establish compatibility of the full dependency tree: npm later reported Babel 7 peer requirements in transitive syntax plugins while @babel/core 8.0.7 was selected.

**Compatibility resolution:** Babel 8.0.7 caused ERESOLVE override warnings from transitive plugins declaring Babel 7 peer requirements. Both direct Babel packages were changed to 7.29.7. The recorded npm ci and npm ls --all commands exited 0 without reported Babel peer override warnings. Manifests remained unchanged, and all 12 tests plus native ESM, lint, and formatting checks passed. These results apply to the recorded environment; T017 final acceptance remains pending.

Richard also encountered EPERM while replacing watcher.node during reinstall. The incident left local dependencies incomplete; its exact cause was not established. Do not interpret that permissions failure as a lockfile-validation result.

Recorded command responsibilities:
- npm.cmd ci: install from matching committed manifests.
- npm.cmd test: deterministic Jest unit suite.
- npm.cmd run lint: non-mutating ESLint check.
- npm.cmd run format:check and npm.cmd run format: non-mutating Prettier checks.
- npm.cmd run verify-offline: synthetic native ESM example.

Verification details and limitations are maintained in [development.md](./development.md), [testing.md](./testing.md), and feature 001 task evidence. No live probes, source coverage, green-indicator activation, or production deployment are established by setup checks.

## Accepted Documentation

| Document or task | Acceptance state |
| --- | --- |
| E0-T01 through E0-T06 | Accepted |
| README.md | Accepted after English revision |
| AGENTS.md | Prepared; no separate explicit acceptance recorded |
| .specify/memory/constitution.md | Accepted; ratification date 2026-10-12 |
| docs/project-context.md | Accepted |
| docs/development.md | Accepted baseline; implementation record updated during T016 |
| docs/testing.md | Accepted policy; configuration and executed-check record updated during T016 |
| docs/decisions.md | Ratified in the published repository |

This table records conversation acceptance, not confirmation of current GitHub contents. Historical headers and instructions may still need reconciliation.

## Open Decisions

| ID | Decision | State | Resolve when |
| --- | --- | --- | --- |
| OPEN-001 | Exact tool versions and compatibility | Versions recorded; Babel peer warning resolution verified for the installed tree | Final acceptance under T017; separate deprecation/audit review remains pending |
| OPEN-002 | Configuration and executable commands | Implemented; individual checks passed; documentation/final acceptance pending | Complete T016 and T017 before E0-T07 |
| OPEN-003 | Configurable request timeout and its value | Proposed | Before probes needing bounded wait behavior |
| OPEN-004 | Specific source access, coverage, precision, currency, and use conditions | Research pending | E0-T07/T08 and source-specific investigation |
| OPEN-005 | Source-specific proximity and warning/critical rules | Pending evidence | Before enabling each control |
| OPEN-006 | Minimum coverage policy and green activation | Deferred pending validation | After sufficient source and control evidence |
| OPEN-007 | First product control | Research pending | E0-T09 |
| OPEN-008 | Exact Google Maps resolution and UI behavior | Deferred | Relevant intake feature |
| OPEN-009 | Product user-facing language | Deferred | User interface specification |
| OPEN-010 | Application stack, persistence, and hosting | Deferred; not an E0 blocker | Relevant application feature |
| OPEN-011 | Spec Kit version and initialization details | Resolved: CLI 1.2.2, Copilot skills, PowerShell, sequential numbering | Initialization confirmed and versioned |

An agent must not silently resolve an open decision that changes behavior or tooling.

## Reconciliation Record

2026-10-15: reconciled accepted statuses, English E0 documents, feature paths, Jest/Babel/tooling decisions, and Windows/PowerShell commands. Configuration and source feasibility were pending at that point.

2026-10-22: recorded Spec Kit initialization, installed setup versions, implemented configuration, native ESM and 12-test verification, negative installation/quality checks, and evidence ignore behavior. Updated stale setup states without altering product decisions or existing IDs. Babel peer warnings were subsequently addressed with version 7.29.7 and the recorded checks passed. Completion of T016 documentation and T017 final acceptance remain pending; deprecation and audit notices require separate review. Source feasibility research remains pending.

## Change Process

For a new decision, record its ID, status, scope, rationale, consequences, and remaining verification.
For a replacement, mark the previous choice superseded and link its replacement.
Do not treat a proposal, a generated configuration, or a successful unit test as user acceptance.
Changes to constitutional principles require the constitution's amendment process.

Ratification of this log confirms its record; it does not install dependencies, enable green, validate sources, or initialize Spec Kit.

### Reconciliation Record

The Babel peer dependency conflict originally prevented npm ci from completing successfully. Version 7.29.7 was selected and reinstalled with `npm ci`. The reinstall produced no Babel peer warnings; both `npm ls --all` and project verification checks exited 0. This resolves OPEN-001 while keeping the pending acceptance under T017.
