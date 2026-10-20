# Tasks: E0 Research Development Environment Setup

**Feature**: 001 - Setup Research Environment  
**Plan**: [plan.md](./plan.md) | [spec.md](./spec.md)  
**Status**: Not started - all tasks unchecked  

## Phase 1: Project Setup (Repository Initialization)

### Task T001
- [ ] T001 Create version management file with Node.js 24.21.0 specification at `.nvmrc` in repository root

**Dependencies**: None  
**Acceptance Criteria**: `node --version` output shows v24.21.0; `.nvmrc` contains exact version string "24.21.0"  

### Task T002
- [ ] T002 Create package.json with type module and engines specification at `package.json` in repository root

**Dependencies**: None  
**Acceptance Criteria**: `"type": "module"` field present; `"engines": {"node": "24.21.0"}` specified; direct dependencies without ranges (`^`, `~`) for devDependencies  

### Task T003
- [ ] T003 Generate reproducible lockfile via npm install after exact dependency selection at `package-lock.json`

**Dependencies**: T001, T002  
**Acceptance Criteria**: `npm.cmd ci` executes successfully with zero exit code; package-lock.json contains complete semver declarations for all direct dependencies (e.g., "24.21.0" not "^24.21.0")  

### Task T004
- [ ] T004 Create root Jest configuration file at `jest.config.cjs` with flat config, babel-jest transforms, and test environment settings

**Dependencies**: T001, T002  
**Acceptance Criteria**: Jest uses root jest.config.cjs (not .jestrc.json); babel-jest transform configured with @babel/core + @babel/preset-env; Node test environment explicitly set; JavaScript source files discovered from scripts/__tests__/  

### Task T005
- [ ] T005 Create root Babel configuration file at `babel.config.cjs` with preset-env targeting Node 24.21.0 and commonjs modules for test transformation

**Dependencies**: T001, T002  
**Acceptance Criteria**: @babel/preset-env configured with targets set to { node: "24.21.0" }; modules set to "commonjs" for ES to CommonJS transform during Jest execution; no Babel execution in native scripts  

## Phase 2: Code Quality Configuration (Blocking Prerequisites)

### Task T006
- [ ] T006 Create root ESLint flat configuration file at `eslint.config.mjs` with code-quality rules, Node globals for scripts/config, and test globals scope

**Dependencies**: T001, T002  
**Acceptance Criteria**: eslint.config.mjs uses flat configuration; Node and Jest globals scoped appropriately to their respective paths; no duplicate formatting rules duplicated from Prettier  

### Task T007
- [ ] T007 Create root Prettier configuration at `.prettierrc.json` with two-space indentation, semicolons, single quotes, trailing commas in multiline structures

**Dependencies**: T001, T002  
**Acceptance Criteria**: .prettierrc.json sets options: { "tabWidth": 2, "semi": true, "singleQuote": true, "trailingComma": "es5" }; compatible with ESLint (no duplicate rules)  

### Task T008
- [ ] T008 Create root gitignore ignoring node_modules, coverage/, and evidence/local/ while preserving evidence/reviewed/ files

**Dependencies**: T001, T002  
**Acceptance Criteria**: `.gitignore` excludes `node_modules`, `.nyc_output`, `coverage/`, and `evidence/local/`; does not hide evidence/reviewed/ or sample data  

### Task T009
- [ ] T009 Create npm scripts in package.json for test, lint, format:check, verify-offline with Windows PowerShell compatibility (npm.cmd)

**Dependencies**: T001, T002, T004, T006, T007  
**Acceptance Criteria**: `test` runs Jest; `lint` runs ESLint non-mutating check; `format:check` runs Prettier --check; `verify-offline` executes node scripts/sample-probe.js; all use npm.cmd convention  

### Task T010
- [ ] T010 Create sample ESM script at `scripts/offline-check.js` with async validation function using controlled input and injected dependency for testing

**Dependencies**: T001, T002  
**Acceptance Criteria**: scripts/offline-check.js uses native ES6 import/export syntax; contains pure asynchronous validation function (not external service call); accepts controlled mock data as parameter  

