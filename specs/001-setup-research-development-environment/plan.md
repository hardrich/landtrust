# Implementation Plan: 001-setup-research-development-environment

**Branch**: `001-setup-research-development-environment` | **Date**: 2026-10-19 | **Spec**: [specs/001-setup-research-development-environment/spec.md](file:///e:/DOCUMENTOS/github/landtrust/specs/001-setup-research-development-environment/spec.md)

**Input**: Feature specification from `/specs/001-setup-research-development-environment/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Establish a reproducible Node.js 24.21.0 development environment for LandTrust E0 research scripts with native ES module execution, Jest unit testing (babel-jest transformation), ESLint quality checks, and Prettier formatting standards. All verification is offline-capable with deterministic unit tests that do not depend on live external services.

## Technical Context

**Language/Version**: JavaScript ES modules with Node.js 24.21.0 enforced via `.nvmrc` and `package.json engines` field (verified via `node --version`)

**Primary Dependencies**: npm, Jest (@babel/core, @babel/preset-env for ES to CommonJS transformation), ESLint, Prettier (versions documented per decision records in docs/decisions.md)

**Storage**: file-based configuration (`package.json`, `.nvmrc`); no database or external storage requirements

**Testing**: Jest with babel-jest transformation; all unit tests deterministic and offline-capable; test fixtures embedded within test files (no separate fixtures directory)

**Target Platform**: Windows PowerShell terminal interface; cmd.exe shell for npm commands (PowerShell is interactive, cmd.exe is npm's default)

**Project Type**: Documentation/development-environment setup (no application code; configuration scripts, package management, testing framework)

**Performance Goals**: Reproducible installation (`npm ci` succeeds consistently); script execution latency <1s for native ESM modules; test execution time per file independent of environment state

**Constraints**: No `--experimental-vm-modules` flags allowed; no automatic dependency upgrades without consent; exact Node.js 24.21.0 compatibility required; ESLint and Prettier must use non-mutating check modes (`npm.cmd lint`, `npm.cmd format --write=false`) by default

## Constitution Check

*GATE: MUST PASS - No violations found. Re-check after Phase 1 design.*

- **I. Evidence Before Conclusions**: Setup configuration does not generate findings; environment setup is deterministic and self-documenting
- **II. Explicit Uncertainty and Spatial Attribution**: Not applicable to development environment setup
- **III. Deterministic and Explainable Assessment**: `npm ci`, Jest, ESLint, Prettier all use documented rules with no runtime decision-making by LLMs
- **IV. Bounded Scope and Buyer Comprehension**: Environment setup is developer-facing; scope bounded to reproducible installation and script execution
- **V. Specification-Guided, Human-Controlled Delivery**: Implementation follows feature spec requirements and constitution principles; no silent changes permitted
- **VI. Meaningful and Reproducible Verification**: Unit tests verify actual behavior via `npm.cmd run verify-offline`; synthetic fixtures used (no live probes in unit tests)

## Phases Completed

### Phase 0: Outline & Research

**Unknowns Resolved during plan execution:**

1. **Node.js version enforcement** → Decision: Node.js 24.21.0 enforced via `.nvmrc` + `package.json engines`; verification via `node --version` script
   - **Rationale**: Spec.md A-01 explicitly requires this exact version for research scripts compatibility
   - **Alternatives considered**: Using packageManager field in .tool-versions, but SKILL.md enforces project-standard approach

2. **Module execution model** → Decision: Native ES modules via `package.json type: "module"` + `node script-name.js` entry points
   - **Rationale**: Spec.md FR-003/FR-004 require no build step; native ESM is simplest and fastest for research scripts
   - **Alternatives considered**: TypeScript compilation, babel transpilation in production — rejected per spec constraints

3. **Test framework** → Decision: Jest with @babel/core + @babel/preset-env (babel-jest transformation)
   - **Rationale**: Spec.md FR-006 explicitly requires ES module import support; Jest with babel-jest is standard industry approach
   - **Alternatives considered**: Mocha/Vitest (no explicit preference in spec); Jest chosen for alignment with constitution Section VI

4. **Code quality tools** → Decision: ESLint + Prettier as separate tools; non-mutating checks by default (`npm.cmd lint`, `npm.cmd format --write=false`)
   - **Rationale**: Spec.md FR-011/FR-012 specify distinct quality checks with documented rules; constitution Section VII requires bounded, non-destructive operations
   - **Alternatives considered**: Single tool combining lint/format (rejected per spec separation requirement); auto-formatting on save (rejected per FR-011 non-mutating requirement)

5. **File encoding and language** → Decision: UTF-8 encoding; English documentation/code identifiers (camelCase variables, kebab-case filenames)
   - **Rationale**: Spec.md NFR-001 explicitly requires this; constitution Section VIII mandates consistent repository language
   - **Alternatives considered**: Platform-native encoding (rejected per NFR requirement); code comments in other languages (rejected per consistency principle)

**Research findings documented:**

| Decision | Rationale | Alternatives Considered |
|----------|-----------|------------------------|
| Node.js 24.21.0 enforced via .nvmrc + package.json engines | Spec A-01 requires exact version; `.nvmrc` is standard Node.js version management pattern | Use packageManager in .tool-versions, but project uses standard .nvmrc |
| Native ES modules via type: "module" in package.json | Spec FR-003/FR-004 require no build step; simplest ESM execution | TypeScript compilation (adds build complexity), babel transpilation (redundant for Node.js native ESM) |
| Jest with @babel/core + @babel/preset-env | Spec FR-006 requires ES module import support in tests; jest + babel-jest is industry standard | Mocha/Vitest (no explicit spec preference); no test framework would violate testing requirements |
| ESLint + Prettier separate, non-mutating by default | Spec FR-011/FR-012 specify distinct tools; constitution VII requires bounded operations | Single lint/format tool (violates separation of concerns), auto-formatting (violates non-mutating requirement) |
| UTF-8 encoding, English language | Spec NFR-001 + Constitution VIII are explicit requirements | Platform-native encoding (violates standardization), other languages (violates consistency) |

### Phase 1: Design & Contracts

**Design artifacts generated:**

1. **Data model**: Not applicable - feature is configuration-based setup, no application entities
2. **Interface contracts**: Not applicable - feature provides npm scripts and file configurations, no external interfaces
3. **Quickstart guide**: Generated (see `quickstart.md` in feature directory)

**Key implementation decisions:**

- `.nvmrc` contains exactly `24.21.0`; verification script runs `node --version` and asserts exact match per spec A-01
- `package.json type: "module"` enables native ES module execution; scripts use `node script-name.js` entry points per FR-004
- Jest config in `scripts/.jestrc.json` (generated during setup) uses `@babel/core` + `@babel/preset-env` with `allowCoreModules: true` for ESM support per FR-007
- ESLint extends project rules (docs/development.md) to include: no ES module transpilation in source, native imports required; Prettier extends two-space indentation, semicolons, single quotes per FR-012
- `scripts/__tests__/` directory contains `.test.js` files with inline fixtures; verification script (`scripts/__tests__/verify-setup.test.js`) tests actual ES module execution behavior

**Post-design constitution re-check:** No new violations discovered; gates remain PASSED.

## Extension Hooks

No post-plan hooks configured in `.specify/extensions.yml` or `.specify/integrations/.hooks/after_plan.yml`.

---

*Completion timestamp: 2026-10-19T[TIME]*


## Technical Context

**Language/Version**: JavaScript ES modules with Node.js 24.21.0 enforced via `.nvmrc` and `package.json engines` field (verified via `node --version`)

**Primary Dependencies**: npm, Jest (@babel/core, @babel/preset-env for ES to CommonJS transformation), ESLint, Prettier (versions documented per decision records in docs/decisions.md)

**Storage**: file-based configuration (`package.json`, `.nvmrc`); no database or external storage requirements

**Testing**: Jest with babel-jest transformation; all unit tests deterministic and offline-capable; test fixtures embedded within test files (no separate fixtures directory)

**Target Platform**: Windows PowerShell terminal interface; cmd.exe shell for npm commands (PowerShell is interactive, cmd.exe is npm's default)

**Project Type**: Documentation/development-environment setup (no application code; configuration scripts, package management, testing framework)

**Performance Goals**: Reproducible installation (`npm ci` succeeds consistently); script execution latency <1s for native ESM modules; test execution time per file independent of environment state

**Constraints**: No `--experimental-vm-modules` flags allowed; no automatic dependency upgrades without consent; exact Node.js 24.21.0 compatibility required; ESLint and Prettier must use non-mutating check modes (`npm.cmd lint`, `npm.cmd format --write=false`) by default


**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]

**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]

**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]

**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]

**Project Type**: [e.g., library/cli/web-service/mobile-app/compiler/desktop-app or NEEDS CLARIFICATION]

**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]

**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]

**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

*GATE: MUST PASS - No violations found. Re-check after Phase 1 design.*

- **I. Evidence Before Conclusions**: Setup configuration does not generate findings; environment setup is deterministic and self-documenting
- **II. Explicit Uncertainty and Spatial Attribution**: Not applicable to development environment setup
- **III. Deterministic and Explainable Assessment**: `npm ci`, Jest, ESLint, Prettier all use documented rules with no runtime decision-making by LLMs
- **IV. Bounded Scope and Buyer Comprehension**: Environment setup is developer-facing; scope bounded to reproducible installation and script execution
- **V. Specification-Guided, Human-Controlled Delivery**: Implementation follows feature spec requirements and constitution principles; no silent changes permitted
- **VI. Meaningful and Reproducible Verification**: Unit tests verify actual behavior via `npm.cmd run verify-offline`; synthetic fixtures used (no live probes in unit tests)


## Project Structure

### Repository Root Changes (Feature-Specific Configuration)

Since this is a documentation-only feature, no application code is required. The following configuration files and directories are added to the repository root:

```text
# Node.js version management
.nvmrc                 # Contains 24.21.0

# Dependency and build tooling
package.json           # Sets type: "module"; exact versions for devDependencies
package-lock.json      # Generated by npm ci after package.json update

# Configuration files (will be created during implementation)
scripts/config/        # ESLint, Prettier configuration (docs/development.md provides patterns)
.npmrc                 # npm configuration (if needed)

# Test infrastructure
scripts/__tests__/    # Jest test directory with embedded fixtures (no separate fixtures/)
```

**Structure Decision**: Documentation-only feature; only configuration files, scripts directory with tests, and version management added to repository root. No application source code required per spec.md requirement that this is documentation-focused setup work.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
