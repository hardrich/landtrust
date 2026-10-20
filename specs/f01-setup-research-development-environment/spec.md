# Feature Specification: Setup Research Environment E0-LR

**Feature Branch**: `F01-setup-research-development-environment`

**Created**: 2026-10-19

**Status**: Draft

**Input**: Define the E0 research development environment for LandTrust so a developer on Windows with PowerShell can install dependencies, execute JavaScript research scripts, run unit tests, and check code quality.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reproducible Environment Setup (Priority: P1)

A developer must be able to install all project dependencies reproducibly using a standard command sequence that produces consistent results across different machines.

**Why this priority**: This is the foundational capability required for any further development. Without reproducible setup, the feature cannot enable collaboration or local testing.

**Independent Test**: The `npm.cmd ci` and verification script must execute successfully on any Windows machine with Node.js 24.21.0 installed without manual intervention or configuration changes.

**Acceptance Scenarios**:

1. **Given** a fresh Windows machine with PowerShell and Node.js 24.21.0, **When** the developer runs `npm.cmd ci`, **Then** all dependencies install with exact versions recorded in package-lock.json
2. **Given** no existing node_modules or lockfile, **When** the developer runs `npm.cmd ci` followed by verification, **Then** all scripts execute successfully without errors
3. **Given** a previously cached lockfile, **When** the developer runs `npm.cmd ci`, **Then** dependency installation produces identical package-lock.json and node_modules structure

---

### User Story 2 - Native ES Module Execution (Priority: P1)

A developer must be able to run JavaScript research scripts as native ES modules without TypeScript compilation or build tools.

**Why this priority**: Research scripts need to be fast, simple to write, and testable. The native ESM approach reduces friction for developers writing exploratory code.

**Independent Test**: A sample research script using ES module `import`/`export` must execute successfully with Node.js without any build step or type checking.

**Acceptance Scenarios**:

1. **Given** a JavaScript file with native ES6 import/export statements, **When** run as a Node.js entry point, **Then** the script executes without errors and no TypeScript/Babel compilation occurs
2. **Given** package.json sets `"type": "module"`, **When** any script invokes a `.js` module via `node script.js`, **Then** imports work correctly with native ES modules
3. **Given** a Node.js CLI invocation like `./scripts/probe.sh`, **When** executed from terminal, **Then** the entry point runs without transpilation

---

### User Story 3 - Jest Unit Testing with Module Transformation (Priority: P2)

A developer must be able to write deterministic unit tests using Jest with babel-jest that transform ES modules to CommonJS during test execution only.

**Why this priority**: Testability is essential for development verification, but ES6 imports should not require compilation in production code.

**Independent Test**: A JavaScript module using import/export must execute in Node.js normally and pass Jest tests when Jest transforms the same code via babel-jest.

**Acceptance Scenarios**:

1. **Given** a test file that imports from an ESM module, **When** running `npm.cmd test`, **Then** Jest successfully transforms and executes the test file
2. **Given** a JavaScript source using `import`/`export`, **When** executed directly with Node.js outside of Jest, **Then** it runs correctly as native ES modules without babel
3. **Given** no experimental flags configured, **When** running npm scripts, **Then** tests execute without requiring `--experimental-vm-modules` or similar flags

---

### User Story 4 - Code Quality Checks (Priority: P2)

A developer must be able to run ESLint and Prettier checks to ensure consistent code formatting and quality standards across all JavaScript files.

**Why this priority**: Consistent code style improves maintainability; automated linting prevents regression of bad practices and catches issues early in development cycles.

**Independent Test**: Running `npm.cmd lint` or `npm.cmd format` must successfully check and/or format all source files according to documented rules without false positives on valid code.

**Acceptance Scenarios**:

1. **Given** a JavaScript file following the two-space indentation convention, **When** running Prettier formatter, **Then** the file passes formatting checks unchanged
2. **Given** JavaScript with inconsistent spacing or style, **When** running ESLint, **Then** violations are reported according to documented rule list

---

### User Story 5 - Documentation Preservation (Priority: P3)

Maintained documentation, code identifiers, comments, test descriptions, and commit messages must be written in English with UTF-8 encoding.

**Why this priority**: Project consistency ensures clear communication across the team; preserving English and UTF-8 prevents translation errors and data corruption.

