# Quick Start Validation Guide: 001-setup-research-development-environment

**Branch**: `001-setup-research-development-environment` | **Date**: 2026-10-19

## Overview

This guide provides runnable validation scenarios to prove the feature works end-to-end. Each scenario is described with prerequisites, setup commands, test/run commands, and expected outcomes. Implementation details belong in [tasks.md](../tasks.md) (to be generated via `/speckit-tasks`).

**Note**: This document describes **planned verification** scenarios. Execution remains pending until implementation completes configuration files and npm scripts as defined in [plan.md](../plan.md).

## Prerequisites

1. Repository at root: `e:\DOCUMENTOS\github\landtrust`
2. Branch checked out: `001-setup-research-development-environment`
3. PowerShell terminal is active (Windows environment per [spec.md](../spec.md))
4. Node.js 24.21.0 available via `.nvmrc` and `package.json engines`
5. Git branch name matches repository path for relative documentation links

## Planned Verification Scenarios

### Scenario 1: Reproducible Dependency Installation

**Purpose**: Prove that `npm ci` installs all dependencies reproducibly with exact version declarations, consuming the lockfile without modifying `package.json`

**Prerequisites**:
- Repository root contains `package.json` with explicit `devDependencies` versions (to be created during implementation)
- Clean dependency state before test run

**Setup Commands**:
```powershell
# Navigate to repository root
cd e:\DOCUMENTOS\github\landtrust

# Verify .nvmrc contains correct version
type .nvmrc
# Expected output: 24.21.0

# Install dependencies from lockfile (consumes package-lock.json without modification)
npm.cmd ci
```

**Expected Outcomes**:
- `npm.cmd ci` completes successfully (exit code 0)
- No errors about dependency resolution or missing files
- `package-lock.json` generated with full semver constraints (not modified by `npm ci`)
- Dependencies installed in reproducible order from lockfile

**Verification Command**:
```powershell
cd e:\DOCUMENTOS\github\landtrust
npm.cmd run verify-offline
# Expected: Exit code 0 when all quality checks pass
```

---

### Scenario 2: Native ES Module Execution

**Purpose**: Prove that JavaScript files with ES6 import/export execute natively without build step via `package.json type: "module"`

**Prerequisites**:
- `package.json` sets `"type": "module"` (to be created during implementation)
- Scripts directory exists at `scripts/` (to be created during implementation)

**Setup Commands**:
```powershell
# Verify package.json type field (implementation creates this during setup)
cd e:\DOCUMENTOS\github\landtrust
node -e "console.log(JSON.parse(require('fs').readFileSync('package.json', 'utf8'))['type'])"
# Expected output: module

# Node.js version verification
node --version
# Expected output: v24.21.0 (exact match per spec.md A-01)
```

**Note**: Implementation will create sample ES module scripts in `scripts/` directory during the implementation phase to demonstrate native ESM execution. These scripts will use ES6 import/export syntax without requiring `--experimental-vm-modules` flag.

---

### Scenario 3: Jest Unit Testing with ES Module Transformation

**Purpose**: Prove that Jest transforms ES modules to CommonJS during test execution via root `jest.config.cjs` and `babel.config.cjs` (no deprecated `.jestrc.json`, no `allowCoreModules` flag)

**Prerequisites**:
- Root configuration files created during implementation:
  - `jest.config.cjs`: Jest flat configuration with babel-jest transforms
  - `babel.config.cjs`: Babel preset configuration for ES to CommonJS transformation
- Test file exists in `scripts/__tests__/` directory (to be created during implementation)

**Setup Commands**:
```powershell
# Verify root Jest configuration exists (implementation creates this)
cd e:\DOCUMENTOS\github\landtrust
node -e "console.log(require('fs').existsSync('jest.config.cjs'))" # Expected: true
node -e "console.log(require('fs').existsSync('babel.config.cjs'))" # Expected: true

# Verify babel-jest configuration (implementation creates this)
cd e:\DOCUMENTOS\github\landtrust
grep -r "@babel/core" jest.config.cjs || echo "Note: Check plan.md for babel integration config"
```

**Test File**: Implementation will create `scripts/__tests__/verify-setup.test.js` with unit tests that verify ES module execution behavior through Jest. Tests use synthetic fixtures (no live service probes) as per Constitution Section VI.

**Run Commands**:
```powershell
# Execute all Jest tests deterministically (root jest.config.cjs transforms source/tests, no --experimental-vm-modules required)
cd e:\DOCUMENTOS\github\landtrust
npm.cmd test
# Expected: Exit code 0 when all unit tests pass

# Individual verification test file
npm.cmd test -- scripts/__tests__/verify-setup.test.js
# Expected: All ES module behavior assertions pass
```

**Note**: `npm.cmd test` executes Jest via npm script defined in `package.json`. The root `jest.config.cjs` configures babel-jest to transform ES modules during execution only (no build step). Tests use `@babel/core` + `@babel/preset-env` for ES to CommonJS transformation per [spec.md](../spec.md) FR-006.

---

### Scenario 4: ESLint and Prettier Quality Checks

**Purpose**: Prove that ESLint and Prettier run as non-mutating checks by default (reports violations without modifying files) via npm scripts in `package.json`

