# Tasks: E0 Research Development Environment Setup

**Feature**: 001 - Setup Research Environment  
**Plan**: [plan.md](./plan.md) | [spec.md](./spec.md)  
|**Status**: In progress - T001-T016 complete; T017 complete.

| Task | Files Created/Modified | Dependencies | Status |
|------|------------------------|--------------|-------|
| T001 | `.nvmrc` | None | [X] Complete |
| T002 | `package.json` | T001 | [X] Complete |
| T003 | `package-lock.json` | T001, T002 | [X] Complete |
| T004 | `jest.config.cjs` | T001, T002 | [X] Complete |
| T005 | `babel.config.cjs` | T001, T002 | [X] Complete |
| T006 | `eslint.config.mjs` | T001, T002, T004 | [X] Complete |
| T007 | `.prettierrc.json`, `.prettierignore` | T001, T002 | [X] Complete |
| T008 | `.gitignore` | T001, T002, T008 (existing rules preserved) | [X] Complete |
| T009 | `package.json` (scripts section update) | T001, T002, T004, T006, T007 | [X] Complete |
| T010 | `scripts/offline-check.js` | T001, T002 | [X] Complete |
| T011 | `scripts/sample-probe.js` | T001, T002, T010 | [X] Complete |
| T012 | Verification of install/lockfile behavior | T001, T002, T003 | Pending |
| T013 | `scripts/__tests__/offline-check.test.js` | T003, T004, T005, T010, T011 | [X] Complete |
| T014 | Disposable copy verification (lint failure) | T006, T009 | Pending |
| T015 | Disposable copy verification (format failure) | T007, T009 | Pending |
| T016 | `docs/development.md`, `docs/testing.md`, `docs/decisions.md` | T001-T013, T009 | Pending |
| T017 | Final Windows acceptance verification and documentation | T001-T016 | Pending |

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

- [X] T006 Create root ESLint flat configuration file at `eslint.config.mjs` with code-quality rules, Node globals for scripts/config, scoped test globals, and ignore patterns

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
- Same Jest globals **fail** when used in non-test paths with `no-undef` rule
- No temporary verification files remain in repository

**Verification**: ESLint configuration checks (not Jest unit tests):
- Configuration syntax: exit 0.
- Root configuration lint: exit 0.
- Valid ESM: exit 0.
- Undefined identifier: exit 1, no-undef.
- Jest globals inside test scope: exit 0.
- Jest globals outside test scope: exit 1, no-undef.
- `require` in ESM: exit 1, no-undef.

---

### Task T007
- [X] T007 Create root Prettier configuration at `.prettierrc.json` with two-space indentation, semicolons, single quotes, trailing commas, LF line endings, and .prettierignore with bounded scope

**Dependencies**: T001, T002  
**Acceptance Criteria**: `.prettierrc.json` sets options: { "tabWidth": 2, "semi": true, "singleQuote": true, "trailingComma": "es5", "endOfLine": "lf" }; `.prettierignore` excludes evidence/local/ and other unnecessary files; compatible with ESLint (no duplicate rules)

**Verification**:
- Richard executed the checks in Windows PowerShell.
- Prettier resolved the expected configuration.
- Formatting preserved single quotes and semicolons; check returned true.
- Ignore patterns matched all expected exclusions and did not exclude
  scripts/check.js.
- Both configuration files have no BOM, use LF, and end with a newline.
- All three verification commands exited with code 0.
- These were Prettier configuration checks, not Jest unit tests.  

### Task T008
- [X] T008 Update root gitignore to ignore node_modules, .nyc_output, coverage/, and evidence/local/ while preserving existing unrelated rules and evidence/reviewed/ files

**Dependencies**: T001, T002  
**Acceptance Criteria**: `.gitignore` excludes `node_modules`, `.nyc_output`, `.cache`, `coverage/`, and `evidence/local/`; preserves all existing unrelated repository rules; does not hide evidence/reviewed/ or sample data files

**Verification**:
- Richard executed git check-ignore in Windows PowerShell.
- evidence/local/setup-check.json: exit code 0 (ignored).
- evidence/reviewed/setup-check.json: exit code 1 (not ignored).
- No evidence files were created.  

---

## Phase 5: npm Scripts Configuration (Windows PowerShell Compatibility)

