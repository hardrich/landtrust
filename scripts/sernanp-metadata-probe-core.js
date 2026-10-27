import { randomUUID } from 'node:crypto';
import {
  prepareExecutionDirectory as defaultPrepareExecutionDirectory,
  writeExecutionRecord as defaultWriteExecutionRecord,
  writeLayerEvidence as defaultWriteLayerEvidence,
} from './sernanp-evidence.js';
import { interpretLayerResponse as defaultInterpretLayerResponse } from './sernanp-metadata.js';
import { requestLayer as defaultRequestLayer } from './sernanp-request.js';

const TIMEOUT_OPTION = '--timeout-ms';
const MAX_TIMEOUT_MS = 2147483647;
const LAYER_IDS = [1, 8];
const USAGE = [
  'Usage: node scripts/sernanp-metadata-probe.js --timeout-ms <milliseconds>',
  '       node scripts/sernanp-metadata-probe.js --help',
].join('\n');
const REQUEST_STAGES = new Set([
  'no_response',
  'headers_received',
  'body_complete',
]);
const MAX_RUNTIME_DIAGNOSTIC_TEXT_LENGTH = 500;
const MAX_PROGRESS_ERROR_CAUSE_DEPTH = 3;
const DIAGNOSTIC_REDACTION_NOTE =
  'Console diagnostic text may redact URLs and recognized credential/token patterns; long text may be truncated.';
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

const makeLocalFailure = (operation, error, context) => ({
  exitCode: 2,
  localFailure: { operation, error },
  ...context,
});

const validateRequestOutcome = (outcome, requestedLayerId, timeoutMs) => {
  if (!outcome || typeof outcome !== 'object' || Array.isArray(outcome)) {
    throw new TypeError('requestLayer must return an outcome object.');
  }
  if (
    outcome.requestedLayerId !== requestedLayerId ||
    typeof outcome.requestedUrl !== 'string' ||
    typeof outcome.consultedAt !== 'string' ||
    outcome.timeoutMs !== timeoutMs ||
    !Number.isFinite(outcome.elapsedMs) ||
    outcome.elapsedMs < 0 ||
    !REQUEST_STAGES.has(outcome.lastObservedStage) ||
    !Array.isArray(outcome.findings)
  ) {
    throw new TypeError('requestLayer returned inconsistent request facts.');
  }

  const hasResponse = outcome.bodyBytes !== null;
  if (
    (hasResponse && !(outcome.bodyBytes instanceof Uint8Array)) ||
    typeof outcome.bodyComplete !== 'boolean' ||
    !Number.isInteger(outcome.receivedByteCount) ||
    outcome.receivedByteCount < 0 ||
    (hasResponse &&
      outcome.receivedByteCount !== outcome.bodyBytes.byteLength) ||
    (!hasResponse && outcome.receivedByteCount !== 0)
  ) {
    throw new TypeError('requestLayer returned inconsistent body facts.');
  }

  if (!hasResponse) {
    if (
      outcome.lastObservedStage !== 'no_response' ||
      outcome.responseUrl !== null ||
      outcome.httpStatus !== null ||
      outcome.contentType !== null ||
      outcome.bodyComplete
    ) {
      throw new TypeError('A no-response outcome contains response facts.');
    }
  } else if (
    !Number.isInteger(outcome.httpStatus) ||
    (outcome.responseUrl !== null && typeof outcome.responseUrl !== 'string') ||
    (outcome.contentType !== null && typeof outcome.contentType !== 'string') ||
    (outcome.bodyComplete && outcome.lastObservedStage !== 'body_complete') ||
    (!outcome.bodyComplete && outcome.lastObservedStage !== 'headers_received')
  ) {
    throw new TypeError('A response outcome contains inconsistent HTTP facts.');
  }
};

const combineFindings = (requestFindings, interpretationFindings) => [
  ...requestFindings,
  ...interpretationFindings,
];

