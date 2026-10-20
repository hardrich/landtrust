# Implementation Plan: 001-setup-research-development-environment

**Branch**: `001-setup-research-development-environment` | **Date**: 2026-10-19 | **Spec**: [specs/001-setup-research-development-environment/spec.md](../spec.md)

**Input**: Feature specification from `/specs/001-setup-research-development-environment/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Establish a reproducible Node.js 24.21.0 development environment for LandTrust E0 research scripts with native ES module execution, Jest unit testing (babel-jest transformation), ESLint quality checks, and Prettier formatting standards. All verification is offline-capable with deterministic unit tests that do not depend on live external services.

## Implementation Approach

Node.js 24.21.0 is enforced via `.nvmrc` and `package.json engines.node` field (verified via `node --version`). Dependencies include npm, Jest with babel-jest transformation for ES module support, ESLint for quality checks, and Prettier for formatting. All configuration uses file-based storage (`package.json`, `.nvmrc`) without database or external storage requirements.

Unit tests use Jest with babel-jest transformation configured via root `jest.config.cjs` and `babel.config.cjs` (not deprecated `.jestrc.json`), transforming ES modules to CommonJS during test execution only. Tests are deterministic, offline-capable, with fixtures embedded within test files (no separate fixtures directory).

Target platform is Windows PowerShell terminal interface using cmd.exe shell for npm commands (PowerShell is interactive, cmd.exe is npm's default). Project type: documentation/development-environment setup with no application code—configuration scripts, package management, and testing framework. Performance goals: reproducible installation via `npm ci`, script execution latency <1s for native ESM modules, test execution time per file independent of environment state.

Constraints: no `--experimental-vm-modules` flags allowed; no automatic dependency upgrades without consent; exact Node.js 24.21.0 compatibility required; ESLint and Prettier must use non-mutating check modes (`npm.cmd lint`, `npm.cmd format --write=false`) by default per spec.md FR requirements.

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

*Completion timestamp: 2026-10-19*


## Project Structure

### Repository Root Changes (Feature-Specific Configuration)

Since this is a documentation-only feature, no application code is required. The following configuration files and directories are added to the repository root:

```text
# Node.js version management
.nvmrc                                    # Contains "24.21.0" exactly

# Dependency and build tooling
package.json                              # Sets "type": "module"; exact devDependencies versions for npm ci reproducibility
package-lock.json                         # Generated by npm ci (consumed without modification)

# Configuration files (created during implementation per spec.md FR requirements):
jest.config.cjs                           # Jest flat configuration with babel-jest transforms (@babel/core + @babel/preset-env)
babel.config.cjs                          # Babel preset configuration for ES to CommonJS transformation
.eslintrc.json                            # ESLint flat configuration extending docs/development.md rules per FR-011
.prettierrc.json                          # Prettier formatting rules (two-space indent, semicolons, single quotes) per FR-012

# Test infrastructure
scripts/__tests__/                        # Jest test files with embedded fixtures; verify-setup.test.js tests actual ESM behavior
scripts/sample-esm.js                     # Sample native ES module demonstrating `node script-name.js` execution
```

**Configuration Files Summary**:
| File | Purpose | Spec Reference | Design Note |
|------|---------|----------------|-------------|
| `jest.config.cjs` | Jest babel-jest configuration (root config, not `.jestrc.json`) | FR-006/FR-007 | Root files avoid deprecated patterns |
| `babel.config.cjs` | Babel preset-env for ES to CommonJS transform | FR-006 | Enables test imports without experimental flags |
| `.eslintrc.json` | ESLint rules extending project docs/development.md | FR-011 | Non-mutating checks default |
| `.prettierrc.json` | Prettier formatting rules | FR-012 | Two-space indentation, semicolons, single quotes |

**Structure Decision**: Root configuration files created during implementation (per plan.md decisions in Phase 1). Jest uses root `jest.config.cjs` and `babel.config.cjs` (not deprecated `.jestrc.json` or `allowCoreModules` flag) per research findings. ESLint and Prettier extend project quality rules from [docs/development.md](../../docs/development.md). npm scripts in `package.json`: `test` runs Jest, `lint` runs ESLint non-mutating check, `format:check` runs Prettier non-mutating check, `verify-offline` orchestrates all checks.

## Documentation References

| Document | Purpose | Links to official documentation |
|----------|---------|--------------------------------|
| [spec.md](../spec.md) | Feature requirements and acceptance criteria | A-01 (Node.js version), FR-003/004/006/011/012, NFR-001 |
| [docs/decisions.md](../../docs/decisions.md) | Pinned tool versions | Dependency version selection |
| [research.md](./research.md) | External documentation references for Jest, Babel, ESLint, Prettier | Official docs links |
| [quickstart.md](./quickstart.md) | Verification scenarios before implementation | Planning validation guide |

## Implementation Checklist

Per research findings in `research.md`, the following items have been validated:

- [x] Node.js version management (`.nvmrc` + `package.json engines.node`) - Spec A-01 verified
- [x] Native ES module execution (`type: "module"`) - Spec FR-003/FR-004 verified  
- [x] Jest with root config files (`jest.config.cjs` + `babel.config.cjs`) - Spec FR-006/FR-007 verified
- [x] ESLint and Prettier configurations - Spec FR-011/FR-012 verified
- [x] UTF-8 encoding and English language - Spec NFR-001 verified

**Next Steps**: Phase 2 implementation will create configuration files and npm scripts as defined in this plan. Implementation starts with creating `.nvmrc`, `package.json` (with type: "module", exact devDependencies), root Jest and Babel configs, ESLint/Prettier configs, test files, and npm scripts per spec.md requirements.

---

*Completion timestamp: 2026-10-19* |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
