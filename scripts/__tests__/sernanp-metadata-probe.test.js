import fs from 'node:fs';
import { parseArguments } from '../sernanp-metadata-probe.js';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('parseArguments', () => {
  it.each([
    ['1', 1],
    ['2147483647', 2147483647],
    ['0001', 1],
    ['0002147483647', 2147483647],
  ])('accepts timeout value %s as %i milliseconds', (value, expected) => {
    expect(parseArguments(['--timeout-ms', value])).toEqual({
      ok: true,
      help: false,
      timeoutMs: expected,
    });
  });

  it('accepts help only as the sole argument', () => {
    expect(parseArguments(['--help'])).toEqual({ ok: true, help: true });
  });

  it.each([
    ['no arguments', []],
    ['missing timeout value', ['--timeout-ms']],
    ['empty timeout value', ['--timeout-ms', '']],
    ['duplicate timeout options', ['--timeout-ms', '1', '--timeout-ms', '2']],
    ['unknown option', ['--unknown']],
    ['layer selector', ['--layer', '1']],
    ['source URL option', ['--url', 'https://example.test']],
    ['positional argument', ['1']],
    ['additional positional argument', ['--timeout-ms', '1', 'extra']],
    ['equals option form', ['--timeout-ms=1']],
    ['help with another argument', ['--help', '--timeout-ms', '1']],
    ['repeated help', ['--help', '--help']],
    ['signed positive value', ['--timeout-ms', '+1']],
    ['signed negative value', ['--timeout-ms', '-1']],
    ['fractional value', ['--timeout-ms', '1.5']],
    ['exponential notation', ['--timeout-ms', '1e3']],
    ['embedded whitespace', ['--timeout-ms', '1 0']],
    ['leading whitespace', ['--timeout-ms', ' 1']],
    ['trailing whitespace', ['--timeout-ms', '1 ']],
    ['zero', ['--timeout-ms', '0']],
    ['zero with leading zeros', ['--timeout-ms', '0000']],
    ['value above the maximum', ['--timeout-ms', '2147483648']],
  ])('rejects %s', (_description, args) => {
    const result = parseArguments(args);

    expect(result.ok).toBe(false);
    expect(result.error).toMatchObject({
      name: 'ConfigurationError',
      message: expect.any(String),
    });
  });

  it('rejects non-array and non-string arguments as configuration errors', () => {
    expect(parseArguments(undefined).ok).toBe(false);
    expect(parseArguments(['--timeout-ms', 10]).ok).toBe(false);
  });

  it('does no work when imported', () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit must not be called during import');
    });
    const printSpies = ['log', 'info', 'warn', 'error'].map((method) =>
      jest.spyOn(console, method).mockImplementation(() => {})
    );
    const filesystemSpies = ['mkdir', 'writeFile', 'open'].map((method) =>
      jest.spyOn(fs.promises, method)
    );
    let importedModule;

    jest.isolateModules(() => {
      importedModule = jest.requireActual('../sernanp-metadata-probe.js');
    });

    expect(importedModule.parseArguments).toEqual(expect.any(Function));
    expect(fetch).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
    expect(printSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
    expect(filesystemSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
  });
});
