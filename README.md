# LandTrust

LandTrust is an experimental project that helps people with no experience buying land make an initial territorial assessment of a development project's approximate location and surrounding area.

Users share a location and receive understandable alerts, information limitations, and specific questions to ask the seller before continuing their assessment.

## v0.1 goal

Answer:

> What territorial warning signs should I consider, and what information should I request before assessing this project further?

The first version will cover the 12 districts of Trujillo Province, Peru:

Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Victor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal, and Poroto.

The reference use case is buying land to build a home later. The initial release is experimental, with no payments or commercial verification badges.

## Intended user journey

1. Share a map pin, coordinates, or a Google Maps link.
2. Identify whether the location represents the project, its entrance, a sales office, or an unknown reference.
3. Optionally provide the project name, listing link, offered lot area, and total project area.
4. Query available territorial indicators.
5. Receive a report with alerts, evidence, unresolved checks, and questions for the seller.

Users do not need to draw a polygon. A pin and an area do not determine project or lot boundaries. Declared lot and project areas remain separate.

## Assessment scope and limitations

The assessment distinguishes findings at the indicated location from findings nearby. Proximity to an affected area does not establish that the project or future lot overlaps it.

A sales office location is not treated as the land location. Failed queries, incomplete information, and unconfirmed coverage remain visible as unresolved checks.

The report provides a preliminary indicator and a separate assessment completeness status:

| Indicator | Meaning |
| --- | --- |
| Red | An evidence-supported critical territorial alert at the indicated location |
| Yellow | An evidence-supported warning at the location or nearby that needs clarification |
| Green | No alerts detected and minimum evidence requirements satisfied |
| Undetermined | Insufficient information or unresolved conditions prevent a conclusion |

**Green remains disabled** until a minimum coverage policy is defined and validated. Colors do not represent probabilities of fraud or damage.

v0.1 does not verify ownership, seller authority, contracts, registered encumbrances, identity, or the authenticity of all documents. It does not provide valuations, field studies, or a lot-specific assessment.

The report does not establish purchase safety, absence of risk, or a definitive right to build. Urban planning and legal perspectives used during design are AI-assisted and await independent professional validation.

## Candidate checks

- Flood and debris flow indicators.
- Ground instability indicators.
- Archaeological heritage indicators.
- Watercourse and riparian boundary indicators.
- Protected coastal zone indicators.
- Environmental protection indicators.
- Residential urban planning context.

Each candidate requires verification of source access, coverage, precision, currency, and interpretation. Inclusion in the catalog does not mean implementation is complete.

## Current project status

The repository is in the research and specification stage of **E0 - Assessment Rules and Data Sources**.

| Task | Status |
| --- | --- |
| E0-T01 - Define Assessment Outcome States | Specification accepted |
| E0-T02 - Define Risk Indicator Aggregation | Specification accepted |
| E0-T03 - Define Assessment Scenarios | Specification accepted |
| E0-T04 - Define Territorial Check Profiles | Specification accepted |
| E0-T05 - Define Evidence Requirements and User Explanations | Specification accepted |
| E0-T06 - Data Source Inventory | Inventory accepted |
| E0-T07 - Data Source Probes | Pending |
| E0-T08 - Territorial Coverage Matrix | Pending |
| E0-T09 - First Check Selection | Pending |
| E0-T10 - First Check Specification | Pending |

Document acceptance does not establish source availability or implementation. Some historical document headers still need status updates.

At the reviewed repository revision, there is no runnable application or versioned research script. The inventory contains reviewed metadata and unresolved access details; scripted source probes have not yet been executed.

## E0 research environment

| Item | Decision |
| --- | --- |
| Language | JavaScript |
| Runtime | Node.js 24.21.0 |
| Decision scope | E0 research scripts |
| Evidence files | JSON |
| Specifications and conclusions | Markdown |
| Repository documentation and code language | English |
| Text encoding | UTF-8 |

The application stack remains undecided. ESM, npm, formatting tools, and automated testing conventions will be documented when development configuration is finalized.

On Windows with nvm-windows:

```powershell
nvm install 24.21.0
nvm use 24.21.0
node --version
npm --version
```

The expected Node.js version is `v24.21.0`.

Project commands for dependency installation, source probes, and tests do not exist yet. They will be documented when scripts and configuration are added.

## Specification-driven development

We will use [GitHub Spec Kit](https://github.com/github/spec-kit) to organize specifications, plans, and tasks for small features.

Spec Kit has not yet been initialized in the reviewed repository. Existing E0 documents are research and product references, not evidence of executed Spec Kit commands.

Planned workflow:

1. Define or review a feature specification.
2. Resolve outstanding decisions.
3. Review the technical plan and implementation tasks.
4. Assign one bounded task to the local LLM.
5. Verify behavior and review the diff.
6. Record the outcome and commit the change.

Richard controls implementation with the local LLM. Shared reviews use changes pushed to GitHub; unpushed local changes are not visible through that reference.

Agent instructions, the Spec Kit constitution, development conventions, and testing policy will be added as separate documents. This README is the project entry point and does not replace specifications.

## Documentation

- [E0 - Assessment Rules and Data Sources](docs/E0/E0-assessment-rules-and-data-sources.md)
- [E0-T01 - Assessment Outcome States](docs/E0/F01-Assessment%20Outcome%20Contract/T01-Define%20Assessment%20Outcome%20States.md)
- [E0-T02 - Risk Indicator Aggregation](docs/E0/F01-Assessment%20Outcome%20Contract/T02-risk-indicator-aggregation.md)
- [E0-T03 - Assessment Scenarios](docs/E0/F01-Assessment%20Outcome%20Contract/T03-assessment-scenarios.md)
- [E0-T04 - Territorial Check Catalog](docs/E0/F01-Assessment%20Outcome%20Contract/T04-territorial-check-catalog.md)
- [E0-T05 - Evidence and Explanations](docs/E0/F01-Assessment%20Outcome%20Contract/T05-evidence-and-explanations.md)
- [E0-T06 - Data Source Inventory](docs/E0/F01-Assessment%20Outcome%20Contract/T06-data-source-inventory.md)

Links reflect the current layout. T04/T05 belong conceptually to F02 and T06 to F03; physical reorganization is pending.

Existing Spanish-language E0 documents require translation to meet the English-only repository convention. Preserve their accepted requirements, identifiers, and source provenance during translation. Official source names, original quotations, and externally defined labels may retain their original spelling when needed for traceability.

## Repository language and encoding

Write maintained Markdown documentation, code identifiers, code comments, test descriptions, and commit messages in English. Save text files as UTF-8.

Repository language does not determine the product's interface language. Preserve original external data and explicitly defined user-facing copy rather than translating or normalizing source evidence silently.

## Assessment principles

- Preserve sources, dates, evidence, and rule versions.
- Separate technical execution, coverage, findings, and evidence sufficiency.
- Do not interpret an empty query as absence of risk without sufficient evidence.
- Do not invent geometries, endpoints, coverage, or thresholds.
- Distinguish synthetic fixtures from real source responses.
- Keep assessment rules deterministic; the LLM does not decide the runtime indicator.
- Explain what is known, what remains unresolved, and the buyer's next step.
- Do not expand a task to resolve unapproved decisions.

## Next milestone

Prepare project context and development configuration, then execute **E0-T07** with bounded probes against official sources.

The initial technical recommendation is to probe SERNANP metadata and queries. This explores the method and does not yet select the first product check.