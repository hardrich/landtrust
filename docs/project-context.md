# Project Context

**Project:** LandTrust
**Release:** Experimental v0.1
**Status:** Ratified
**Last updated:** 2026-10-15

## Purpose

LandTrust helps people with no experience buying land perform an initial territorial assessment of a development project's approximate location and surrounding area.

The central question is:

> What warning signs should I consider, and what information should I request before assessing this project further?

The product identifies evidence-supported indicators and explains uncertainty. It does not classify offers as scams or recommend buying a property.

## Target User

A natural person considering buying land in Trujillo Province, Peru, with the intention of building a home later.

The user may have a Google Maps pin, a listing, a project name, or the offered lot area. They may not know the project's boundaries, the exact lot location, the acquisition modality, or relevant technical and legal terminology.

The experience must work without requiring documents, cadastral identifiers, or a polygon.

## Geographic Scope

v0.1 admits locations across the 12 districts of Trujillo Province:

Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Victor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal, and Poroto.

Province-wide intake does not imply uniform source coverage. Coverage and applicable limitations must be determined and shown for each control.

Administrative boundary uncertainty must remain visible. Do not assign a district or its planning rules from an arbitrary nearest-boundary decision.

## Assessment Target

The initial target is the indicated project location and its surroundings.

Distinguish:

- Commercial project: the development being advertised.
- Underlying property: the land on which it may be developed.
- Offered lot: the unit the buyer may acquire.

v0.1 does not establish verified relationships or boundaries between these objects. It must not propagate a point-level finding to the entire project or an unidentified lot.

## Inputs

### Required

- A usable location.
- What the location represents, including an explicit "unknown" option.

Intended location entry methods are coordinates, a map pin, or a Google Maps link. Link resolution details will be specified separately; unsupported links must have a coordinate/manual-location fallback.

Location meaning:

- project
- entrance
- sales_office
- unknown

An approximate project pin is still declared information, not a verified boundary.

### Optional

- Project name.
- Listing link.
- Offered lot area.
- Total project area.

Areas remain separate and declared. Neither is used to infer the shape, orientation, or boundaries of the land.

## Intended User Journey

1. Start an initial location assessment.
2. Share a location and identify what it represents.
3. Add optional offer details.
4. Request territorial checks.
5. Read a preliminary indicator and its reasons.
6. Inspect individual findings, limitations, and source evidence.
7. Copy questions to ask the seller or provide a better location for another assessment.

If the pin represents a sales office, request the project location. Any office-location findings remain separate from conclusions about the project.

Source failures must not prevent other independent checks from returning useful findings.

## Report Content

The report must distinguish alert level from assessment completeness.

Each finding explains:

1. What was found.
2. Where it applies: the indicated point or its surroundings.
3. Why it may matter for the intended residential use.
4. What remains unresolved.
5. What to ask the seller.
6. Which evidence supports it.

The map may show the pin and relevant source layers. It must not display an inferred project boundary as if it were real.

Unresolved checks and technical limitations remain visible. Buyer actions must be separate from technical issues the product team needs to resolve.

## Preliminary Indicator

Detailed aggregation is governed by accepted E0-T02.

| Indicator | Meaning |
| --- | --- |
| Red | An evidence-supported critical alert at the indicated location |
| Yellow | An evidence-supported warning requiring clarification |
| Green | No alerts detected under an approved minimum evidence and coverage policy |
| Undetermined | Insufficient information or unresolved conditions prevent a conclusion |

**Green remains disabled.** Its eventual activation requires validation and explicit approval; accepting this context does not enable it.

Completeness is independent: an incomplete assessment may still contain a valid red or yellow alert. A completed set of scoped checks is not a complete purchase assessment.

For office or unknown pins, preserve relevant location findings without issuing a conclusive project indicator. Refer to E0-T02 for exact behavior.

## Candidate Territorial Checks