**Independent Test**: All files created during setup (package.json, lockfile, config files) must use proper encoding and documented conventions; documentation remains in English format.

**Acceptance Scenarios**:

1. **Given** any text file created by setup tasks, **When** opened in a UTF-8 capable editor, **Then** content renders correctly without garbled characters
2. **Given** code with comments in English describing functionality, **When** viewed or maintained by team members, **Then** descriptions remain clear and accessible

---

### Edge Cases

- What happens when `npm.cmd ci` fails due to missing dependencies? → Exit with error code and preserve partial state if recoverable
- How does the system handle different Node.js versions? → Verify `.nvmrc` contains 24.21.0; scripts assume exact version compatibility documented in Assumptions
- How does it handle malformed configuration or missing files during setup? → Document required minimums; report errors rather than silently assuming acceptable defaults

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a reproducible dependency installation process that installs all declared dependencies with exact versions recorded in package-lock.json
- **FR-002**: System MUST install tools and packages as specified during setup; no automatic upgrade without explicit consent
- **FR-003**: package.json MUST set the `type` field to `module` to enable native ES module execution for JavaScript research scripts
- **FR-004**: System MUST support running JavaScript source files with ES6 import/export syntax directly as entry points without any build step or transpilation in production code
- **FR-005**: System MUST record and commit exact installed versions of all tool dependencies (npm, Jest, Babel, ESLint, Prettier) to the package-lock.json lockfile
- **FR-006**: System MUST use babel-jest configured with @babel/core and @babel/preset-env to transform ES modules in test files to CommonJS during test execution only
- **FR-007**: System MUST allow Jest tests to import from native ES module code without requiring experimental virtual machine flags or runtime transpilation
- **FR-008**: Unit tests MUST live in `scripts/__tests__/` as `.test.js` files with test data and mocks defined within each relevant test file; no separate fixtures directory required
- **FR-009**: System MUST configure npm scripts compatible with Windows PowerShell's default shell (cmd.exe), using `npm.cmd` for all documented commands
- **FR-010**: System MUST support running `npm.cmd test` to execute all Jest unit tests deterministically without external service access
- **FR-011**: System MUST provide lint checking via ESLint with documented rule configuration and no duplicate formatting rules from Prettier
- **FR-012**: System MUST provide code formatting via Prettier with two-space indentation, semicolons, single-quoted strings, and trailing commas in multiline structures

### Non-Functional Requirements

- **NFR-001**: All maintained documentation, code identifiers, comments, test descriptions, and commit messages MUST be written in English with UTF-8 file encoding
- **NFR-002**: Research scripts must execute as native ES modules without requiring `--experimental-vm-modules` or build tools at runtime

---

### Assumptions

- **A-01**: Developer machine is running Windows with PowerShell available as the terminal interface; Node.js 24.21.0 is installed and can be verified via `node --version`
- **A-02**: Tool versions (npm, Jest, Babel, ESLint, Prettier) will be selected by the team during implementation to be stable and compatible with Node.js 24.21.0; exact versions are deferred from this spec and should be documented in a feature-specific decision record
- **A-03**: Existing `.specify/` structure already contains init-options.json with `"feature_numbering": "sequential"` set, enabling auto-generated 3-digit sequential numbering for feature directories
- **A-04**: The project structure under `docs/`, `AGENTS.md`, and existing E0 research documents are preserved; setup only adds configuration files, scripts, and tests to specified locations
- **A-05**: `.specify/extensions.yml` (if present) would contain hooks before this spec is read; however for this implementation the hooks file does not exist and no pre-hooks execute
- **A-06**: ESLint and Prettier configuration will follow documented patterns with no duplicate rules between tools; exact configuration content will be established during implementation
- **A-07**: The workspace already has standard Git repository structure; package.json, .nvmrc (containing 24.21.0), package-lock.json, and required directories (`scripts/`, `scripts/__tests__/`) may or may not exist depending on feature implementation scope

---

## Success Criteria *(mandatory)*

The environment setup is considered successful when all acceptance criteria are met. Each criterion must be verifiable without knowing specific implementation details.