const sanitizeDiagnosticText = (value) => {
  let text = String(value)
    .replace(
      /\b(proxy-authorization|authorization)\s*[:=]\s*(?:(?:bearer|basic)\s+)?[^\s,;]+(?:\s+[^\s,;]+)?/gi,
      '$1=[REDACTED]'
    )
    .replace(/\b(bearer)\s+[^\s,;]+/gi, '$1 [REDACTED]')
    .replace(
      /\b(password|passwd|credential|token|access[_-]?token|refresh[_-]?token|session[_-]?token|id[_-]?token|api[_-]?key|client[_-]?secret|secret)\b\s*([=:])\s*([^\s&,;]+)/gi,
      '$1$2[REDACTED]'
    )
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/gi, '[URL redacted]');

  if (text.length > MAX_RUNTIME_DIAGNOSTIC_TEXT_LENGTH) {
    text = `${text.slice(0, MAX_RUNTIME_DIAGNOSTIC_TEXT_LENGTH)}…[truncated]`;
  }
  return text;
};

const formatProgressEvent = (event) => {
  if (event.type === 'attempt_started') {
    return `Layer ${event.requestedLayerId}: attempt started (timeout ${event.timeoutMs} ms).`;
  }

  return `Layer ${event.requestedLayerId}: attempt finished; stage ${event.lastObservedStage}; elapsed ${event.elapsedMs} ms.`;
};

const captureProgressError = (error, depth = 0) => {
  if (error === null || error === undefined) {
    return { name: null, message: String(error), code: null, cause: null };
  }

  const name = typeof error.name === 'string' ? error.name : null;
  const message =
    typeof error.message === 'string'
      ? error.message
      : typeof error === 'string'
        ? error
        : null;
  const code =
    typeof error.code === 'string' || typeof error.code === 'number'
      ? error.code
      : null;
  const hasCause = error.cause !== null && error.cause !== undefined;

  if (name === null && message === null && code === null && !hasCause) {
    return { name: null, message: String(error), code: null, cause: null };
  }

  return {
    name,
    message,
    code,
    cause: hasCause
      ? depth >= MAX_PROGRESS_ERROR_CAUSE_DEPTH
        ? { truncated: true }
        : captureProgressError(error.cause, depth + 1)
      : null,
  };
};

const makeProgressFailure = (event, source, error) => ({
  requestedLayerId: event.requestedLayerId,
  eventType: event.type,
  source,
  error: captureProgressError(error),
});

const formatRuntimeErrorNode = (error, label) => {
  if (error?.truncated) return [`  ${label}: cause chain truncated.`];

  return [
    `  ${label}: name=${error?.name === null ? 'null' : sanitizeDiagnosticText(error?.name)}`,
    `    message=${error?.message === null ? 'null' : sanitizeDiagnosticText(error?.message)}`,
    `    code=${error?.code === null ? 'null' : sanitizeDiagnosticText(error?.code)}`,
    ...(error?.cause ? formatRuntimeErrorNode(error.cause, 'cause') : []),
  ];
};

const formatRuntimeDiagnostics = (diagnostics = []) => {
  if (diagnostics.length === 0) return [];

  return [
    'Runtime diagnostics (console only; URLs and recognized credential/token patterns are redacted; messages are limited to 500 characters and nested causes to 3 levels):',
    'These runtime details do not establish a DNS, TLS, network, server or infrastructure cause.',
    ...diagnostics.flatMap(
      ({ requestedLayerId, findingCode, phase, error }) => [
        `Layer ${requestedLayerId} ${findingCode} (${phase}):`,
        ...formatRuntimeErrorNode(error, 'error'),
      ]
    ),
  ];
};

const formatProgressFailures = (failures = []) => {
  if (failures.length === 0) return [];

  return [
    'Progress reporting diagnostics (treated as non-fatal; source and evidence handling continues independently):',
    ...failures.flatMap(({ requestedLayerId, eventType, source, error }) => [
      `Layer ${requestedLayerId}: ${source} failed while reporting ${eventType}.`,
      ...formatRuntimeErrorNode(error, 'logging error'),
    ]),
  ];
};

/**
 * Execute the configured two-layer probe without CLI output or process exit.
 * The default evidence root is process.cwd(). The CLI contract requires the
 * repository root as cwd, but this operation does not verify that condition.
 * Tests may inject a test-owned root.
 */
