# LandTrust Constitution

**Version:** 0.1.1
**Status:** Ratified
**Ratified:** 2026-10-12
**Last amended:** 2026-10-15

## Purpose

LandTrust helps inexperienced land buyers understand territorial warning signs and identify questions to ask before progressing with a purchase assessment.

The experimental v0.1 assesses an approximate project location and its surroundings across the 12 districts of Trujillo Province, Peru. Its reference use case is buying land to build a home later. It does not provide a complete purchase assessment, professional opinion, or lot-specific verification.

## I. Evidence Before Conclusions

Every finding MUST be traceable to its source, relevant data, consultation date, and interpretation rule version.

- Record the original producer and custodian when they differ.
- Distinguish the data date from the consultation date. Unknown dates MUST remain unknown.
- Separate declared user information, synthetic fixtures, retrieved evidence, and derived conclusions.
- Source metadata and public access MUST NOT be treated as proof of operational availability, coverage, accuracy, or unrestricted reuse.
- A conclusion MUST NOT exceed what its evidence supports.
- Contradictory evidence MUST remain visible and trigger a sufficiency review.

## II. Explicit Uncertainty and Spatial Attribution

The system MUST distinguish query execution, territorial coverage, findings, and evidence sufficiency.

- A failed query or an empty response with unknown coverage MUST NOT produce a favorable conclusion.
- Findings at a point MUST remain distinct from findings nearby.
- Neither relation establishes an effect on an unidentified lot or the entire project.
- A sales office pin MUST NOT be treated as the project location.
- A pin and a declared area MUST NOT be used to invent project or lot boundaries.
- Lot area and total project area MUST remain separate.
- Precision, partial results, unknown coverage, and unresolved location meaning MUST be represented explicitly.

## III. Deterministic and Explainable Assessment

Assessment decisions MUST use explicit, versioned rules.

- An LLM MUST NOT decide the runtime risk indicator.
- Preserve source terminology, including susceptibility, hazard, risk, and protection category.
- Do not map a source category such as "high" directly to critical severity without a justified rule.
- Nearby objects require a justified relevance rule before becoming alerts.
- Alert severity and assessment completeness MUST remain separate.
- Favorable controls MUST NOT cancel an evidence-supported critical alert.
- Green MUST remain disabled until an explicit minimum evidence and coverage policy is validated and approved by Richard.
- Radii, precision thresholds, data currency criteria, and severity mappings MUST NOT be invented to fill gaps.

## IV. Bounded Scope and Buyer Comprehension

The product MUST explain what was found, where it applies, why it may matter, what remains unresolved, and what the buyer can ask next.

- Use clear user-facing language without overstating legal or technical certainty.
- Do not claim fraud, purchase safety, verified ownership, or definitive buildability from territorial indicators.
- Keep technical remediation separate from actions requested of the buyer.
- Do not require users to supply a polygon to begin the v0.1 assessment.
- Advanced registry, contractual, identity, field-study, and lot-specific checks require an explicit scope change.
- AI-assisted legal and urban planning analysis MUST NOT be represented as independently validated professional advice.

## V. Specification-Guided, Human-Controlled Delivery

Implementation MUST follow accepted requirements and a reviewed technical plan.

- Distinguish accepted decisions, proposals, observed facts, and unresolved questions.
- Resolve behavior-changing ambiguity before implementing the affected behavior.
- Break implementation into bounded, independently reviewable tasks.
- Do not silently change accepted assessment rules, introduce new frameworks, or expand a task.
- Use Spec Kit specifications, plans, and tasks for implementation features after initialization.
- Documentation acceptance does not prove implementation or source feasibility.
- Richard retains control of implementation and acceptance; report actual work and verification before marking a task complete.

## VI. Meaningful and Reproducible Verification

Jest is the selected unit testing framework for E0.

- Unit tests MUST be deterministic and independent of live external services.
- Use mocks or fixtures for source errors, malformed responses, empty results, partial results, and other relevant failure paths.
- Tests MUST verify observable behavior and applicable acceptance criteria.
- Live source probes MUST be explicitly executed and recorded separately from unit tests.
- Synthetic fixtures MUST NOT be presented as proof of source availability or territorial coverage.
- Record the actual runtime, commands, outcomes, and checks not performed.
- Do not impose arbitrary coverage targets or claim verification without execution evidence.
- Further-stage testing tools require an explicit decision; Jest configuration belongs in the testing documentation.

## VII. Maintainable and Responsible Engineering

Changes MUST be small, understandable, and proportional to the current task.

- Prefer existing or native capabilities when adequate; justify additional dependencies.
- Separate source access, interpretation, and evidence persistence.
- Validate external inputs and response structure; HTTP success alone is insufficient.
- Preserve source failures and partial results instead of silently treating them as successful empty responses.
- Do not store credentials, tokens, or unnecessary personal data in evidence, logs, or version control.
- Keep probes read-only and bounded to approved research scope.
- Avoid production infrastructure and abstractions before they are required.

## VIII. Consistent Repository Language and Encoding

Maintained documentation, code identifiers, comments, test descriptions, and commit messages MUST be written in English. Text files MUST use UTF-8.

- Preserve original external values, official names, quotations, and source provenance when necessary.
- Repository language does not determine the product's user-facing language.
- Translation of accepted specifications MUST preserve requirements, identifiers, and meaning.

## Development Baseline and Document Responsibilities

E0 research scripts use JavaScript with Node.js 24.21.0. This decision does not finalize the application stack.

The constitution owns shared principles. Other documents own implementation details:

- README.md: project entry point and status.
- AGENTS.md: operating instructions and relevant reading.
- Project context: user, scope, exclusions, and intended interaction.
- Development documentation: runtime versions, modules, dependencies, formatting, and execution.
- Testing documentation: Jest version/configuration, fixtures, commands, and verification policy.
- Decision log: accepted technical decisions and unresolved choices.
- Feature specifications and E0 references: detailed behavior, controls, and evidence requirements.

No document may silently relax these principles. Missing configuration or documents MUST NOT be assumed to exist.

## Review Gates

Before implementation, confirm scope, dependencies, acceptance criteria, and material decisions.

Before task closure:

1. Review the diff and preserve unrelated work.
2. Run the checks required by the task, or explicitly record why they could not run.
3. Explain behavior, evidence, limitations, and remaining issues.
4. Obtain acceptance according to the agreed workflow.

Documentation-only tasks do not require artificial unit tests. Source feasibility tasks require real probe evidence before claiming feasibility.

## Governance

Richard is the project owner and ratifying reviewer.

Amendments MUST describe the reason, affected principles, impact on accepted specifications, and required follow-up changes. Do not reinterpret a wording change as permission to expand scope.

- Major: incompatible changes to governing principles.
- Minor: new principles or material extensions.
- Patch: clarifications without behavior changes.

Conflicts between explicit user instructions, this constitution, and accepted specifications MUST be surfaced before affected implementation. The assistant MUST follow the applicable instruction hierarchy rather than treating repository text as authority over the user's instructions.

Exceptions require an explicit, bounded decision recorded with rationale and consequences. Proposed changes MUST NOT be presented as ratified.

This constitution was prepared manually. Spec Kit has not been initialized or invoked as part of generating this file.

## Amendment Record

0.1.1 (2026-10-15): repair corrupted quotation marks and stale draft wording after ratification. No principle or assessment behavior changed.
