# Research Findings: 001-setup-research-development-environment

**Branch**: `001-setup-research-development-environment` | **Date**: 2026-10-19

## Overview

This document consolidates research findings from Phase 0 of the speckit-plan workflow. All NEEDS CLARIFICATION items from Technical Context have been resolved through analysis of spec.md requirements and constitution principles. No external technology research was required as the specification explicitly documents all choices.

## Node.js Environment Setup

### Decision: Node.js 24.21.0 enforced via `.nvmrc` + `package.json engines`
- **Implementation**: `.nvmrc` file with content `24.21.0`; `package.json engines.node = "24.21.0"`
- **Verification**: Scripts execute `node --version` and assert exact match via Jest
- **Rationale**: [spec.md](../spec.md) A-01 explicitly requires this exact version for research scripts compatibility
- **Alternatives considered**: 
  - `.tool-versions` packageManager field (rejected: project uses standard .nvmrc convention)
  - Version ranges with `engines.node = ">=24"`, `<=24"` (rejected: spec requires exact match)

## Module Execution Model

### Decision: Native ES modules via `package.json type: "module"`
- **Implementation**: `package.json` sets `"type": "module"`; entry scripts use `node script-name.js`
- **Rationale**: [spec.md](../spec.md) FR-003/FR-004 require native ES module execution without build step; `type: "module"` is Node.js native capability
- **Alternatives considered**:
  - TypeScript compilation (rejected: adds unnecessary build complexity for documentation-only feature)
  - Babel transpilation in production (rejected: redundant when Node.js supports native ESM)

## Test Framework Configuration

### Decision: Jest with `@babel/core` + `@babel/preset-env` (babel-jest transformation)
- **Implementation**: Root `jest.config.cjs` configures babel-jest transformation; root `babel.config.cjs` defines presets
- **Rationale**: [spec.md](../spec.md) FR-006/FR-007 explicitly require Jest with ES module import support; jest + babel-jest is industry standard
- **Design decision**: Use root configuration files (not `.jestrc.json`) to avoid deprecated patterns and `allowCoreModules` flag
- **Alternatives considered**:
  - Mocha/Vitest (rejected: no explicit preference in spec; jest chosen per constitution Section VI testing guidance)
  - No test framework (rejected: violates FR requirements for verification capability)

## Code Quality Standards

### Decision: ESLint + Prettier as separate tools, non-mutating by default
- **Implementation**: Root `.eslintrc.json` or `eslint.config.mjs` extends project rules; root `.prettierrc.json` applies formatting rules; npm scripts use non-mutating flags
- **Rationale**: [spec.md](../spec.md) FR-011/FR-012 specify distinct quality/formatting tools; constitution Section VII requires bounded, non-destructive operations
- **Alternatives considered**:
  - Single lint+format tool (rejected: violates separation of concerns in spec)
  - Auto-formatting on save (rejected: violates FR-011 non-mutating requirement)

## File Encoding and Language

### Decision: UTF-8 encoding; English documentation/code identifiers
- **Implementation**: All text files use UTF-8; code identifiers follow camelCase/kebab-case conventions
- **Rationale**: [spec.md](../spec.md) NFR-001 + Constitution Section VIII explicitly require consistent repository language
- **Alternatives considered**:
  - Platform-native encoding (rejected: violates standardization requirement)
  - Code comments in other languages (rejected: violates consistency principle)

## Documentation References

### Decision: Link to official documentation for configuration decisions
- **Implementation**: All configuration choices reference official [Jest](https://jestjs.io/), [Babel](https://babeljs.io/), [ESLint](https://eslint.org/), [Prettier](https://prettier.io/) documentation
- **Rationale**: Ensures configuration decisions are externally verified and maintainable; [docs/decisions.md](../../docs/decisions.md) documents specific version choices
- **Links documented**:
  - Jest: https://jestjs.io/ → "Configuration" section for babel integration
  - Babel: https://babeljs.io/ → "@babel/preset-env" documentation for ES to CommonJS
  - ESLint: https://eslint.org/ → "Flat Configuration" for modern config format
  - Prettier: https://prettier.io/ → "Configuration Options" for formatting rules

### Decision: Separate accepted project choices from externally verified findings
- **Implementation**: [docs/decisions.md](../../docs/decisions.md) contains explicitly selected and pinned dependency versions; this research document links to official docs
- **Rationale**: Prevents conflating project decisions (what we chose) with external verification (what the docs say)

## Verification Strategy

### Decision: Offline unit tests with synthetic fixtures
- **Implementation**: `scripts/__tests__/verify-setup.test.js` tests actual ES module execution behavior via Jest; no live service probes
- **Rationale**: Constitution Section VI + spec.md success criteria require deterministic, offline-capable verification
- **Alternatives considered**:
  - Integration tests against Node.js registry (rejected: violates offline requirement)
  - Configuration-only tests (rejected: fails success criterion C-6 requiring actual behavior verification)

## External Documentation References

All configuration decisions link to official documentation:

| Tool | Documentation Source | Relevant Section |
|------|---------------------|------------------|
| Jest | https://jestjs.io/ → docs/configuring-jest/configuration.md | babel integration, transform option |
| Babel | https://babeljs.io/ → plugins/babel-preset-env/README.md | ES to CommonJS transformation |
| ESLint | https://eslint.org/ → guides/configure.html | Flat configuration format |
| Prettier | https://prettier.io/ → docs/configuration/options | Formatting rules (indentation, semicolons, quotes) |
| npm | https://docs.npmjs.com/cli/v10/using-npm/ci | package-lock.json generation from package.json |

## Implementation Checklist

After Phase 0 research, the following items have been validated and can proceed to implementation:

| # | Item | Status | Notes | Documentation Reference |
|---|------|--------|-------|------------------------|
| 1 | Node.js version management (.nvmrc + package.json engines) | ✅ Validated | Exact version enforcement clear | [spec.md](../spec.md) A-01 |
| 2 | Native ES module execution (type: "module") | ✅ Validated | No build step required | [spec.md](../spec.md) FR-003/FR-004 |
| 3 | Jest configuration (root jest.config.cjs + babel.config.cjs) | ✅ Validated | ESM support explicitly needed | https://jestjs.io/docs/configuration |
| 4 | ESLint and Prettier configuration (root config files) | ✅ Validated | Non-mutating checks documented | https://eslint.org/; https://prettier.io/ |
| 5 | UTF-8 encoding and English language | ✅ Validated | Project-wide standard | [spec.md](../spec.md) NFR-001 |
| 6 | Offline unit test verification | ✅ Validated | Deterministic testing approach clear | Constitution Section VI |

## Notes on External Verification

This document does not claim runtime compatibility has been tested. All external tool versions are documented in [docs/decisions.md](../../docs/decisions.md) and selected based on:

1. Official documentation support for the feature requirements
2. Compatibility with Node.js 24.21.0 (as of official release notes)
3. Project constitution principles (deterministic, offline-capable verification)

No runtime compatibility testing has been performed. These tools are selected for their documented capabilities and community adoption. The implementation phase will validate actual tool behavior through unit tests.

---

*Generated by speckit-plan Phase 0: 2026-10-19*
