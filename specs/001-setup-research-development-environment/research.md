# Research: E0 Research Development Environment

**Status:** Design research; runtime compatibility not tested
**Updated:** 2026-10-20

## Accepted Project Choices

[spec.md](./spec.md), [decisions.md](../../docs/decisions.md), and [testing.md](../../docs/testing.md) already choose JavaScript, Node.js 24.21.0, native ESM, Jest with Babel during tests, ESLint, Prettier, Windows/PowerShell, inline test data, and selective evidence retention. This research does not reopen those choices.

## Documentation Findings

Official documentation consulted on 2026-10-20:

| Topic | Documentation | Finding and design consequence |
| --- | --- | --- |
| Jest with Babel | [Getting started: Using Babel](https://jestjs.io/docs/getting-started#using-babel) | Jest documents babel-jest, @babel/core, and @babel/preset-env. Use an explicit JavaScript transform and a Node test environment. |
| Babel modules | [@babel/preset-env](https://babeljs.io/docs/babel-preset-env#modules) | The modules option supports commonjs. Target the agreed runtime and transform source/tests only during Jest execution. |
| ESLint configuration | [Configuration files](https://eslint.org/docs/latest/use/configure/configuration-files) | eslint.config.mjs is a supported flat configuration filename; scope rules/globals to relevant files. Do not use legacy .eslintrc.json as flat configuration. |
| Formatting checks | [Prettier CLI](https://prettier.io/docs/cli#check) | --check checks formatting without rewriting files; exit 0 means formatted, 1 means formatting differences, and 2 indicates a tool problem. |
| Locked installs | [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) | A lockfile is required; mismatches fail; package.json and lockfiles are not rewritten. It is not the initial lockfile generator. |
| Initial installation | [npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/) | Use installation to establish the initial dependency tree and lockfile, then commit it for npm ci. |
| Runtime metadata | [package.json: engines](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#engines) | engines is generally advisory unless stricter behavior is configured. Declare the version and verify the actual runtime explicitly. |

These findings support configuration design, not a tested dependency combination. The npm documentation major is a reference, not selection of an exact npm release.

## Configuration Decisions

Use root jest.config.cjs and babel.config.cjs for test configuration in the ESM package. Configure babel-jest to transform JavaScript source and tests, with @babel/preset-env targeting Node 24.21.0 and modules: commonjs. Native Node execution does not invoke Babel. Jest success alone does not verify native ESM behavior.

Use root eslint.config.mjs for code-quality rules, and .prettierrc.json for formatting. Apply Node globals to scripts/configuration and scoped Jest globals to tests. Compatible helper packages are justified only if the chosen configuration imports them; declare any such direct dependency explicitly.

Use an offline asynchronous example plus focused Jest tests with controlled inputs/dependencies. Verify its direct Node invocation separately. No external service, geospatial interpretation, or production abstraction is needed.

Do not add a second runner, TypeScript, a build step, or a fixtures directory. No alternative tool comparison is needed because the tools are already accepted.

## Decisions Reserved for Implementation

- Query current stable package metadata and inspect Node engine and peer dependency requirements.
- Choose compatible Jest/babel-jest releases and Babel dependencies.
- Choose compatible ESLint, Prettier, and any actually imported configuration helpers.
- Record exact direct versions in package.json and commit the generated lockfile.
- Record the actual npm version separately and update project setup documentation.
- Run the planned acceptance checks on Windows with the required Node version.

Do not claim exact versions are already selected in docs/decisions.md. No package installation, registry compatibility check, or runtime execution was performed in this documentation change.

## Known Specification Wording

The unchanged specification contains imprecise command examples. The plan resolves their invocation without changing required behavior: npm.cmd run lint invokes the lint script; format remains a non-mutating alias for format:check. PowerShell is the terminal; cmd.exe is npm's usual Windows script shell, not PowerShell's shell.

The specification's documentation-only branch annotation describes its earlier artifact stage, not the implementation scope. The feature requires configuration, executable JavaScript, and unit tests.

See [plan.md](./plan.md) for the bounded implementation and [quickstart.md](./quickstart.md) for pending validation.
