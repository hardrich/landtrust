# Tasks: E0 Research Development Environment Setup

**Feature**: 001 - Setup Research Environment  
**Plan**: [plan.md](./plan.md) | [spec.md](./spec.md)  
**Status**: In progress - T003 complete, remaining tasks incomplete

| Task | Files Created/Modified | Dependencies | Status |
|------|------------------------|--------------|-------|
| T001 | `.nvmrc` | None | [X] Complete |
| T002 | `package.json` | T001 | [X] Complete |
| T003 | `package-lock.json` | T001, T002 | [X] Complete |
| T004 | `jest.config.cjs` | T001, T002 |
| T005 | `babel.config.cjs` | T001, T002 |
| T006 | `eslint.config.mjs` | T001, T002, T004 |
| T007 | `.prettierrc.json`, `.prettierignore` | T001, T002 |
| T008 | `.gitignore` | T001, T002, T008 (existing rules preserved) |
| T009 | `package.json` (scripts section update) | T001, T002, T004, T006, T007 |
| T010 | `scripts/offline-check.js` | T001, T002 |
| T011 | `scripts/sample-probe.js` | T001, T002, T010 |
| T012 | Verification of install/lockfile behavior | T001, T002, T003 |
| T013 | `scripts/__tests__/offline-check.test.js` | T003, T004, T005, T010, T011 |
| T014 | Disposable copy verification (lint failure) | T006, T009 |
| T015 | Disposable copy verification (format failure) | T007, T009 |
| T016 | `docs/development.md`, `docs/testing.md`, `docs/decisions.md` | T001-T013, T009 |
| T017 | Final Windows acceptance verification and documentation | T001-T016 |

---

## Phase 1: Project Setup (Repository Initialization)

### Task T001
- [X] T001 Create version management file with Node.js 24.21.0 specification at `.nvmrc` in repository root

**Status**: Complete  
**Verification**: `.nvmrc` contains `24.21.0`; `node --version` outputs `v24.21.0`

**Dependencies**: None  
**Acceptance Criteria**: `.nvmrc` contains exact version string "24.21.0"; `node --version` output shows v24.21.0 after environment switch  

---

## Phase 2: Package and Dependency Setup (Installation Verification)

### Task T002
- [X] T002 Create private ESM package baseline at `package.json` in repository root

**Dependencies**: T001  
**Verification**: `package.json` contains `"name": "landtrust"`, `"private": true`, `"type": "module"`, `"engines.node": "24.21.0"`; no dependencies, placeholder versions, or npm scripts (dependency selection belongs to T003)

### Task T003
- [X] T003 Generate package-lock.json via npm install after exact tool version selection and babel-jest dependency installation

**Dependencies**: T001, T002  
**Acceptance Criteria**: Exact package versions: jest@30.5.2, babel-jest@30.5.2, @babel/core@8.0.7, @babel/preset-env@8.0.7, eslint@10.13.0, prettier@3.9.10 installed via `npm.cmd install --save-dev` with `--save-exact`; `packageManager: "npm@11.19.0"` recorded in package.json after installation; complete `package-lock.json` generated and verified unchanged by `npm.cmd ci`; `/node_modules/` added to `.gitignore`; actual npm registry versions confirmed before installation using `npm view ${package}@latest version`  
**Verification**:
- Node.js: v24.21.0; npm: 11.19.0.
- .nvmrc contains 24.21.0 followed by LF (8 bytes).
- Exact direct dependency versions match package-lock.json.
- Richard executed npm.cmd ci: exit code 0.
- Full SHA-256 comparisons: package.json unchanged = True;
  package-lock.json unchanged = True.
- No unit tests have run.
---

## Phase 3: Test Infrastructure Configuration

### Task T004

- [X] T004 Create root Jest configuration at `jest.config.cjs` with Node test environment, .test.js discovery, and babel-jest transformation.

**Dependencies**: T001, T002, T003

**Acceptance Criteria**:
- Configuration uses CommonJS `module.exports`.
- `testEnvironment` is set to `'node'`.
- `testMatch` targets `scripts/__tests__/**/*.test.js`.
- JavaScript source and test modules are transformed through `babel-jest` when loaded by Jest.
- `passWithNoTests` is not enabled.

**Verification**:
- Richard executed `node --check jest.config.cjs`: exit code 0.
- Richard executed `node node_modules/jest/bin/jest.js --showConfig`: exit code 0.
- Jest 30.5.2 resolved the Node test environment, expected testMatch pattern, and babel-jest transform.
- No unit tests were executed. Native ESM execution remains pending.

### Task T005

- [X] T005 Create root Babel configuration at `babel.config.cjs` with preset-env targeting Node.js 24.21.0 and CommonJS transformation for Jest.

**Dependencies**: T001, T002, T003

**Acceptance Criteria**:
- Configuration uses CommonJS `module.exports`.
- `@babel/preset-env` options include `targets: { node: '24.21.0' }` and `modules: 'commonjs'`.
- Babel transforms source and test modules during Jest execution; native scripts run without Babel.