export async function runProbe(args, dependencies = {}) {
  const parse = dependencies.parseArguments ?? parseArguments;
  const configuration = parse(args);
  if (!configuration.ok) {
    return {
      exitCode: 2,
      configurationError: configuration.error,
      executionId: null,
      executionDirectory: null,
      layerRecords: [],
      manifestPersisted: false,
    };
  }
  if (configuration.help) {
    return {
      exitCode: 0,
      help: true,
      executionId: null,
      executionDirectory: null,
      layerRecords: [],
      manifestPersisted: false,
    };
  }

  const context = {
    executionId: null,
    executionDirectory: null,
    attemptedLayerIds: [],
    layerRecords: [],
    runtimeDiagnostics: [],
    progressFailures: [],
    failedLayerRecord: null,
    executionRecord: null,
    manifestPersisted: false,
  };
  let startedAt;
  let executionId;
  let evidenceKind;
  try {
    evidenceKind = dependencies.evidenceKind ?? 'live';
    if (evidenceKind !== 'live' && evidenceKind !== 'synthetic') {
      throw new TypeError("evidenceKind must be 'live' or 'synthetic'.");
    }
    startedAt = (dependencies.now ?? (() => new Date().toISOString()))();
    executionId = (dependencies.createExecutionId ?? randomUUID)();
    context.executionId = executionId;
  } catch (error) {
    return makeLocalFailure('initialize execution', error, context);
  }

  const prepareExecutionDirectory =
    dependencies.prepareExecutionDirectory ?? defaultPrepareExecutionDirectory;
  let executionDirectory;
  try {
    const repositoryRoot = dependencies.repositoryRoot ?? process.cwd();
    executionDirectory = await prepareExecutionDirectory({
      ...dependencies.evidenceDependencies,
      executionId,
      repositoryRoot,
    });
    context.executionDirectory = executionDirectory;
  } catch (error) {
    return makeLocalFailure('prepare execution directory', error, context);
  }

  const requestLayer = dependencies.requestLayer ?? defaultRequestLayer;
  const interpretLayerResponse =
    dependencies.interpretLayerResponse ?? defaultInterpretLayerResponse;
  const writeLayerEvidence =
    dependencies.writeLayerEvidence ?? defaultWriteLayerEvidence;
  const writeExecutionRecord =
    dependencies.writeExecutionRecord ?? defaultWriteExecutionRecord;
  const requestDependencies = dependencies.requestDependencies ?? {};
  const evidenceDependencies = dependencies.evidenceDependencies ?? {};
  const timeoutMs = configuration.timeoutMs;
  const reportProgress = (event) => {
    try {
      dependencies.onProgress?.(event);
    } catch (error) {
      context.progressFailures.push(
        makeProgressFailure(event, 'onProgress callback', error)
      );
    }
  };

  for (const requestedLayerId of LAYER_IDS) {
    context.attemptedLayerIds.push(requestedLayerId);
    let requestOutcome;
    let interpretation;
    let layerRecord;
    let bodyBytes;
    try {
      reportProgress({
        type: 'attempt_started',
        requestedLayerId,
        timeoutMs,
      });
      requestOutcome = await requestLayer(
        { requestedLayerId, timeoutMs },
        requestDependencies
      );
      validateRequestOutcome(requestOutcome, requestedLayerId, timeoutMs);
      if (requestOutcome.runtimeError) {
        const failureFinding = requestOutcome.findings.find(({ code }) =>
          ['request_failed', 'body_read_failed', 'timeout'].includes(code)
        );
        context.runtimeDiagnostics.push({
          requestedLayerId,
          findingCode: failureFinding?.code ?? 'request_failed',
          phase: failureFinding?.phase ?? 'request',
          error: requestOutcome.runtimeError,
        });
      }
      reportProgress({
        type: 'attempt_finished',
        requestedLayerId,
        lastObservedStage: requestOutcome.lastObservedStage,
        elapsedMs: requestOutcome.elapsedMs,
      });
      bodyBytes =
        requestOutcome.bodyBytes === null
          ? null
          : new Uint8Array(requestOutcome.bodyBytes);
      interpretation = interpretLayerResponse({
        requestedLayerId,
        httpStatus: requestOutcome.httpStatus,
        bodyBytes,
        bodyComplete: requestOutcome.bodyComplete,
      });
      layerRecord = {
        executionId,
        evidenceKind,
        requestedLayerId,
        requestedUrl: requestOutcome.requestedUrl,
        responseUrl: requestOutcome.responseUrl,
        consultedAt: requestOutcome.consultedAt,
        timeoutMs: requestOutcome.timeoutMs,
        elapsedMs: requestOutcome.elapsedMs,
        lastObservedStage: requestOutcome.lastObservedStage,
        httpStatus: requestOutcome.httpStatus,
        contentType: requestOutcome.contentType,
        bodyFile:
          bodyBytes === null ? null : `layer-${requestedLayerId}-body.bin`,
        receivedByteCount: requestOutcome.receivedByteCount,
        bodyComplete: requestOutcome.bodyComplete,
        decodingStatus: interpretation.decodingStatus,
        jsonParsingStatus: interpretation.jsonParsingStatus,
        metadataValidation: interpretation.metadataValidation,
        findings: combineFindings(
          requestOutcome.findings,
          interpretation.findings
        ),
        metadata: interpretation.metadata,
      };
      context.failedLayerRecord = layerRecord;
      await writeLayerEvidence({
        ...evidenceDependencies,
        executionDirectory,
        layerRecord,
        bodyBytes,
      });
    } catch (error) {
      return makeLocalFailure(
        layerRecord ? 'persist layer evidence' : 'process layer outcome',
        error,
        context
      );
    }

    context.layerRecords.push(layerRecord);
    context.failedLayerRecord = null;
  }

  const exitCode = context.layerRecords.every(
    ({ metadataValidation }) => metadataValidation.status === 'valid'
  )
    ? 0
    : 1;
  try {
    const finishedAt = (dependencies.now ?? (() => new Date().toISOString()))();
    const executionRecord = {
      schemaVersion: '1.0.0',
      executionId,
      evidenceKind,
      startedAt,
      finishedAt,
      timeoutMs,
      layerRecords: context.layerRecords.map(({ requestedLayerId }) => ({
        requestedLayerId,
        recordFile: `layer-${requestedLayerId}.json`,
      })),
      exitCode,
    };
    context.executionRecord = executionRecord;
    await writeExecutionRecord({
      ...evidenceDependencies,
      executionDirectory,
      executionRecord,
    });
    context.manifestPersisted = true;
  } catch (error) {
    return makeLocalFailure('persist execution record', error, context);
  }

  return { exitCode, ...context };
}