| # | Success Criterion | Measurable Metric | Verification Procedure |
|---|-------------------|-------------------|------------------------|
| 1 | Dependencies can be installed reproducibly | `npm.cmd ci` completes successfully; package-lock.json exists with exact version declarations for all direct dependencies | Run `npm.cmd ci` on fresh machine; verify output shows no errors, package-lock.json contains version numbers in semver format (e.g., "24.21.0", "^8.34.0") |
| 2 | Native ES module execution works without build step | JavaScript file with `import`/`export` runs successfully via Node.js CLI; no transpilation errors | Create script with native imports: `const lib = await import('./module.js')`; run `node script.js`; expect successful execution and exit code 0 |
| 3 | Jest unit tests execute without experimental flags | `npm.cmd test` runs deterministically on all `.test.js` files; no `--experimental-vm-modules` required | Write test with ES module imports: `import { fn } from './src/index.js'`; run `npm.cmd test`; expect tests to pass and no error about experimental VM flags |
| 4 | ESLint checks enforce consistent code quality | ESLint reports violations for inconsistent formatting; Prettier formats without errors | Create file with two-space indentation per conventions; run `npm.cmd lint` expecting zero violations after formatting; compare with pre-formatted file showing expected violations |
| 5 | Documentation and encoding follow project standards | All created files are UTF-8 encoded English content; code identifiers in English following camelCase/kebab-case conventions | Verify package.json, all config files use UTF-8 encoding (File > Save As > UTF-8); check comments and variable names follow naming conventions from docs/development.md |
| 6 | Offline verification completes successfully | Verification script runs end-to-end with controlled inputs only; no external network access required during tests | Run verification script: `npm.cmd run verify-offline`; expect all assertions to pass; confirm script uses synthetic mocks rather than live probes |

---

## Dependencies and Assumptions

### External Dependencies

| Package | Purpose | Version Constraint |
|---------|---------|-------------------|
| Node.js | Runtime for scripts | 24.21.0 (enforced by `.nvmrc` + package.json engines) |
| npm | Dependency management | Latest stable compatible with Node.js 24.x |
| Jest | Unit testing framework | Latest stable compatible with npm on Windows |
| @babel/core | Babel transpiler | Compatible with Jest babel-jest transform |
| @babel/preset-env | Environment preset for CommonJS transform | Target Node 24.21.0; ensure compatibility with module transformation |
| ESLint | Code quality linting | Latest stable; configured per docs/development.md patterns |
| Prettier | Code formatting | Latest stable; no duplicate rules with ESLint config |

### Project Assumptions

- Research scripts use native ES modules without TypeScript compilation or build tools at runtime
- Unit tests transform ES modules to CommonJS during execution only (babel-jest); production code remains ES6
- No experimental VM features or polyfills required for script execution
- Test fixtures are embedded within test files; no shared fixtures directory created
- All configuration uses documented conventions from docs/development.md and docs/testing.md

---

## Out of Scope

This feature does not include:

- Live source probing or network requests to external services (E0-T07+)
- Application framework, database, or hosting infrastructure setup
- Implementation of E0 assessment rules or territorial checks
- Canvas extensions or task management integrations
- Production deployment configurations
- Automatic dependency version upgrades beyond initial selection

---

## Implementation Notes

This specification defines what the development environment must achieve. Implementation should:

1. Select exact npm/Jest/Babel/ESLint/Prettier versions documented in this spec; verify compatibility with Node.js 24.21.0
2. Configure babel-jest for ESM-to-CommonJS transformation only during test execution
3. Set package.json type to "module" for native ES support in source scripts
4. Create npm scripts: `test`, `lint`, `format` following Windows PowerShell conventions with `npm.cmd`
5. Establish and commit exact versions in package-lock.json after installation
6. Provide an offline verification script demonstrating all acceptance criteria work

### File Locations

After implementation, the following files will exist in the repository:

- Root: `package.json`, `.nvmrc`, `package-lock.json`
- Configuration: `babel.config.cjs` (or appropriate Jest/Babel config), `.prettierrc`, `.eslintrc{c|js}`
- Scripts: `scripts/probe.sh` (sample), `scripts/__tests__/verify-offline.test.js`

### Documentation References

This spec references and must be consistent with:

- AGENTS.md (project context and constraints)
- .specify/memory/constitution.md (Section VI: Meaningful and Reproducible Verification)
- docs/project-context.md (Development Context section)
- docs/development.md (accepted configuration conventions)
- docs/testing.md (Jest + babel-jest setup requirements)