| ID | Candidate |
| --- | --- |
| TC-01 | Flood and debris flow indicators |
| TC-02 | Ground instability indicators |
| TC-03 | Archaeological heritage indicators |
| TC-04 | Watercourse and riparian boundary indicators |
| TC-05 | Protected coastal zone indicators |
| TC-06 | Environmental protection indicators |
| TC-07 | Residential urban planning context |

These are candidates, not implemented commitments. Source access, geometry, precision, coverage, currency, and interpretation determine feasibility.

Source terminology must be preserved. Susceptibility is not automatically a quantified risk, proximity is not overlap, and a protection category is not automatically a prohibition.

## Out of Scope for v0.1

- Housing or building assessments.
- Lot-specific boundary verification.
- Ownership, registered encumbrance, or seller-authority verification.
- Identity checks.
- Contract interpretation and acquisition-right certification.
- Confirmation of urban development permits, completed works, or services.
- Field surveys, valuations, geotechnical studies, and specialist assessments.
- Fraud attribution, purchase recommendations, or guarantees.
- Payments, subscriptions, commercial badges, and bank APIs.
- WhatsApp integration.
- A mandatory professional review network.

Later iterations may deepen project identification, document assessment, lot location, and legal review through separately approved specifications.

## Team and Delivery Model

Richard is the sole developer and project owner. Implementation is controlled through a local LLM, with small tasks, reviewed plans, diffs, and verification.

AI assistance supports product, urban planning, and legal analysis. It does not replace independent professional validation or specialist studies.

Shared reviews use pushed repository changes. Unpushed local files are not visible through GitHub.

The project does not require a manual commercial pilot before programming. Initial validation focuses on software behavior, source feasibility, evidence quality, and user comprehension.

## Current Phase

E0 - Assessment Rules and Data Sources:

- E0-T01 through E0-T06 are accepted documentation/research deliverables.
- E0-T07 will probe official sources with JavaScript and Node.js 24.21.0.
- E0-T08 will document territorial coverage.
- E0-T09 will select a first feasible check.
- E0-T10 will specify that check for implementation.

Acceptance of documentation does not prove operational availability or local coverage. No live script evidence has been produced in the work completed so far.

SERNANP is the initial technical probe recommendation, not the selected first product control.

## Development Context

- Use Spec Kit for bounded implementation features after initialization.
- E0 research uses JavaScript with Node.js 24.21.0.
- Jest with test-only Babel module transformation is selected for E0 unit tests.
- Windows with PowerShell is the reference environment; terminal examples use npm.cmd.
- Repository documentation and maintained code are in English and UTF-8.
- Preserve original source evidence where needed.
- The application stack and user-facing language are not finalized here.
- Runtime setup, coding conventions, and test configuration belong in dedicated development/testing documents.

## Experimental Success Criteria

The eventual v0.1 should demonstrate:

- A usable location-to-report flow without a required polygon.
- At least one real-source control with reproducible evidence.
- Explicit coverage and unresolved checks across the province.
- Correct handling of failed, empty, partial, and ambiguous responses.
- No invented geometry or automatic green from missing information.
- Explanations that lead to relevant next questions.

Automated tests and source probes validate behavior and feasibility. User comprehension requires separate observation or feedback; it cannot be claimed from passing unit tests alone.

## Open Decisions

- Operational feasibility and district coverage of each candidate source.
- Source-specific precision, currency, and proximity requirements.
- Evidence-supported warning and critical classifications.
- Minimum coverage policy for green.
- Exact UI behavior and Google Maps link resolution.
- Application stack, persistence, hosting, and test configuration.
- User-facing interface language.

Open decisions must not be resolved implicitly by an agent.

## Reference Hierarchy

The constitution defines shared principles. This document defines product context. Accepted E0 task documents define detailed assessment behavior. Feature specifications and approved plans guide implementation.

Use README.md for current document links and AGENTS.md for agent operating instructions. If references conflict, surface the conflict and resolve it before affected work.

This context does not supersede accepted E0 requirements or introduce new controls.