const getErrorMessage = (error) =>
  sanitizeDiagnosticText(
    error && typeof error.message === 'string' ? error.message : String(error)
  );

const getErrorContext = (error) => {
  const details = [];
  if (error?.path) details.push(`path: ${sanitizeDiagnosticText(error.path)}`);
  if (error?.code !== undefined && error.code !== null) {
    details.push(`code: ${sanitizeDiagnosticText(error.code)}`);
  }
  if (error?.cause) details.push(`cause: ${getErrorMessage(error.cause)}`);
  return details.length ? ` (${details.join('; ')})` : '';
};

const describeLayer = (layerRecord) => {
  const { requestedLayerId, metadataValidation, findings } = layerRecord;
  const validation = metadataValidation?.status ?? 'unknown';
  const reasons = metadataValidation?.reasons ?? [];
  const findingCodes = findings.map(({ code, errorMessage }) =>
    errorMessage ? `${code} (${sanitizeDiagnosticText(errorMessage)})` : code
  );
  const details = [];
  if (layerRecord.httpStatus !== null) {
    details.push(`HTTP ${layerRecord.httpStatus}`);
  }
  if (reasons.length) details.push(`reasons: ${reasons.join(', ')}`);
  if (findingCodes.length) details.push(`findings: ${findingCodes.join(', ')}`);
  return `Layer ${requestedLayerId}: metadata ${validation}${
    details.length ? `; ${details.join('; ')}` : ''
  }`;
};

const localFailureMessage = (localFailure) => {
  const { operation, error } = localFailure;
  return `Local failure during ${operation}: ${getErrorMessage(error)}${getErrorContext(error)}`;
};

const describeAccessLimitation = (layerRecord) => {
  const signals = [];
  if ([401, 403].includes(layerRecord.httpStatus)) {
    signals.push(`HTTP ${layerRecord.httpStatus}`);
  }

  for (const finding of layerRecord.findings) {
    const sourceDetails = finding.sourceDetails;
    if (
      finding.code === 'arcgis_error' &&
      sourceDetails &&
      typeof sourceDetails === 'object' &&
      [401, 403].includes(sourceDetails.code)
    ) {
      signals.push(`ArcGIS error code ${sourceDetails.code}`);
    }
  }

  return signals.length
    ? `Access limitation to assess: ${signals.join('; ')} observed. The cause and authentication mechanism are not established.`
    : null;
};

