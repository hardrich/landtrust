# Decision Log

**Status:** Ratified
**Last updated:** 2026-10-15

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
Detailed setup and the selected Spec Kit version must be recorded during initialization.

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
Installation on Richard's machine must be verified rather than assumed.

### DEC-011 - npm and Version Selection

**Status:** Accepted

Use npm. At setup, choose the latest stable npm and Jest releases compatible with Node.js 24.21.0.
Record exact installed versions and preserve package-lock.json. Subsequent dependency installation must not silently select newer versions.
Other tool versions must be compatible and recorded during setup; no exact versions have been selected here.

### DEC-012 - ESM Scripts and Jest With Babel

**Status:** Accepted

Use import/export and an ESM package for scripts.
Use Jest with babel-jest to transform modules to CommonJS during tests only. Babel dependencies/configuration must support the selected Jest version.
Do not use --experimental-vm-modules.
The earlier no-transformation test proposal is superseded.
Verify native script execution separately because Jest runs transformed modules.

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
Exact versions and verified configurations remain setup work.

### DEC-015 - Evidence Storage and Git Selection

**Status:** Accepted

Preserve real probe runs locally under evidence/local/ and ignore that directory in Git.
Version only explicitly selected, reviewed samples and summaries under evidence/reviewed/.
Do not commit every run or automatically delete evidence. Keep synthetic test data separate from real results.
Evidence includes source, query, consultation date, execution outcome, and limitations; unknown data dates remain unknown.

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
The target directories and commands in development.md require actual setup; their documentation does not create them.

### DEC-018 - Windows and PowerShell

**Status:** Accepted

Windows with PowerShell is the reference environment. Use npm.cmd for terminal invocations. npm package scripts must also avoid Bash-only syntax and Unix-only commands. Do not require changing execution policy. Record the actual verification platform; checks on other systems do not prove Windows compatibility.

## Accepted Documentation

| Document or task | Acceptance state |
| --- | --- |
| E0-T01 through E0-T06 | Accepted |
| README.md | Accepted after English revision |
| AGENTS.md | Prepared; no separate explicit acceptance recorded |
| .specify/memory/constitution.md | Accepted; ratification date 2026-10-12 |
| docs/project-context.md | Accepted |
| docs/development.md | Accepted with subsequent revisions through Babel configuration |
| docs/testing.md | Accepted |
| docs/decisions.md | Ratified in the published repository |

This table records conversation acceptance, not confirmation of current GitHub contents. Historical headers and instructions may still need reconciliation.

## Open Decisions

| ID | Decision | State | Resolve when |
| --- | --- | --- | --- |
| OPEN-001 | Exact compatible npm, Jest, Babel, Prettier, and ESLint versions | Pending setup | Preparing development configuration |
| OPEN-002 | Verified configuration files and executable commands | Pending setup | Before E0-T07 execution |
| OPEN-003 | Configurable request timeout and its value | Proposed | Before probes needing bounded wait behavior |
| OPEN-004 | Specific source access, coverage, precision, currency, and use conditions | Research pending | E0-T07/T08 and source-specific investigation |
| OPEN-005 | Source-specific proximity and warning/critical rules | Pending evidence | Before enabling each control |
| OPEN-006 | Minimum coverage policy and green activation | Deferred pending validation | After sufficient source and control evidence |
| OPEN-007 | First product control | Research pending | E0-T09 |
| OPEN-008 | Exact Google Maps resolution and UI behavior | Deferred | Relevant intake feature |
| OPEN-009 | Product user-facing language | Deferred | User interface specification |
| OPEN-010 | Application stack, persistence, and hosting | Deferred; not an E0 blocker | Relevant application feature |
| OPEN-011 | Spec Kit version and initialization details | Pending setup | Before using its implementation workflow |

An agent must not silently resolve an open decision that changes behavior or tooling.

## Reconciliation Record

2026-10-15: reconcile accepted statuses, English E0 documents, feature paths, Jest/Babel/tooling decisions, and Windows/PowerShell commands. Configuration and source feasibility remain pending. Maintain alignment in subsequent edits.

## Change Process

For a new decision, record its ID, status, scope, rationale, consequences, and remaining verification.
For a replacement, mark the previous choice superseded and link its replacement.
Do not treat a proposal, a generated configuration, or a successful unit test as user acceptance.
Changes to constitutional principles require the constitution's amendment process.

Ratification of this log confirms its record; it does not install dependencies, enable green, validate sources, or initialize Spec Kit.