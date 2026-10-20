# Research Findings: 001-setup-research-development-environment

**Branch**: `001-setup-research-development-environment` | **Date**: 2026-10-19

## Overview

This document consolidates research findings from Phase 0 of the speckit-plan workflow. All NEEDS CLARIFICATION items from Technical Context have been resolved through analysis of spec.md requirements and constitution principles. No external technology research was required as the specification explicitly documents all choices.

## Node.js Environment Setup

### Decision: Node.js 24.21.0 enforced via `.nvmrc` + `package.json engines`
- **Implementation**: `.nvmrc` file with content `24.21.0`; `package.json engines.node = "24.21.0"`
- **Verification**: Scripts execute `node --version` and assert exact match via Jest
- **Rationale**: Spec.md A-01 explicitly requires this exact version for research scripts compatibility
- **Alternatives considered**: 
  - `.tool-versions` packageManager field (rejected: project uses standard .nvmrc convention)
  - Version ranges with `engines.node = ">=24"`, `<=24"` (rejected: spec requires exact match)

## Module Execution Model

### Decision: Native ES modules via `package.json type: "module"`
- **Implementation**: `package.json` sets `"type": "module"`; entry scripts use `node script-name.js`
- **Rationale**: Spec.md FR-003/FR-004 require native ES module execution without build step; `type: "module"` is Node.js native capability
- **Alternatives considered**:
  - TypeScript compilation (rejected: adds unnecessary build complexity for documentation-only feature)
  - Babel transpilation in production (rejected: redundant when Node.js supports native ESM)

## Test Framework Configuration

### Decision: Jest with @babel/core + @babel/preset-env (babel-jest transformation)
- **Implementation**: `scripts/.jestrc.json` configures `@babel/core` + `@babel/preset-env`; `allowCoreModules: true` for ES module support
- **Rationale**: Spec.md FR-006/FR-007 explicitly require Jest with ES module import support; babel-jest is industry standard
- **Alternatives considered**:
  - Mocha/Vitest (rejected: no explicit preference in spec; jest chosen per constitution Section VI testing guidance)
  - No test framework (rejected: violates FR requirements for verification capability)

## Code Quality Standards

### Decision: ESLint + Prettier as separate tools, non-mutating by default
- **Implementation**: `scripts/.eslintrc.json` extends project rules; `scripts/.prettierrc.json` applies formatting rules; npm scripts use non-mutating flags
- **Rationale**: Spec.md FR-011/FR-012 specify distinct quality/formatting tools; constitution Section VII requires bounded, non-destructive operations
- **Alternatives considered**:
  - Single lint+format tool (rejected: violates separation of concerns in spec)
  - Auto-formatting on save (rejected: violates FR-011 non-mutating requirement)

## File Encoding and Language

### Decision: UTF-8 encoding; English documentation/code identifiers
- **Implementation**: All text files use UTF-8; code identifiers follow camelCase/kebab-case conventions
- **Rationale**: Spec.md NFR-001 + Constitution Section VIII explicitly require consistent repository language
- **Alternatives considered**:
  - Platform-native encoding (rejected: violates standardization requirement)
  - Code comments in other languages (rejected: violates consistency principle)

## Verification Strategy

### Decision: Offline unit tests with synthetic fixtures
- **Implementation**: `scripts/__tests__/verify-setup.test.js` tests actual ES module execution behavior via Jest; no live service probes
- **Rationale**: Constitution Section VI + spec.md success criteria require deterministic, offline-capable verification
- **Alternatives considered**:
  - Integration tests against Node.js registry (rejected: violates offline requirement)
  - Configuration-only tests (rejected: fails success criterion C-6 requiring actual behavior verification)

## Implementation Checklist

After Phase 0 research, the following items have been validated and can proceed to implementation:

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | Node.js version management (.nvmrc + package.json engines) | ✅ Validated | Exact version enforcement clear |
| 2 | Native ES module execution (type: "module") | ✅ Validated | No build step required |
| 3 | Jest configuration (@babel/core + @babel/preset-env) | ✅ Validated | ESM support explicitly needed |
| 4 | ESLint and Prettier configuration | ✅ Validated | Non-mutating checks documented |
| 5 | UTF-8 encoding and English language | ✅ Validated | Project-wide standard |
| 6 | Offline unit test verification | ✅ Validated | Deterministic testing approach clear |

## Next Steps

All research questions have been resolved. Proceed to Phase 1 design to generate implementation configuration files, quickstart guide, and final tasks.md (via /speckit-tasks command, not by /speckit-plan per SKILL.md requirements).

---

*Generated by speckit-plan Phase 0: 2026-10-19*
