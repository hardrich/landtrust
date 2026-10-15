# E0 - Assessment Rules and Data Sources

Status: In progress; T01-T06 documentation accepted, T07-T10 pending.
Product: LandTrust Experimental v0.1.
Repository documentation and code: English, UTF-8.

## Objective and User Value

Define explainable territorial controls and determine which official sources support execution for an approximate project location in Trujillo Province. Deliver a versionable catalog, probe evidence, and first feasible control for E2.

Target: inexperienced natural-person buyer intending to build a home. Explain warning signs and seller questions without unsupported conclusions.

## Scope

- All 12 districts: Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Victor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal, Poroto.
- Coordinates and pin meaning: project, entrance, sales office, unknown.
- Optional lot/project areas, kept separate; no inferred boundaries.
- Findings at location/surroundings, not unidentified-lot effects.
- AI-assisted urban/legal analysis without independent professional validation.
- Deterministic rules; runtime LLM does not determine indicator.
- JavaScript/Node.js24.21.0 for research; Windows/PowerShell terminal examples use npm.cmd.

Excludes UI implementation, payments, WhatsApp, identity checks, ownership/contracts, registry scraping, automatic project boundaries, professional opinions, numerical scores, and purchase-safety guarantees.

## Features and Tasks

| Feature | Tasks | Dependencies |
| --- | --- | --- |
| E0-F01 - Assessment Outcome Contract | T01 states; T02 aggregation; T03 scenarios | None |
| E0-F02 - Territorial Check Catalog | T04 profiles; T05 evidence/explanations | F01 |
| E0-F03 - Data Source Feasibility | T06 inventory; T07 probes; T08 coverage | F02; development setup for scripts |
| E0-F04 - First Check Selection | T09 compare; T10 specify first control | F03 |

T01-T06 are accepted documentation, not working software or proof of source feasibility. F03 proceeds source by source; each script is a bounded task for the local LLM.

## Authoritative Task Documents

- [T01 - Outcome states](f01-assessment-outcome-contract/t01-define-assessment-outcome-states.md)
- [T02 - Aggregation](f01-assessment-outcome-contract/t02-risk-indicator-aggregation.md)
- [T03 - Integrated scenarios](f01-assessment-outcome-contract/t03-assessment-scenarios.md)
- [T04 - Territorial profiles](f02-territorial-check-catalog/t04-territorial-check-catalog.md)
- [T05 - Evidence and explanations](f02-territorial-check-catalog/t05-evidence-and-explanations.md)
- [T06 - Source inventory](f03-data-source-feasibility/t06-data-source-inventory.md)

Task specifications own detailed rules. This epic is a navigation/summary document, not a competing contract.

## Contract Summary

FR-01: separate technical execution, outcome, sufficiency.
FR-02: empty response alone does not mean no risk.
FR-03: explicit failure, unavailable access, unknown coverage, and non-applicability.
FR-04: distinguish point and surroundings.
FR-05: office is not project.
FR-06: preserve source/date/rule version.
FR-07: no ownership/buildability/safety confirmation.
FR-08: preserve valid findings when other sources fail.

T01 defines query success/failed/unavailable/not_run; coverage covered/partial/outside/unknown; outcomes alert/no_alert_detected/indeterminate/not_applicable; finding relation at_location/nearby/unresolved; assertion-specific sufficiency; classified warning/critical and pending classification.
T02 defines indicator red/yellow/green/undetermined separately from complete_for_scope/incomplete. Green is disabled. Office/unknown pin handling follows T02, not an inferred summary.
No universal distance, precision, or age thresholds.

Core acceptance examples:
- AC-01: failed source -> indeterminate, not no_alert_detected.
- AC-02: empty with unknown coverage -> indeterminate.
- AC-03: nearby is not lot overlap.
- AC-04: valid critical plus other failure -> red/incomplete when T02 attribution conditions hold.
- AC-05: no matches, green disabled -> undetermined.
- AC-06: 120m2 lot/access pin -> no lot boundary.
- AC-07: 20000m2 declared project -> no project boundary.
- AC-08: office -> no project-location inference.
- AC-09: data age -> source-specific aptness, no invented threshold.
- AC-10: uncertain boundary -> no arbitrary planning jurisdiction.
- AC-11: justified non-applicability -> exclusion, not favorable evidence.

## Catalog and Feasibility

T04/T05 define questions, candidate authority/layer, dates/precision/coverage, evidence, rules, no-data outcome, supported severity, justified proximity, buyer wording/questions, tests, and validation/version.
Candidates: natural hazards, archaeology, watercourses/fajas, coast, environment, planning context.
Use T06 for official URLs and known access gaps; do not treat public portals as production APIs.

Minimum per-source research:
1. Metadata/capabilities.
2. Query at a Trujillo location.
3. Geometry/CRS/attributes/pagination/limits.
4. Empty, coverage, and failure cases.
5. Secret-free query/response/date evidence.
6. Provenance, reuse conditions, and control suitability.

T08 matrix: district x control x source; usable, limited, unavailable, not_tested, with unknown coverage explicit. Empty query does not prove district coverage.
A PDF is documentary evidence, not automatically a precise spatial layer. Screenshots do not establish query support.

## First Control Selection

T09 compares buyer value, evidence, coverage, stability, and complexity.
Require reproducible query, documented interpretation, explicit limits, acceptance cases, and normalizable output.
If none qualifies, record blockage/alternative; synthetic data cannot masquerade as a working source.

## E0 Completion

- Accepted contract/catalog.
- At least one operational source probe.
- Twelve-district coverage matrix including unknowns.
- Selected and specified first control for E2.
- Explicit green policy or continued disabled state.
- Real evidence separate from synthetic data.
- Recorded uncertainty/blockers.

## Spec Kit and Next Work

This epic is backlog, not one large implementation spec. Establish shared principles once; refine bounded features into specification, plan, and tasks.
Investigation scripts feed later plans. Review diff/verification before task closure; do not generate every phase in one local-LLM request.

Next: reconcile context/setup, initialize Spec Kit as agreed, and prepare E0-T07. No implementation or source probe is claimed by this document.