### Task T009
- [X] T009 Create npm scripts in package.json for test, lint, format:check, format alias, and verify-offline with Windows cmd.exe compatibility (npm.cmd convention)

**Dependencies**: T001, T002, T004, T006, T007  
**Acceptance Criteria**: `test` script runs Jest deterministically; `lint` script runs ESLint non-mutating check (--fix disabled); `format:check` script runs Prettier --check; `format` is alias for format:check; `verify-offline` executes node scripts/sample-probe.js directly  
**Verification**:
- Richard executed the configured npm scripts in Windows PowerShell.
- npm.cmd run lint: exit code 0.
- npm.cmd run format:check: exit code 0.
- npm.cmd test: 12 tests passed; exit code 0.
- npm.cmd run verify-offline: expected synthetic success message;
  exit code 0.  

---

## Phase 6: Native ESM Scripts (Offline Module and Probe)

### Task T010
- [X] T010 Create offline verification module at `scripts/offline-check.js` with async validation function using controlled input and injected dependency for Jest transformation testing

**Dependencies**: T001, T002  
**Acceptance Criteria**: scripts/offline-check.js uses native ES6 import/export syntax; contains pure asynchronous validation function (no live service calls); accepts controlled mock data as parameter  
**Verification**:
- Jest tests cover trimmed input, result identity, input validation,
  dependency validation, validation order, and original rejection identity.
- The suite passed all 12 tests with exit code 0.
- Native execution through sample-probe.js also passed.  

### Task T011
- [X] T011 Create sample ESM probe at `scripts/sample-probe.js` that imports offline-check module and runs synthetic verification locally

**Dependencies**: T001, T002, T010  
**Acceptance Criteria**: scripts/sample-probe.js uses native ES6 import from ./offline-check.js; provides synthetic local input data; executes via `node scripts/sample-probe.js` without build step or transpilation; output clearly labeled as synthetic (not real source query)  
**Verification**:
- Richard executed node scripts/sample-probe.js: exit code 0.
- Richard executed npm.cmd run verify-offline: exit code 0.
- Both printed: Synthetic offline verification passed.
- Execution used native ESM and local synthetic data.  

---

## Phase 7: Installation Verification (Non-Jest, Real npm ci Test)

### Task T012
- [X] T012 Verify npm ci installation behavior including success with matching lockfile, unchanged manifests after reinstall, and nonzero exit on missing/mismatched lockfile in disposable copies

**Dependencies**: T001, T002, T003  
**Acceptance Criteria**: `npm.cmd ci` succeeds with zero exit code when package-lock.json matches package.json; second `npm.cmd ci` leaves both files unchanged (git diff shows no changes); testing missing/mismatched lockfile failures requires disposable copy (clone or temp dir); npm ci exits nonzero and reports error  
**Verification**
- Successful installation previously executed by Richard:
  npm ci exited with code 0; full SHA-256 comparisons confirmed
  package.json and package-lock.json remained unchanged.
- Missing-lockfile check executed by Richard in a disposable directory.
- npm ci --ignore-scripts --no-audit --no-fund exited with code 1.
- npm reported EUSAGE and explicitly required an existing
  package-lock.json or npm-shrinkwrap.json.
- Negative checks used --ignore-scripts to isolate lockfile validation.

---

## Phase 8: Unit Tests with Jest Transformation (ESM Behavior)

### Task T013
- [X] T013 Create Jest unit tests at `scripts/__tests__/offline-check.test.js` covering validation success, invalid input handling, and rejected async dependency; separately verify sample-probe.js directly via Node CLI

**Dependencies**: T001, T002, T003, T004, T005, T009, T010, T011    
**Acceptance Criteria**: scripts/__tests__/offline-check.test.js contains tests for: valid controlled input passes; invalid input returns appropriate error/rejection; rejected async dependency fails as expected; `npm.cmd test` executes successfully with zero exit code (Jest transforms ES modules); sample-probe.js run directly via `node scripts/sample-probe.js` verifies native ESM execution exists and Jest success does not prove native ESM behavior  
**Verification**:
- Richard executed npm.cmd test: 1 suite and 12 tests passed;
  exit code 0.
- ESLint on offline-check.test.js: exit code 0.
- Rejection assertions are awaited and check TypeError plus exact messages.
- No live services were queried.  

---

## Phase 9: Negative Quality-Check Verification (Disposable Copies)

