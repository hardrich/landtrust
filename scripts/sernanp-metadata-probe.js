const TIMEOUT_OPTION = '--timeout-ms';
const MAX_TIMEOUT_MS = 2147483647;

const configurationError = (message) => ({
  ok: false,
  error: {
    name: 'ConfigurationError',
    message,
  },
});

/** Parse CLI arguments without starting probe work or reading external config. */
export function parseArguments(args) {
  if (
    !Array.isArray(args) ||
    args.some((argument) => typeof argument !== 'string')
  ) {
    return configurationError('Arguments must be an array of strings.');
  }

  if (args.length === 1 && args[0] === '--help') {
    return { ok: true, help: true };
  }
  if (args.includes('--help')) {
    return configurationError(
      '--help is accepted only as a standalone argument.'
    );
  }

  const timeoutOptionCount = args.filter(
    (argument) => argument === TIMEOUT_OPTION
  ).length;
  if (timeoutOptionCount > 1) {
    return configurationError(`${TIMEOUT_OPTION} may be supplied only once.`);
  }
  if (args.length === 0) {
    return configurationError(`${TIMEOUT_OPTION} is required.`);
  }
  if (args[0] !== TIMEOUT_OPTION) {
    if (args[0].startsWith('--')) {
      return configurationError(`Unsupported option: ${args[0]}`);
    }
    return configurationError(`Unexpected positional argument: ${args[0]}`);
  }
  if (args.length === 1) {
    return configurationError(`${TIMEOUT_OPTION} requires a value.`);
  }
  if (args.length > 2) {
    return configurationError('Unexpected additional argument.');
  }

  const value = args[1];
  if (!/^[0-9]+$/.test(value)) {
    return configurationError('Timeout must contain decimal digits only.');
  }

  const timeoutMs = Number(value);
  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    return configurationError(
      `Timeout must be an integer from 1 through ${MAX_TIMEOUT_MS} milliseconds.`
    );
  }

  return { ok: true, help: false, timeoutMs };
}