### Task T011
- [ ] T011 Create sample ESM probe at `scripts/sample-probe.js` that imports offline-check module and runs synthetic verification locally

**Dependencies**: T001, T002, T010  
**Acceptance Criteria**: scripts/sample-probe.js uses native ES6 import from ./offline-check.js; provides synthetic local input data; executes without build step or transpilation; output clearly labeled as synthetic (not real source query)  

## Phase 3: User Story P1 - Reproducible Environment Setup

### Task T012
- [ ] T012 Create unit tests for npm ci behavior in scripts/__tests__/offline-check.test.js testing success, invalid input, and lockfile mismatch scenarios

**Dependencies**: T003  
**Acceptance Criteria**: npm.cmd test successfully transforms ES modules via babel-jest; tests cover: valid controlled input passes, invalid input fails appropriately, missing/inconsistent package-lock.json causes nonzero exit code  

## Phase 4: User Story P2 - Native ES Module Execution

### Task T013
- [ ] T013 Create offline verification test at scripts/__tests__/offline-check.test.js asserting actual asynchronous validation results and error handling

**Dependencies**: T011, T003  
**Acceptance Criteria**: Jest transforms JavaScript source to CommonJS during test execution; tests verify native ESM behavior via babel-jest; no experimental-vm-modules flags required; inline fixtures used (no separate fixtures/ directory)  

## Phase 5: User Story P4 - Code Quality and Formatting Checks

### Task T014
- [ ] T014 Create isolated disposable copies for verification testing intentional lint violations returning nonzero exit code

**Dependencies**: T006, T009  
**Acceptance Criteria**: Disposing copy with intentional ESLint violation causes `npm.cmd run lint` to return nonzero; original maintained files remain unmodified  

### Task T015
- [ ] T015 Create isolated disposable copies for verification testing formatting violations returning Prettier exit code 1

**Dependencies**: T007, T009  
**Acceptance Criteria**: Disposing copy with intentional formatting error causes `npm.cmd run format:check` to return exit code 1; original maintained files remain unmodified  

## Phase 6: Polish & Cross-Cutting Concerns

### Task T016
- [ ] T016 Update docs/development.md with selected exact npm/Jest/Babel/ESLint/Prettier versions and npm command conventions

**Dependencies**: None  
**Acceptance Criteria**: docs/development.md records actual tool versions (npm, Jest, Babel core/preset-env, ESLint, Prettier); documents npm.cmd convention for Windows PowerShell; includes configuration file paths and verification instructions  

### Task T017
- [ ] T017 Document evidence ignore rules in repository root documentation explaining git check-ignore behavior for evidence/local/ vs evidence/reviewed/

**Dependencies**: T008  
**Acceptance Criteria**: Documentation explains: `git check-ignore evidence/local/setup-check.json` returns 0 (ignored); `git check-ignore evidence/reviewed/setup-check.json` returns 1 (not ignored)  

---

## Dependency Completion Order

The following dependency graph shows the order user stories must be completed for parallel execution within each story phase:

```mermaid
graph TD
    A[T001] --> B[T002]
    B --> C[T003]
    B --> D[T004]
    B --> E[T005]
    B --> F[T006]
    B --> G[T007]
    B --> H[T008]
    B --> I[T009]
    C --> J[T012]
    D --> K[T014]
    E --> L[T015]
```

## Parallel Execution Examples (Within Story Phase)

- **P1 (Setup)**: T003, T006, T007, T008, T012 are independent after foundation tasks complete  
- **P2 (ESM)**: T011 → T013 (sequential; tests require source)  
- **P4 (Quality)**: T014, T015 parallelizable (disposable copies)  
- **Polish**: T016, T017 independent after config files exist  

## MVP Suggestion

**Recommendation**: Implement Phase 1 + P1 (T001-T012) as minimum viable product first. This establishes the reproducible installation foundation and basic test infrastructure required for all further development. The remaining tasks follow once setup is verified.  

---

*Last updated: 2026-10-20*  