### Task T014
- [X] T014 Create isolated disposable copy of repository with intentional ESLint violations to verify lint exits nonzero; original maintained files remain unmodified

**Dependencies**: T006, T009  
**Acceptance Criteria**: Clone or temp directory created from git; intentional ESLint pattern violation added; `npm.cmd run lint` returns nonzero (exit code 1 or similar); original repository remains unchanged with zero violations  
**Verification**
- Richard executed npm.cmd run lint in a disposable directory.
- scripts/invalid.js contained unknownIdentifier().
- ESLint reported 'unknownIdentifier' is not defined under no-undef.
- The command exited with code 1, as expected.
- The intentional violation was outside the maintained repository.  

### Task T015
- [X] T015 Create isolated disposable copy of repository with intentional formatting errors to verify Prettier exits with code 1; original maintained files remain unmodified

**Dependencies**: T007, T009  
**Acceptance Criteria**: Clone or temp directory created from git; intentional formatting error added (wrong indentation, semicolon missing); `npm.cmd run format:check` returns exit code 1; original repository remains unchanged  
**Verification**
- Richard executed npm.cmd run format:check in a disposable directory.
- Prettier reported formatting differences in scripts/invalid-format.js.
- The command exited with code 1, as expected.
- The file retained its original content after the check.
- The intentional formatting error was outside the maintained repository.  

---

## Phase 10: Cross-Cutting Configuration Documentation

### Task T016
- [X] T016 Update docs/development.md with actual selected tool versions and commands; update docs/testing.md with Jest verification patterns; update docs/decisions.md with installed package information

**Dependencies**: T001-T013, T009  
**Acceptance Criteria**: `docs/development.md` records exact npm/Jest/Babel/ESLint/Prettier versions and npm.cmd conventions used; `docs/testing.md` documents Jest verification patterns, babel-jest transforms, test data location; `docs/decisions.md` records selected dependency versions and version selection criteria  

**Verification**:
- development.md records installed versions, configuration, commands, Windows verification, and remaining limitations.
- testing.md records the Jest/Babel configuration, 12 passing tests, native ESM verification, and positive/negative setup checks.
- decisions.md records Babel 7.29.7 selection and verification while preserving existing decision IDs and product scope.
- The three documents were reviewed in GitHub.
- Documentation review does not constitute T017 final acceptance.
- Glob deprecation and unconfirmed audit notices remain recorded.  

---

## Phase 11: Final Windows Acceptance Verification

### Task T017
- [X] T017 Perform final acceptance verification on Windows PowerShell including evidence ignore checks (git check-ignore), diff review, and recorded documentation of actual outcomes and limitations

**Dependencies**: T001-T016  

**Verification**:
- Previously recorded Windows PowerShell checks: `npm.cmd ci` exited 0; `package.json` and `package-lock.json` remained unchanged.
- `npm.cmd ls --all` exited 0.
- Jest passed all 12 tests with exit code 0.
- Native offline verification, ESLint, and Prettier checks exited 0.
- `npm.cmd audit --json` exited 1 and reported 19 moderate affected package entries. These are not 19 independent vulnerabilities.
- Direct terminal output from `npm.cmd ls ... --all --json` confirmed the dependency path: `babel-jest@30.5.2` → `babel-plugin-istanbul@8.0.0` → `@istanbuljs/load-nyc-config@1.1.0` → `js-yaml@3.15.2` → `argparse@1.0.10` → `sprintf-js@1.0.3`.
- The installed `sprintf-js@1.0.3` is within the advisory's affected range of `<=1.1.3`.

**Accepted Limitation**:
- The vulnerability remains unresolved.
- Richard explicitly accepted deferring remediation for the current experimental research environment.
- `npm audit` remains nonzero and is not a passed security check.
- Closing T017 records environment acceptance with this limitation; it does not certify that dependencies are vulnerability-free.
- Production use requires a separate review of this finding.

**Acceptance Criteria**: `git check-ignore evidence/local/setup-check.json` returns 0 (ignored); `git check-ignore evidence/reviewed/setup-check.json` returns 1 (not ignored); `git diff --check` exits zero for tracked working changes; documentation records actual OS/PowerShell, Node/npm versions, command exit codes, and observed limitations  

---

**Status**: Complete - T001-T017 complete; unresolved vulnerability recorded and remediation deferred with Richard's acceptance.  

*Last updated: 2026-10-20*  