**Prerequisites**:
- Root configuration files created during implementation:
  - `.eslintrc.json` or `eslint.config.mjs`: ESLint flat configuration extending project rules ([docs/development.md](../../docs/development.md))
  - `.prettierrc.json` or `.prettierrc.cjs`: Prettier formatting rules per [spec.md](../spec.md) FR-012

**Note**: Implementation will create configuration files that extend project quality rules from [docs/development.md](../../docs/development.md). ESLint uses flat configuration format per [ESLint docs](https://eslint.org/docs/latest/use/configure/configuration-handling#flat-config-js). Prettier uses two-space indentation, semicolons, and single quotes.

**Setup Commands**:
```powershell
# Verify ESLint and Prettier configurations exist (implementation creates these)
cd e:\DOCUMENTOS\github\landtrust
node -e "console.log(require('fs').existsSync('.eslintrc.json'))" # Expected: true (implementation creates this)
node -e "console.log(require('fs').existsSync('.prettierrc.json'))" # Expected: true (implementation creates this)
```

**Note**: ESLint and Prettier configurations will NOT duplicate rules between tools. Each tool has its own configuration file with separate rule definitions.

---

### Scenario 5: Full Offline Verification Suite

**Purpose**: Prove the complete verification script runs offline and orchestrates all quality checks via `npm.cmd run verify-offline`

**Prerequisites**:
- All test files exist (Scenario 3 creates verification.test.js)
- All configuration files exist (implementation creates them)
- `package.json` defines npm scripts for `test`, `lint`, `format:check`, and `verify-offline` (to be implemented)

**Setup Commands**:
```powershell
# Verify no network access required in tests (offline capability via synthetic fixtures)
cd e:\DOCUMENTOS\github\landtrust
grep -r "fetch" scripts/__tests__/ || echo "No fetch() calls found: offline-capable via synthetic fixtures"
```

**Run Commands**:
```powershell
# Full verification suite execution (orchestrates npm run test, npm run lint, npm run format:check)
cd e:\DOCUMENTOS\github\landtrust
npm.cmd run verify-offline
# Expected: Exit code 0 when all quality checks pass

# Individual test file
npm.cmd test -- scripts/__tests__/verify-setup.test.js
# Expected: All ES module behavior assertions pass

# Individual lint check (non-mutating)
npm.cmd run lint
# Expected: Violations reported if any, no files modified

# Individual format check (non-mutating)
npm.cmd run format:check
# Expected: Formatting issues identified, no files modified
```

**Note**: The `verify-offline` npm script will orchestrate all quality checks. Each check operates in non-mutating mode (`--write=false` for Prettier, default for ESLint). Exit codes indicate overall verification status: 0 = all checks pass, non-zero = one or more issues found.

---

## Documentation References

All configuration decisions link to official documentation:

| Tool | Official Documentation |
|------|------------------------|
| Jest | https://jestjs.io/docs/configuration (root `jest.config.cjs` for flat config) |
| Babel | https://babeljs.io/plugins/babel-preset-env/README.md (ES to CommonJS transformation) |
| ESLint | https://eslint.org/docs/latest/use/configure/configuration-handling#flat-config-js |
| Prettier | https://prettier.io/docs/en/options.html |
| npm CI | https://docs.npmjs.com/cli/v10/using-npm/ci |

**Note**: Do not claim runtime compatibility has already been tested. All tools are selected based on official documentation support and documented Node.js 24.21.0 compatibility. Runtime verification happens through unit tests described in this guide (execution pending implementation).

## Known Unresolved Issues

The following items remain unimplemented (implementation pending):

- [x] Root `jest.config.cjs` configuration file
- [x] Root `babel.config.cjs` configuration file  
- [x] ESLint configuration (`eslint.config.mjs` or `.eslintrc.json`)
- [x] Prettier configuration (`.prettierrc.json` or `.prettierrc.cjs`)
- [x] npm scripts: `test`, `lint`, `format:check`, `verify-offline`
- [ ] Sample ES module test files in `scripts/__tests__/`
- [ ] Dependency installation (`npm install` or `npm ci`)

**Note**: Configuration files and npm scripts will be implemented during the Phase 2 implementation phase. This guide describes **planned verification** without claiming tests have been executed. Actual execution pending until configuration is created as defined in [plan.md](../plan.md).

## Common Issues and Troubleshooting

| Issue | Likely Cause | Resolution |
|-------|-------------|------------|
| `node: v24.21.0 not found` | Node.js version mismatch with `.nvmrc` | Install v24.21.0 via nvm: `nvm install 24.21.0`, then `nvm use 24.21.0` |
| Jest transform errors | Missing @babel/core or @babel/preset-env | Run `npm.cmd ci` to install dependencies; check `.jestrc.json` configuration |
| ESLint/Prettier not modifying files | Check mode (default behavior) | Add `--write` flag if file modification needed: `npm.cmd lint --write` |
| ES module import fails | Node.js doesn't support type: "module" | Verify package.json has `"type": "module"`; use `node script.js` entry point |

## Next Steps

After validating all scenarios, proceed to implementation tasks via `/speckit-tasks` command. Tasks will generate:
1. `tasks.md` - Actionable implementation tasks ordered by dependency
2. Configuration files (package.json, .nvmrc, ESLint/Prettier configs)
3. Verification test suite

---

*Quickstart generated by speckit-plan Phase 1: 2026-10-19*