**Verification**:
- Richard executed `node --check babel.config.cjs`: exit code 0.
- Richard invoked Babel's `transformSync` API through `node --input-type=module`, loading `./babel.config.cjs`.
- Input `export const value = 1;` produced CommonJS output containing `exports.value`.
- The transformation assertion completed with exit code 0.
- This confirms configuration loading and module transformation. No unit tests or native script verification were executed.

---

## Phase 4: Code Quality and Formatting Configuration

### Task T006

- [ ] T006 Create root ESLint flat configuration file at `eslint.config.mjs` with code-quality rules, Node globals for scripts/config, scoped test globals, and ignore patterns

**Dependencies**: T001, T002, T004  
**Acceptance Criteria**:
- Flat configuration using ESM `export default` at `eslint.config.mjs`
- Code-quality rules apply to research `.js` files (e.g., `scripts/*.js`) and root configuration files (`eslint.config.mjs`, `jest.config.cjs`, `babel.config.cjs`)
- ESLint flat config uses **only** Node globals for scripts/config paths; no CommonJS-only globals
- ESLint flat config **excludes** CommonJS globals from ESM file patterns: `{ module: true, require: true }` never added to `languageOptions.globals` for `scripts/**/*.js` pattern
- Jest globals (`describe`, `expect`, `it`, `test`, `beforeAll`, `afterAll`, `beforeEach`, `afterEach`) exist in exactly one configuration block scoped to `files: ['scripts/__tests__/**/*.test.js']`; all other paths receive no Jest globals
- ESLint ignore patterns exclude generated files, evidence directories, dependencies, and vendored assets (see `.eslintignore` or inline `ignoredPaths`/`ignores`)
- Configuration loads successfully via `node --input-type=module -e "import('./eslint.config.mjs')..."` with exit code 0
- ESLint runs on config files without errors: `npx eslint --no-config-lookup -c ./eslint.config.mjs eslint.config.mjs jest.config.cjs babel.config.cjs` with exit code 0
- Valid ESM passes linting in scripts/config scope
- Undefined identifiers (`foo`) fail linting outside `scripts/__tests__/**/*.test.js`
- Jest globals pass linting under `scripts/__tests__/**/*.test.js` (exit code 0 for valid globals, but unused-vars applies separately)
- Same Jest globals **fail** when used in non-test paths (e.g., `scripts/*.js`) with no-undef rule
- No temporary verification files remain in repository (`eslint-verify-test.js`, `eslint-verify.ejs`, `test-undefined.js`)

**Verification**:
```powershell
cd e:\DOCUMENTOS\github\landtrust
# Verify config loads
node --input-type=module -e "import('./eslint.config.mjs').then(() => exit(0)).catch(e => { exit(1) })"  # Expected: 0 (config OK)

# Valid ESLint on allowed files
npx eslint --no-config-lookup -c ./eslint.config.mjs eslint.config.mjs jest.config.cjs babel.config.cjs  # Expected: 0 (all pass)

# Valid ESM passes in scripts/config scope (exit code 0)
echo "export const x = 1;" > /tmp/test.js && npx eslint --no-config-lookup -c ./eslint.config.mjs /tmp/test.js  # Expected: 0 (valid ESM, no undefined vars)

# Undefined identifiers fail outside test paths (exit code 1)
npx eslint --no-config-lookup -c ./eslint.config.mjs scripts/test-undefined.js  # Expected: 1 ('foo' is not defined)

# Jest globals pass in test files only (exit code 0 for no-undef; unused-vars separate)
npx eslint --no-config-lookup -c ./eslint.config.mjs scripts/__tests__/eslint-verify-test.js  # Expected: 0 (describe/expect/it recognized, no no-undef errors on Jest globals)

# Same Jest globals fail outside test scope (exit code 1)
echo "describe('test');" > /tmp/test-jest-outside.js && npx eslint --no-config-lookup -c ./eslint.config.mjs /tmp/test-jest-outside.js  # Expected: 1 ('describe' is not defined)

# Verify no temporary files remain
ls scripts/__tests__/eslint-verify-test.js; ls scripts/__tests__/eslint-verify.ejs; ls scripts/test-undefined.js  # Expected: No files found (all removed)
```

**Current Status**: Not started  

### Task T007
- [ ] T007 Create root Prettier configuration at `.prettierrc.json` with two-space indentation, semicolons, single quotes, trailing commas, LF line endings, and .prettierignore with bounded scope

**Dependencies**: T001, T002  
**Acceptance Criteria**: `.prettierrc.json` sets options: { "tabWidth": 2, "semi": true, "singleQuote": true, "trailingComma": "es5", "endOfLine": "lf" }; `.prettierignore` excludes evidence/local/ and other unnecessary files; compatible with ESLint (no duplicate rules)  

### Task T008
- [ ] T008 Update root gitignore to ignore node_modules, .nyc_output, coverage/, and evidence/local/ while preserving existing unrelated rules and evidence/reviewed/ files

**Dependencies**: T001, T002  
**Acceptance Criteria**: `.gitignore` excludes `node_modules`, `.nyc_output`, `.cache`, `coverage/`, and `evidence/local/`; preserves all existing unrelated repository rules; does not hide evidence/reviewed/ or sample data files  