/** Format and report one runProbe result without exposing response bodies. */
export function formatProbeResult(result) {
  if (result.help) return USAGE;
  if (result.configurationError) {
    return `Configuration error: ${sanitizeDiagnosticText(result.configurationError.message)}\n${DIAGNOSTIC_REDACTION_NOTE}\n${USAGE}`;
  }
  if (result.localFailure) {
    const lines = [localFailureMessage(result.localFailure)];
    if (result.executionId) lines.push(`Execution ID: ${result.executionId}`);
    if (result.executionDirectory) {
      lines.push(`Evidence location: ${result.executionDirectory}`);
    }
    for (const layerRecord of result.layerRecords ?? []) {
      lines.push(`Persisted ${describeLayer(layerRecord)}`);
      const accessLimitation = describeAccessLimitation(layerRecord);
      if (accessLimitation) lines.push(accessLimitation);
    }
    if (result.failedLayerRecord) {
      lines.push(
        `Layer ${result.failedLayerRecord.requestedLayerId}: outcome observed; evidence persistence failed.`
      );
    }
    const runtimeDiagnosticLines = formatRuntimeDiagnostics(
      result.runtimeDiagnostics
    );
    lines.push(
      ...(runtimeDiagnosticLines.length
        ? runtimeDiagnosticLines
        : [DIAGNOSTIC_REDACTION_NOTE])
    );
    lines.push(...formatProgressFailures(result.progressFailures));
    return lines.join('\n');
  }

  const runtimeDiagnosticLines = formatRuntimeDiagnostics(
    result.runtimeDiagnostics
  );
  const lines = [
    `Execution ID: ${result.executionId}`,
    `Evidence location: ${result.executionDirectory}`,
    ...result.layerRecords.flatMap((layerRecord) => {
      const accessLimitation = describeAccessLimitation(layerRecord);
      return [
        describeLayer(layerRecord),
        ...(accessLimitation ? [accessLimitation] : []),
      ];
    }),
    ...runtimeDiagnosticLines,
    ...formatProgressFailures(result.progressFailures),
    ...(runtimeDiagnosticLines.length === 0 &&
    result.layerRecords.some((layerRecord) =>
      layerRecord.findings.some(({ errorMessage }) => errorMessage)
    )
      ? [DIAGNOSTIC_REDACTION_NOTE]
      : []),
    `Exit code: ${result.exitCode}`,
  ];
  return lines.join('\n');
}

/** Run the CLI boundary with injectable dependencies and output writers. */
export async function runCli(
  args = process.argv.slice(2),
  {
    writeStdout = (text) => process.stdout.write(`${text}\n`),
    writeStderr = (text) => process.stderr.write(`${text}\n`),
    writeProgress = (text) => process.stderr.write(`${text}\n`),
    ...dependencies
  } = {}
) {
  let result;
  const progressFailures = [];
  try {
    const { onProgress, ...probeDependencies } = dependencies;
    result = await runProbe(args, {
      ...probeDependencies,
      onProgress: (event) => {
        if (onProgress) {
          try {
            onProgress(event);
          } catch (error) {
            progressFailures.push(
              makeProgressFailure(event, 'onProgress callback', error)
            );
          }
        }
        try {
          writeProgress(formatProgressEvent(event));
        } catch (error) {
          progressFailures.push(
            makeProgressFailure(event, 'progress writer', error)
          );
        }
      },
    });
  } catch (error) {
    result = {
      exitCode: 2,
      localFailure: { operation: 'run probe', error },
      executionId: null,
      executionDirectory: null,
      layerRecords: [],
      manifestPersisted: false,
    };
  }

  if (progressFailures.length > 0) {
    result.progressFailures = [
      ...(result.progressFailures ?? []),
      ...progressFailures,
    ];
  }

  const report = formatProbeResult(result);
  if (result.exitCode === 2) writeStderr(report);
  else writeStdout(report);
  return result;
}
