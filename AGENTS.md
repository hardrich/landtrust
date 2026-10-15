# Agent Instructions

## Project

LandTrust is an experimental initial territorial assessment tool for inexperienced land buyers. v0.1 covers project locations and surrounding areas in the 12 districts of Trujillo Province, Peru.

The input is an approximate location, not a verified project or lot boundary. Users need understandable alerts, limitations, and questions to ask sellers.

Current work: E0 - Assessment Rules and Data Sources. E0-T01 through E0-T06 are accepted documentation tasks. Source probes, coverage verification, and implementation remain pending.

## Language and encoding

- Write maintained Markdown, code identifiers, comments, test descriptions, and commit messages in English.
- Save text files as UTF-8.
- Preserve original external data, official names, source URLs, and quotations when required for traceability. Do not silently translate evidence.
- Repository language does not determine user-facing interface language.
- Preserve accepted requirements and IDs when translating external material or updating documents.

## Read before working

1. Read this file and README.md.
2. Read .specify/memory/constitution.md if present.
3. Read the active feature's spec.md, plan.md, and tasks.md if present.
4. Read only the E0 documents relevant to the assigned task, following the links in README.md.
5. Read applicable development, testing, and decision documents if present.

Do not load all project documents for every small task. Report a missing document when it is necessary; do not assume that planned files already exist.

## Specifications and decisions

- Accepted task specifications define behavior. Do not silently change their requirements.
- The constitution defines shared principles; the feature plan defines approved implementation choices.
- Distinguish accepted decisions, proposals, observed facts, and unresolved questions.
- If instructions conflict, identify the conflict and request clarification before implementing the affected behavior.
- Historical "in review" headers do not override explicit acceptance recorded in project tracking. Report inconsistent status and correct it only within the assigned scope.
- Do not infer a newer document overrides accepted requirements without an explicit change decision.

## Spec Kit workflow

Use GitHub Spec Kit for implementation features after it is initialized. Existing E0 research documents are references, not proof that Spec Kit commands have run.

- Review specification, plan, and tasks in separate steps.
- Before editing, identify the assigned task, dependencies, acceptance criteria, and intended files.
- Implement only the selected task unless Richard explicitly expands scope.
- Do not automatically proceed from planning to implementation.
- Do not mark tasks complete solely because code was generated.
- If a Spec Kit command would execute more work than authorized, explain the mismatch and keep execution bounded.
- Report actual commands and outcomes; never claim initialization, execution, or verification that did not occur.

## Technical baseline

- E0 research scripts use JavaScript and Node.js 24.21.0.
- No TypeScript. Scripts run directly as ESM; Babel transforms modules only for Jest tests.
- Application language, framework, database deployment, and hosting are not finalized.
- Accepted: ESM, npm, Jest with babel-jest (test-only CommonJS transformation), Prettier, and ESLint. No --experimental-vm-modules.
- Windows with PowerShell is the reference environment. Use npm.cmd in terminal examples. Package scripts must be Windows-compatible, without Bash assumptions.
- Tests: scripts/__tests__/*.test.js, with data and mocks inside test files; no fixtures directory.
- Exact tool versions and executable configuration remain setup work.
- Do not install dependencies, choose frameworks, or introduce build tooling to resolve missing decisions silently.
- Prefer native runtime capabilities when adequate. Propose and justify any required dependency.
- Check actual runtime and configuration before running scripts. Report a version mismatch instead of claiming verification under the agreed version.

## Coding practices

- Use descriptive English names: camelCase for variables/functions and kebab-case for newly created files unless an approved convention requires otherwise.
- Keep changes small and directly related to acceptance criteria.
- Separate source access, response interpretation, and evidence persistence.
- Validate external inputs and response structure.
- Do not treat HTTP 200 as sufficient proof of a valid source response.
- Handle timeouts, source errors, malformed responses, and partial results explicitly.
- Do not invent retry counts, query radii, precision thresholds, severity mappings, or caching validity rules. Use the approved task configuration or resolve the decision.
- Do not add abstractions, production connectors, services, or infrastructure before the task requires them.

## Assessment invariants

- Separate query execution, territorial coverage, findings, and evidence sufficiency.
- An empty response is not evidence of no risk when coverage or query completeness is unknown.
- Preserve multiple findings and contradictory evidence.
- Distinguish at-location findings from nearby findings. Neither identifies an unknown lot.
- A sales office pin does not locate the project.
- A pin and a declared area do not determine a polygon.
- Keep lot area and project area separate.
- Preserve source terminology: susceptibility, hazard, risk, restriction, and protection category are not interchangeable.
- Do not assign critical severity merely because a source labels a category "high."
- Green remains disabled until an explicit minimum coverage policy is validated and approved.
- Assessment rules must be deterministic. The runtime LLM must not decide the risk indicator.
- Do not make ownership, fraud, purchase-safety, or definitive buildability claims.

## Sources and evidence

- Use official sources identified in the inventory; document any proposed alternative.
- Do not invent endpoints or treat SDK examples as real data services.
- Metadata declarations do not prove operational queries or district coverage.
- Distinguish raster, vector, map images, and documentary evidence.
- Preserve producer, custodian, layer, query parameters, dates, and rule versions.
- Record data date separately from consultation date; unknown dates remain unknown.
- Keep synthetic fixtures separate from real source responses.
- Use bounded read-only probes. No scraping expansion, bulk downloads, external writes, or bypassing access restrictions without explicit task scope.
- Never store credentials, access tokens, or personal data in logs, evidence, or commits.

## Testing and verification

- Follow the accepted testing policy when available; do not silently select a runner.
- Unit tests must be deterministic and independent of live services.
- Live source probes are explicit research operations, not ordinary unit tests.
- Test meaningful behavior: errors, empty responses, unknown coverage, malformed data, truncation, and evidence preservation when relevant.
- Fixtures do not prove source availability.
- Record what ran, the environment, and results. If a check was not run, say so.
- Do not introduce a coverage percentage or mark verification successful without evidence.

## Git and completion

- Review the diff for unintended edits.
- Preserve unrelated work. Do not rewrite history, force-push, commit, push, or merge unless explicitly requested.
- A completed documentation task does not imply working code or a functioning data source.
- Report task ID, changed files, behavior, verification, and unresolved issues.
- Stop after the assigned task and return control to Richard.

## Current document locations

See README.md for exact links.
The epic definition is docs/E0/E0-assessment-rules-and-data-sources.md.
T01-T03: docs/E0/f01-assessment-outcome-contract/. T04-T05: docs/E0/f02-territorial-check-catalog/. T06: docs/E0/f03-data-source-feasibility/.
Do not reorganize folders as a side effect of another task.

## Shared documents

The constitution and docs/project-context.md, docs/development.md, docs/testing.md, and docs/decisions.md exist. Read them as relevant. Configuration and Spec Kit initialization remain pending; documentation alone does not establish installed tools or passing checks.