---

## Phase 5: npm Scripts Configuration (Windows PowerShell Compatibility)

### Task T009
- [ ] T009 Create npm scripts in package.json for test, lint, format:check, format alias, and verify-offline with Windows cmd.exe compatibility (npm.cmd convention)

**Dependencies**: T001, T002, T004, T006, T007  
**Acceptance Criteria**: `test` script runs Jest deterministically; `lint` script runs ESLint non-mutating check (--fix disabled); `format:check` script runs Prettier --check; `format` is alias for format:check; `verify-offline` executes node scripts/sample-probe.js directly  

---

## Phase 6: Native ESM Scripts (Offline Module and Probe)

### Task T010
- [ ] T010 Create offline verification module at `scripts/offline-check.js` with async validation function using controlled input and injected dependency for Jest transformation testing

**Dependencies**: T001, T002  
**Acceptance Criteria**: scripts/offline-check.js uses native ES6 import/export syntax; contains pure asynchronous validation function (no live service calls); accepts controlled mock data as parameter  

### Task T011
- [ ] T011 Create sample ESM probe at `scripts/sample-probe.js` that imports offline-check module and runs synthetic verification locally

**Dependencies**: T001, T002, T010  
**Acceptance Criteria**: scripts/sample-probe.js uses native ES6 import from ./offline-check.js; provides synthetic local input data; executes via `node scripts/sample-probe.js` without build step or transpilation; output clearly labeled as synthetic (not real source query)  

---

## Phase 7: Installation Verification (Non-Jest, Real npm ci Test)

### Task T012
- [ ] T012 Verify npm ci installation behavior including success with matching lockfile, unchanged manifests after reinstall, and nonzero exit on missing/mismatched lockfile in disposable copies

**Dependencies**: T001, T002, T003  
**Acceptance Criteria**: `npm.cmd ci` succeeds with zero exit code when package-lock.json matches package.json; second `npm.cmd ci` leaves both files unchanged (git diff shows no changes); testing missing/mismatched lockfile failures requires disposable copy (clone or temp dir); npm ci exits nonzero and reports error  

---

## Phase 8: Unit Tests with Jest Transformation (ESM Behavior)

### Task T013
- [ ] T013 Create Jest unit tests at `scripts/__tests__/offline-check.test.js` covering validation success, invalid input handling, and rejected async dependency; separately verify sample-probe.js directly via Node CLI

**Dependencies**: T001, T002, T003, T004, T005, T009, T010, T011    
**Acceptance Criteria**: scripts/__tests__/offline-check.test.js contains tests for: valid controlled input passes; invalid input returns appropriate error/rejection; rejected async dependency fails as expected; `npm.cmd test` executes successfully with zero exit code (Jest transforms ES modules); sample-probe.js run directly via `node scripts/sample-probe.js` verifies native ESM execution exists and Jest success does not prove native ESM behavior  

---

## Phase 9: Negative Quality-Check Verification (Disposable Copies)

### Task T014
- [ ] T014 Create isolated disposable copy of repository with intentional ESLint violations to verify lint exits nonzero; original maintained files remain unmodified

**Dependencies**: T006, T009  
**Acceptance Criteria**: Clone or temp directory created from git; intentional ESLint pattern violation added; `npm.cmd run lint` returns nonzero (exit code 1 or similar); original repository remains unchanged with zero violations  

### Task T015
- [ ] T015 Create isolated disposable copy of repository with intentional formatting errors to verify Prettier exits with code 1; original maintained files remain unmodified

**Dependencies**: T007, T009  
**Acceptance Criteria**: Clone or temp directory created from git; intentional formatting error added (wrong indentation, semicolon missing); `npm.cmd run format:check` returns exit code 1; original repository remains unchanged  

---

## Phase 10: Cross-Cutting Configuration Documentation

### Task T016
- [ ] T016 Update docs/development.md with actual selected tool versions and commands; update docs/testing.md with Jest verification patterns; update docs/decisions.md with installed package information

**Dependencies**: T001-T013, T009  
**Acceptance Criteria**: `docs/development.md` records exact npm/Jest/Babel/ESLint/Prettier versions and npm.cmd conventions used; `docs/testing.md` documents Jest verification patterns, babel-jest transforms, test data location; `docs/decisions.md` records selected dependency versions and version selection criteria  

---

## Phase 11: Final Windows Acceptance Verification

### Task T017
- [ ] T017 Perform final acceptance verification on Windows PowerShell including evidence ignore checks (git check-ignore), diff review, and recorded documentation of actual outcomes and limitations

**Dependencies**: T001-T016  
**Acceptance Criteria**: `git check-ignore evidence/local/setup-check.json` returns 0 (ignored); `git check-ignore evidence/reviewed/setup-check.json` returns 1 (not ignored); `git diff --check` exits zero for tracked working changes; documentation records actual OS/PowerShell, Node/npm versions, command exit codes, and observed limitations  

---

*Last updated: 2026-10-20*  