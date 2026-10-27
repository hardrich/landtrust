import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { TextEncoder } from 'node:util';
import { pathToFileURL } from 'node:url';
import { interpretLayerResponse } from '../sernanp-metadata.js';
import { requestLayer } from '../sernanp-request.js';
import {
  formatProbeResult,
  parseArguments,
  runCli,
  runProbe,
} from '../sernanp-metadata-probe-core.js';

const layerUrls = {
  1: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson',
  8: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson',
};

const encode = (value) => new TextEncoder().encode(value);
const ownedTemporaryDirectories = new Set();

const makeTrackingFileSystem = (events, failureName = null) => ({
  mkdir: (...args) => fsPromises.mkdir(...args),
  open: async (filePath, flags) => {
    const name = path.basename(filePath);
    events.push(['open', name]);
    if (name === failureName) {
      throw new Error(`controlled failure opening ${name}`);
    }

    const handle = await fsPromises.open(filePath, flags);
    return {
      writeFile: async (contents) => {
        await handle.writeFile(contents);
        events.push(['write-complete', name]);
      },
      close: () => handle.close(),
    };
  },
});

const makeTemporaryRoot = async () => {
  const root = await fsPromises.mkdtemp(
    path.join(os.tmpdir(), 'landtrust-sernanp-orchestration-')
  );
  ownedTemporaryDirectories.add(root);
  return root;
};

const createRequestOutcome = (
  requestedLayerId,
  {
    root,
    httpStatus = 200,
    bodyComplete = true,
    responseReceived = true,
    findings = [],
    runtimeError = null,
  } = {}
) => {
  if (!responseReceived) {
    return {
      requestedLayerId,
      requestedUrl: layerUrls[requestedLayerId],
      consultedAt: `2026-10-26T12:00:0${requestedLayerId}.000Z`,
      timeoutMs: 1250,
      elapsedMs: 7,
      lastObservedStage: 'no_response',
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      bodyBytes: null,
      bodyComplete: false,
      receivedByteCount: 0,
      findings,
      runtimeError,
    };
  }

  const source = root ?? {
    id: requestedLayerId,
    name: `Synthetic layer ${requestedLayerId}`,
    type: 'Feature Layer',
  };
  const bodyBytes = encode(JSON.stringify(source));
  return {
    requestedLayerId,
    requestedUrl: layerUrls[requestedLayerId],
    consultedAt: `2026-10-26T12:00:0${requestedLayerId}.000Z`,
    timeoutMs: 1250,
    elapsedMs: 7,
    lastObservedStage: bodyComplete ? 'body_complete' : 'headers_received',
    responseUrl: `https://response.example/layer/${requestedLayerId}`,
    httpStatus,
    contentType: 'application/json; charset=utf-8',
    bodyBytes,
    bodyComplete,
    receivedByteCount: bodyBytes.byteLength,
    findings,
    runtimeError,
  };
};

const makeOrchestrationHarness = ({
  outcomes = new Map(),
  failPrepare = false,
  failLayerId = null,
  failManifest = false,
} = {}) => {
  const events = [];
  const evidence = {
    layerRecords: new Map(),
    bodyBytes: new Map(),
    executionRecord: null,
  };
  const ids = [
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000002',
  ];
  const prepareExecutionDirectory = jest.fn(async (options) => {
    events.push(['prepare', options]);
    if (failPrepare) throw new Error('directory preparation failed');
    return `${options.repositoryRoot}/evidence/local/sernanp/${options.executionId}`;
  });
  let activeRequests = 0;
  const requestLayer = jest.fn(async (options) => {
    if (activeRequests !== 0) throw new Error('overlapping request attempts');
    activeRequests += 1;
    events.push(['request-start', options.requestedLayerId, options.timeoutMs]);
    await Promise.resolve();
    const outcome =
      outcomes.get(options.requestedLayerId) ??
      createRequestOutcome(options.requestedLayerId);
    activeRequests -= 1;
    events.push(['request-end', options.requestedLayerId]);
    return outcome;
  });
  const writeLayerEvidence = jest.fn(async (options) => {
    const { layerRecord, bodyBytes } = options;
    events.push(['write-layer', layerRecord.requestedLayerId]);
    if (failLayerId === layerRecord.requestedLayerId) {
      throw new Error(`layer ${failLayerId} persistence failed`);
    }
    evidence.layerRecords.set(layerRecord.requestedLayerId, layerRecord);
    if (bodyBytes !== null) {
      evidence.bodyBytes.set(
        layerRecord.requestedLayerId,
        new Uint8Array(bodyBytes)
      );
    }
  });
  const writeExecutionRecord = jest.fn(async ({ executionRecord }) => {
    events.push(['write-manifest']);
    if (failManifest) throw new Error('manifest persistence failed');
    evidence.executionRecord = executionRecord;
  });
  let nowCall = 0;

  return {
    events,
    evidence,
    dependencies: {
      createExecutionId: jest.fn(() => ids.shift()),
      now: jest.fn(() => {
        nowCall += 1;
        return `2026-10-26T12:00:0${nowCall}.000Z`;
      }),
      evidenceKind: 'synthetic',
      repositoryRoot: 'test-owned-root',
      prepareExecutionDirectory,
      requestLayer,
      writeLayerEvidence,
      writeExecutionRecord,
    },
  };
};

afterEach(async () => {
  await Promise.all(
    [...ownedTemporaryDirectories].map((directory) =>
      fsPromises.rm(directory, { recursive: true, force: true })
    )
  );
  ownedTemporaryDirectories.clear();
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
      importedModule = jest.requireActual('../sernanp-metadata-probe-core.js');
    });

    expect(importedModule.parseArguments).toEqual(expect.any(Function));
    expect(fetch).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
    expect(printSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
    expect(filesystemSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
  });
});

describe('runProbe orchestration', () => {
  it('persists two valid layer records in order before a successful manifest', async () => {
    const harness = makeOrchestrationHarness();

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(0);
    expect(result.manifestPersisted).toBe(true);
    expect(result.layerRecords).toHaveLength(2);
    expect(
      result.layerRecords.map(({ requestedLayerId }) => requestedLayerId)
    ).toEqual([1, 8]);
    expect(
      harness.dependencies.requestLayer.mock.calls.map(([options]) => options)
    ).toEqual([
      { requestedLayerId: 1, timeoutMs: 1250 },
      { requestedLayerId: 8, timeoutMs: 1250 },
    ]);
    expect(harness.events.map(([event]) => event)).toEqual([
      'prepare',
      'request-start',
      'request-end',
      'write-layer',
      'request-start',
      'request-end',
      'write-layer',
      'write-manifest',
    ]);
    expect(harness.evidence.executionRecord).toMatchObject({
      schemaVersion: '1.0.0',
      executionId: result.executionId,
      evidenceKind: 'synthetic',
      timeoutMs: 1250,
      exitCode: 0,
      layerRecords: [
        { requestedLayerId: 1, recordFile: 'layer-1.json' },
        { requestedLayerId: 8, recordFile: 'layer-8.json' },
      ],
    });
  });

  it('reports start and finish progress in layer order with observed stage and elapsed time', async () => {
    const harness = makeOrchestrationHarness();
    const writeProgress = jest.fn();

    await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout: jest.fn(),
      writeStderr: jest.fn(),
      writeProgress,
    });

    expect(writeProgress.mock.calls.map(([line]) => line)).toEqual([
      'Layer 1: attempt started (timeout 1250 ms).',
      'Layer 1: attempt finished; stage body_complete; elapsed 7 ms.',
      'Layer 8: attempt started (timeout 1250 ms).',
      'Layer 8: attempt finished; stage body_complete; elapsed 7 ms.',
    ]);
  });

  it('continues requests and persistence when the initial progress writer throws', async () => {
    const harness = makeOrchestrationHarness();
    const writeProgress = jest.fn().mockImplementationOnce(() => {
      throw new Error('progress sink unavailable');
    });
    const writeStdout = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout,
      writeStderr: jest.fn(),
      writeProgress,
    });

    expect(result.exitCode).toBe(0);
    expect(harness.dependencies.requestLayer).toHaveBeenCalledTimes(2);
    expect(harness.evidence.layerRecords.size).toBe(2);
    expect(harness.evidence.executionRecord).not.toBeNull();
    expect(harness.evidence.executionRecord).not.toHaveProperty(
      'progressFailures'
    );
    expect(result.progressFailures).toEqual([
      expect.objectContaining({
        requestedLayerId: 1,
        eventType: 'attempt_started',
        source: 'progress writer',
      }),
    ]);
    expect(writeStdout.mock.calls[0][0]).toContain(
      'progress writer failed while reporting attempt_started'
    );
    expect(writeStdout.mock.calls[0][0]).toContain('progress sink unavailable');
  });

  it('persists the returned observation and bytes when finish progress throws', async () => {
    const layerOneOutcome = createRequestOutcome(1, {
      root: {
        id: 1,
        name: 'Layer one with retained data',
        type: 'Feature Layer',
      },
    });
    const harness = makeOrchestrationHarness({
      outcomes: new Map([[1, layerOneOutcome]]),
    });
    const writeProgress = jest.fn((line) => {
      if (line.startsWith('Layer 1: attempt finished')) {
        throw new Error('finish progress write failed');
      }
    });
    const writeStdout = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout,
      writeStderr: jest.fn(),
      writeProgress,
    });

    expect(result.exitCode).toBe(0);
    expect(harness.evidence.layerRecords.get(1)).toMatchObject({
      requestedLayerId: 1,
      requestedUrl: layerUrls[1],
      bodyFile: 'layer-1-body.bin',
      receivedByteCount: layerOneOutcome.bodyBytes.byteLength,
      bodyComplete: true,
      metadataValidation: { status: 'valid', reasons: [] },
    });
    expect(harness.evidence.bodyBytes.get(1)).toEqual(
      layerOneOutcome.bodyBytes
    );
    expect(harness.evidence.layerRecords.get(1)).not.toHaveProperty(
      'progressFailures'
    );
    const requestFinished = harness.events.findIndex(
      ([event, layerId]) => event === 'request-end' && layerId === 1
    );
    const layerPersisted = harness.events.findIndex(
      ([event, layerId]) => event === 'write-layer' && layerId === 1
    );
    expect(requestFinished).toBeGreaterThanOrEqual(0);
    expect(layerPersisted).toBeGreaterThan(requestFinished);
    expect(result.progressFailures).toEqual([
      expect.objectContaining({
        requestedLayerId: 1,
        eventType: 'attempt_finished',
        source: 'progress writer',
      }),
    ]);
    expect(writeStdout.mock.calls[0][0]).toContain(
      'finish progress write failed'
    );
  });

  it('continues the progress writer if an injected progress callback throws', async () => {
    const harness = makeOrchestrationHarness();
    const onProgress = jest.fn().mockImplementationOnce(() => {
      throw new Error('progress callback failed');
    });
    const writeProgress = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      onProgress,
      writeStdout: jest.fn(),
      writeStderr: jest.fn(),
      writeProgress,
    });

    expect(harness.dependencies.requestLayer).toHaveBeenCalledTimes(2);
    expect(harness.evidence.layerRecords.size).toBe(2);
    expect(writeProgress).toHaveBeenCalledTimes(4);
    expect(result.progressFailures[0]).toMatchObject({
      requestedLayerId: 1,
      eventType: 'attempt_started',
      source: 'onProgress callback',
    });
  });

  it('constructs records with consistent body, HTTP and metadata facts', async () => {
    const interrupted = createRequestOutcome(1, { bodyComplete: false });
    const absent = createRequestOutcome(8, {
      responseReceived: false,
      findings: [
        {
          code: 'request_failed',
          phase: 'request',
          message: 'The HTTP request failed before a response was received.',
          errorName: 'TypeError',
          errorMessage: 'fetch failed',
          errorCode: null,
          sourceDetails: null,
        },
      ],
    });
    const harness = makeOrchestrationHarness({
      outcomes: new Map([
        [1, interrupted],
        [8, absent],
      ]),
    });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    const [layerOne, layerEight] = result.layerRecords;
    expect(result.exitCode).toBe(1);
    expect(layerOne).toMatchObject({
      requestedLayerId: 1,
      requestedUrl: layerUrls[1],
      responseUrl: 'https://response.example/layer/1',
      httpStatus: 200,
      contentType: 'application/json; charset=utf-8',
      bodyFile: 'layer-1-body.bin',
      receivedByteCount: interrupted.bodyBytes.byteLength,
      bodyComplete: false,
      lastObservedStage: 'headers_received',
      decodingStatus: 'not_run',
      jsonParsingStatus: 'not_run',
      metadataValidation: { status: 'not_run', reasons: [] },
      metadata: null,
    });
    expect(harness.evidence.bodyBytes.get(1)).toEqual(interrupted.bodyBytes);
    expect(layerEight).toMatchObject({
      requestedLayerId: 8,
      requestedUrl: layerUrls[8],
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      bodyFile: null,
      receivedByteCount: 0,
      bodyComplete: false,
      lastObservedStage: 'no_response',
      decodingStatus: 'not_run',
      jsonParsingStatus: 'not_run',
      metadataValidation: { status: 'not_run', reasons: [] },
      metadata: null,
      findings: [expect.objectContaining({ code: 'request_failed' })],
    });
    expect(harness.evidence.bodyBytes.has(8)).toBe(false);
    expect(layerEight).not.toHaveProperty('httpStatus', undefined);
  });

  it('returns exit 1 for mixed valid and invalid outcomes', async () => {
    const harness = makeOrchestrationHarness({
      outcomes: new Map([
        [1, createRequestOutcome(1)],
        [
          8,
          createRequestOutcome(8, {
            httpStatus: 503,
            root: { id: 7, name: 'Wrong layer', type: 'Feature Layer' },
            findings: [
              {
                code: 'http_error',
                phase: 'request',
                message:
                  'The HTTP response status 503 is outside the successful range.',
                errorName: null,
                errorMessage: null,
                errorCode: null,
                sourceDetails: null,
              },
            ],
          }),
        ],
      ]),
    });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(1);
    expect(result.layerRecords[0].metadataValidation.status).toBe('valid');
    expect(result.layerRecords[1]).toMatchObject({
      requestedLayerId: 8,
      metadata: { layerId: 7 },
      metadataValidation: {
        status: 'invalid',
        reasons: ['http_status_not_successful', 'layer_id_mismatch'],
      },
    });
    expect(result.layerRecords[1].findings.map(({ code }) => code)).toEqual([
      'http_error',
      'metadata_invalid',
    ]);
    expect(
      result.layerRecords[1].findings.filter(
        ({ code }) => code === 'http_error'
      )
    ).toHaveLength(1);
  });

  it('preserves identical findings supplied by request and interpretation boundaries', async () => {
    const duplicateHttpFinding = {
      code: 'http_error',
      phase: 'request',
      message: 'The HTTP response status 503 is outside the successful range.',
      errorName: null,
      errorMessage: null,
      errorCode: null,
      sourceDetails: null,
    };
    const harness = makeOrchestrationHarness({
      outcomes: new Map([
        [
          1,
          createRequestOutcome(1, {
            httpStatus: 503,
            findings: [duplicateHttpFinding],
          }),
        ],
      ]),
    });
    const interpret = (input) => {
      const result = interpretLayerResponse(input);
      return input.requestedLayerId === 1
        ? {
            ...result,
            findings: [{ ...duplicateHttpFinding }, ...result.findings],
          }
        : result;
    };
    harness.dependencies.interpretLayerResponse = interpret;

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.layerRecords[0].findings).toEqual([
      duplicateHttpFinding,
      { ...duplicateHttpFinding },
      expect.objectContaining({ code: 'metadata_invalid' }),
    ]);
  });

  it('returns exit 1 for two non-valid outcomes and continues after a persisted source failure', async () => {
    const requestFailure = {
      code: 'request_failed',
      phase: 'request',
      message: 'The HTTP request failed before a response was received.',
      errorName: 'TypeError',
      errorMessage: 'fetch failed',
      errorCode: 'ECONNRESET',
      sourceDetails: null,
    };
    const harness = makeOrchestrationHarness({
      outcomes: new Map([
        [
          1,
          createRequestOutcome(1, {
            responseReceived: false,
            findings: [requestFailure],
          }),
        ],
        [
          8,
          createRequestOutcome(8, {
            httpStatus: 503,
            root: {
              error: null,
              id: 8,
              name: 'Layer 8',
              type: 'Feature Layer',
            },
            findings: [
              {
                code: 'http_error',
                phase: 'request',
                message:
                  'The HTTP response status 503 is outside the successful range.',
                errorName: null,
                errorMessage: null,
                errorCode: null,
                sourceDetails: null,
              },
            ],
          }),
        ],
      ]),
    });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(1);
    expect(harness.dependencies.requestLayer).toHaveBeenCalledTimes(2);
    expect(result.layerRecords[0].findings).toEqual([requestFailure]);
    expect(result.layerRecords[0].metadataValidation.status).toBe('not_run');
    expect(result.layerRecords[1].metadataValidation.status).toBe('invalid');
    expect(result.manifestPersisted).toBe(true);
  });

  it('does not generate identity, prepare evidence or request sources for invalid configuration', async () => {
    const harness = makeOrchestrationHarness();

    const result = await runProbe(['--timeout-ms', '0'], harness.dependencies);

    expect(result).toMatchObject({
      exitCode: 2,
      executionId: null,
      executionDirectory: null,
      layerRecords: [],
      manifestPersisted: false,
    });
    expect(result.configurationError.name).toBe('ConfigurationError');
    expect(harness.dependencies.createExecutionId).not.toHaveBeenCalled();
    expect(
      harness.dependencies.prepareExecutionDirectory
    ).not.toHaveBeenCalled();
    expect(harness.dependencies.requestLayer).not.toHaveBeenCalled();
  });

  it('makes no requests when exclusive directory preparation fails', async () => {
    const harness = makeOrchestrationHarness({ failPrepare: true });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(2);
    expect(result.localFailure.operation).toBe('prepare execution directory');
    expect(result.localFailure.error.message).toBe(
      'directory preparation failed'
    );
    expect(harness.dependencies.requestLayer).not.toHaveBeenCalled();
    expect(harness.dependencies.writeLayerEvidence).not.toHaveBeenCalled();
    expect(harness.dependencies.writeExecutionRecord).not.toHaveBeenCalled();
  });

  it('uses distinct execution identities and passes the repository-root assumption explicitly', async () => {
    const harness = makeOrchestrationHarness();

    const first = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );
    const second = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(first.executionId).not.toBe(second.executionId);
    expect(
      harness.dependencies.prepareExecutionDirectory.mock.calls.map(
        ([options]) => options.repositoryRoot
      )
    ).toEqual(['test-owned-root', 'test-owned-root']);
    expect(first.executionDirectory).toContain(first.executionId);
    expect(second.executionDirectory).toContain(second.executionId);
  });

  it('defaults the evidence root to the required repository-root working directory', async () => {
    const harness = makeOrchestrationHarness();
    delete harness.dependencies.repositoryRoot;

    await runProbe(['--timeout-ms', '1250'], harness.dependencies);

    expect(
      harness.dependencies.prepareExecutionDirectory.mock.calls[0][0]
        .repositoryRoot
    ).toBe(process.cwd());
  });

  it('stops after layer persistence failure and preserves the earlier layer evidence', async () => {
    const harness = makeOrchestrationHarness({ failLayerId: 8 });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(2);
    expect(result.attemptedLayerIds).toEqual([1, 8]);
    expect(
      result.layerRecords.map(({ requestedLayerId }) => requestedLayerId)
    ).toEqual([1]);
    expect(result.failedLayerRecord.requestedLayerId).toBe(8);
    expect(
      harness.dependencies.requestLayer.mock.calls.map(
        ([options]) => options.requestedLayerId
      )
    ).toEqual([1, 8]);
    expect(harness.evidence.layerRecords.has(1)).toBe(true);
    expect(harness.evidence.bodyBytes.has(1)).toBe(true);
    expect(harness.evidence.layerRecords.has(8)).toBe(false);
    expect(harness.dependencies.writeExecutionRecord).not.toHaveBeenCalled();
    expect(result.manifestPersisted).toBe(false);
  });

  it('treats manifest persistence failure as local exit 2 after both layer records persist', async () => {
    const harness = makeOrchestrationHarness({ failManifest: true });

    const result = await runProbe(
      ['--timeout-ms', '1250'],
      harness.dependencies
    );

    expect(result.exitCode).toBe(2);
    expect(result.localFailure.operation).toBe('persist execution record');
    expect(result.executionRecord.exitCode).toBe(0);
    expect(result.manifestPersisted).toBe(false);
    expect(harness.evidence.layerRecords.size).toBe(2);
    expect(harness.evidence.executionRecord).toBeNull();
  });

  it('integrates real metadata and evidence modules with test-owned storage', async () => {
    const repositoryRoot = await makeTemporaryRoot();
    const persistenceEvents = [];
    const fileSystem = makeTrackingFileSystem(persistenceEvents);
    const layerOneBytes = encode(
      JSON.stringify({
        id: 1,
        name: '  Synthetic coast  ',
        type: 'Feature Layer',
      })
    );
    const layerEightBytes = encode(
      JSON.stringify({
        id: 1,
        name: 'Wrong layer response',
        type: 'Feature Layer',
      })
    );
    const outcomes = new Map([
      [
        1,
        {
          ...createRequestOutcome(1),
          bodyBytes: layerOneBytes,
          receivedByteCount: layerOneBytes.byteLength,
        },
      ],
      [
        8,
        {
          ...createRequestOutcome(8, { httpStatus: 503 }),
          bodyBytes: layerEightBytes,
          receivedByteCount: layerEightBytes.byteLength,
          findings: [
            {
              code: 'http_error',
              phase: 'request',
              message:
                'The HTTP response status 503 is outside the successful range.',
              errorName: null,
              errorMessage: null,
              errorCode: null,
              sourceDetails: null,
            },
          ],
        },
      ],
    ]);
    const requestCalls = [];
    const result = await runProbe(['--timeout-ms', '1250'], {
      createExecutionId: () => '00000000-0000-4000-8000-000000000011',
      now: jest
        .fn()
        .mockReturnValueOnce('2026-10-26T12:00:00.000Z')
        .mockReturnValueOnce('2026-10-26T12:00:02.000Z'),
      evidenceKind: 'synthetic',
      repositoryRoot,
      requestLayer: jest.fn(async ({ requestedLayerId }) => {
        requestCalls.push(requestedLayerId);
        return outcomes.get(requestedLayerId);
      }),
      evidenceDependencies: { fileSystem },
    });

    expect(result.exitCode).toBe(1);
    expect(result.manifestPersisted).toBe(true);
    expect(requestCalls).toEqual([1, 8]);
    expect(result.layerRecords).toHaveLength(2);
    const executionDirectory = result.executionDirectory;
    const layerOneRecord = JSON.parse(
      await fsPromises.readFile(
        path.join(executionDirectory, 'layer-1.json'),
        'utf8'
      )
    );
    const layerEightRecord = JSON.parse(
      await fsPromises.readFile(
        path.join(executionDirectory, 'layer-8.json'),
        'utf8'
      )
    );
    const manifest = JSON.parse(
      await fsPromises.readFile(
        path.join(executionDirectory, 'execution.json'),
        'utf8'
      )
    );

    expect(layerOneRecord).toMatchObject({
      executionId: result.executionId,
      evidenceKind: 'synthetic',
      requestedLayerId: 1,
      requestedUrl: layerUrls[1],
      responseUrl: 'https://response.example/layer/1',
      timeoutMs: 1250,
      lastObservedStage: 'body_complete',
      httpStatus: 200,
      contentType: 'application/json; charset=utf-8',
      bodyFile: 'layer-1-body.bin',
      receivedByteCount: layerOneBytes.byteLength,
      bodyComplete: true,
      decodingStatus: 'success',
      jsonParsingStatus: 'success',
      metadataValidation: { status: 'valid', reasons: [] },
      findings: [],
      metadata: {
        layerId: 1,
        layerName: '  Synthetic coast  ',
        layerType: 'Feature Layer',
      },
    });
    expect(layerEightRecord).toMatchObject({
      executionId: result.executionId,
      evidenceKind: 'synthetic',
      requestedLayerId: 8,
      requestedUrl: layerUrls[8],
      responseUrl: 'https://response.example/layer/8',
      timeoutMs: 1250,
      lastObservedStage: 'body_complete',
      httpStatus: 503,
      contentType: 'application/json; charset=utf-8',
      bodyFile: 'layer-8-body.bin',
      receivedByteCount: layerEightBytes.byteLength,
      bodyComplete: true,
      decodingStatus: 'success',
      jsonParsingStatus: 'success',
      metadataValidation: {
        status: 'invalid',
        reasons: ['http_status_not_successful', 'layer_id_mismatch'],
      },
      findings: [
        expect.objectContaining({ code: 'http_error', phase: 'request' }),
        expect.objectContaining({
          code: 'metadata_invalid',
          phase: 'metadata',
        }),
      ],
      metadata: { layerId: 1, layerName: 'Wrong layer response' },
    });
    expect(
      new Uint8Array(
        await fsPromises.readFile(
          path.join(executionDirectory, 'layer-1-body.bin')
        )
      )
    ).toEqual(layerOneBytes);
    expect(
      new Uint8Array(
        await fsPromises.readFile(
          path.join(executionDirectory, 'layer-8-body.bin')
        )
      )
    ).toEqual(layerEightBytes);
    expect(manifest).toMatchObject({
      executionId: result.executionId,
      evidenceKind: 'synthetic',
      exitCode: 1,
      layerRecords: [
        { requestedLayerId: 1, recordFile: 'layer-1.json' },
        { requestedLayerId: 8, recordFile: 'layer-8.json' },
      ],
    });
    expect(persistenceEvents.map(([, name]) => name)).toEqual([
      'layer-1-body.bin',
      'layer-1-body.bin',
      'layer-1.json',
      'layer-1.json',
      'layer-8-body.bin',
      'layer-8-body.bin',
      'layer-8.json',
      'layer-8.json',
      'execution.json',
      'execution.json',
    ]);
    const manifestOpenIndex = persistenceEvents.findIndex(
      ([event, name]) => event === 'open' && name === 'execution.json'
    );
    for (const layerName of ['layer-1.json', 'layer-8.json']) {
      const completedWriteIndex = persistenceEvents.findIndex(
        ([event, name]) => event === 'write-complete' && name === layerName
      );
      expect(completedWriteIndex).toBeLessThan(manifestOpenIndex);
    }
  });

  it('persists malformed JSON and ArcGIS access errors without losing source facts', async () => {
    const repositoryRoot = await makeTemporaryRoot();
    const malformedBytes = encode('{"id":1,');
    const arcgisDetails = {
      code: 403,
      message: 'Access denied by service policy',
    };
    const arcgisBytes = encode(JSON.stringify({ error: arcgisDetails }));
    const responseByUrl = new Map([
      [layerUrls[1], { status: 401, bodyBytes: malformedBytes }],
      [layerUrls[8], { status: 200, bodyBytes: arcgisBytes }],
    ]);
    const fetch = jest.fn(async (requestedUrl) => {
      const { status, bodyBytes } = responseByUrl.get(requestedUrl);
      let emitted = false;
      const reader = {
        read: async () => {
          if (emitted) return { done: true };
          emitted = true;
          return { done: false, value: new Uint8Array(bodyBytes) };
        },
        releaseLock: jest.fn(),
      };
      return {
        url: `https://response.example/layer/${requestedUrl.endsWith('/1?f=pjson') ? 1 : 8}`,
        status,
        headers: { get: () => 'application/json; charset=utf-8' },
        body: { getReader: () => reader },
      };
    });
    let monotonicTime = 0;
    const result = await runProbe(['--timeout-ms', '1250'], {
      createExecutionId: () => 'synthetic-access-limitations',
      now: jest
        .fn()
        .mockReturnValueOnce('2026-10-26T12:00:01.000Z')
        .mockReturnValueOnce('2026-10-26T12:00:02.000Z')
        .mockReturnValueOnce('2026-10-26T12:00:03.000Z'),
      monotonicNow: () => (monotonicTime += 1),
      evidenceKind: 'synthetic',
      repositoryRoot,
      requestLayer,
      requestDependencies: {
        fetch,
        now: jest
          .fn()
          .mockReturnValueOnce('2026-10-26T12:00:10.000Z')
          .mockReturnValueOnce('2026-10-26T12:00:20.000Z'),
        monotonicNow: () => (monotonicTime += 1),
        setTimer: jest.fn(() => ({ controlled: true })),
        clearTimer: jest.fn(),
      },
    });

    expect(result.exitCode).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    const [malformedRecord, arcgisRecord] = result.layerRecords;
    expect(malformedRecord).toMatchObject({
      httpStatus: 401,
      bodyComplete: true,
      jsonParsingStatus: 'failed',
      metadataValidation: { status: 'not_run', reasons: [] },
      findings: [
        expect.objectContaining({ code: 'http_error', phase: 'request' }),
        expect.objectContaining({ code: 'json_parse_failed', phase: 'json' }),
      ],
    });
    expect(arcgisRecord).toMatchObject({
      httpStatus: 200,
      jsonParsingStatus: 'success',
      metadataValidation: {
        status: 'invalid',
        reasons: expect.arrayContaining(['arcgis_error_present']),
      },
      findings: [
        expect.objectContaining({
          code: 'arcgis_error',
          sourceDetails: arcgisDetails,
        }),
        expect.objectContaining({ code: 'metadata_invalid' }),
      ],
    });
    for (const [record, expectedBody] of [
      [malformedRecord, malformedBytes],
      [arcgisRecord, arcgisBytes],
    ]) {
      expect(
        new Uint8Array(
          await fsPromises.readFile(
            path.join(result.executionDirectory, record.bodyFile)
          )
        )
      ).toEqual(expectedBody);
      const persistedRecord = JSON.parse(
        await fsPromises.readFile(
          path.join(
            result.executionDirectory,
            `layer-${record.requestedLayerId}.json`
          ),
          'utf8'
        )
      );
      expect(persistedRecord.findings).toEqual(record.findings);
    }

    const report = formatProbeResult(result);
    expect(report).toContain('Access limitation to assess: HTTP 401 observed.');
    expect(report).toContain(
      'Access limitation to assess: ArcGIS error code 403 observed.'
    );
    expect(report).toContain(
      'The cause and authentication mechanism are not established.'
    );
    expect(report).not.toContain('authentication is required');
    expect(report).not.toContain('Access denied by service policy');
  });

  it('preserves temporal source values in raw bytes separately from consultation time', async () => {
    const repositoryRoot = await makeTemporaryRoot();
    const sourceDate = '2024-03-01';
    const firstBody = encode(
      JSON.stringify({
        id: 1,
        name: 'Layer 1',
        type: 'Feature Layer',
        sourceDate,
      })
    );
    const secondBody = encode(
      JSON.stringify({ id: 8, name: 'Layer 8', type: 'Feature Layer' })
    );
    const result = await runProbe(['--timeout-ms', '1250'], {
      createExecutionId: () => 'synthetic-date-preservation',
      now: jest
        .fn()
        .mockReturnValueOnce('2026-10-26T12:00:00.000Z')
        .mockReturnValueOnce('2026-10-26T12:00:02.000Z'),
      evidenceKind: 'synthetic',
      repositoryRoot,
      requestLayer: jest.fn(async ({ requestedLayerId }) => ({
        ...createRequestOutcome(requestedLayerId, {
          root:
            requestedLayerId === 1
              ? {
                  id: 1,
                  name: 'Layer 1',
                  type: 'Feature Layer',
                  sourceDate,
                }
              : { id: 8, name: 'Layer 8', type: 'Feature Layer' },
        }),
        bodyBytes: requestedLayerId === 1 ? firstBody : secondBody,
        receivedByteCount:
          requestedLayerId === 1 ? firstBody.byteLength : secondBody.byteLength,
      })),
    });

    expect(result.exitCode).toBe(0);
    const [firstRecord, secondRecord] = result.layerRecords;
    expect(firstRecord.consultedAt).toBe('2026-10-26T12:00:01.000Z');
    expect(firstRecord.consultedAt).not.toBe(sourceDate);
    expect(firstRecord.metadata).not.toHaveProperty('sourceDate');
    expect(firstRecord).not.toHaveProperty('sourceDate');
    expect(secondRecord.consultedAt).toBe('2026-10-26T12:00:08.000Z');
    expect(secondRecord.metadata).not.toHaveProperty('sourceDate');
    for (const [record, expectedBody] of [
      [firstRecord, firstBody],
      [secondRecord, secondBody],
    ]) {
      expect(
        new Uint8Array(
          await fsPromises.readFile(
            path.join(result.executionDirectory, record.bodyFile)
          )
        )
      ).toEqual(expectedBody);
    }
    expect(
      JSON.parse(
        await fsPromises.readFile(
          path.join(result.executionDirectory, 'execution.json'),
          'utf8'
        )
      )
    ).toMatchObject({
      startedAt: '2026-10-26T12:00:00.000Z',
      finishedAt: '2026-10-26T12:00:02.000Z',
    });
  });

  it('retains distinct repeated synthetic executions without orchestration retries or inferred causes', async () => {
    const repositoryRoot = await makeTemporaryRoot();
    const executionIds = [
      '00000000-0000-4000-8000-000000000021',
      '00000000-0000-4000-8000-000000000022',
    ];
    const requestCalls = [];
    const requestFailure = {
      code: 'request_failed',
      phase: 'request',
      message: 'The HTTP request failed before a response was received.',
      errorName: 'TypeError',
      errorMessage: 'controlled fetch rejection',
      errorCode: null,
      sourceDetails: null,
    };
    const requestLayerMock = jest.fn(
      async ({ requestedLayerId, timeoutMs }) => {
        requestCalls.push({ requestedLayerId, timeoutMs });
        return requestedLayerId === 1
          ? createRequestOutcome(1, {
              responseReceived: false,
              findings: [requestFailure],
            })
          : createRequestOutcome(8);
      }
    );
    let timestamp = 0;
    const dependencies = {
      createExecutionId: () => executionIds.shift(),
      now: () =>
        `2026-10-26T12:00:${String(timestamp++).padStart(2, '0')}.000Z`,
      evidenceKind: 'synthetic',
      repositoryRoot,
      requestLayer: requestLayerMock,
    };

    const first = await runProbe(['--timeout-ms', '1250'], dependencies);
    const firstLayerOneBefore = await fsPromises.readFile(
      path.join(first.executionDirectory, 'layer-1.json'),
      'utf8'
    );
    const second = await runProbe(['--timeout-ms', '1250'], dependencies);

    expect(first.exitCode).toBe(1);
    expect(second.exitCode).toBe(1);
    expect(first.executionId).not.toBe(second.executionId);
    expect(first.executionDirectory).not.toBe(second.executionDirectory);
    expect(requestLayerMock).toHaveBeenCalledTimes(4);
    expect(requestCalls).toEqual([
      { requestedLayerId: 1, timeoutMs: 1250 },
      { requestedLayerId: 8, timeoutMs: 1250 },
      { requestedLayerId: 1, timeoutMs: 1250 },
      { requestedLayerId: 8, timeoutMs: 1250 },
    ]);
    for (const result of [first, second]) {
      const persistedFailure = JSON.parse(
        await fsPromises.readFile(
          path.join(result.executionDirectory, 'layer-1.json'),
          'utf8'
        )
      );
      expect(persistedFailure.findings).toEqual([requestFailure]);
      expect(persistedFailure).toMatchObject({
        responseUrl: null,
        httpStatus: null,
        contentType: null,
        bodyFile: null,
        metadataValidation: { status: 'not_run', reasons: [] },
      });
      expect(JSON.stringify(persistedFailure)).not.toMatch(
        /DNS|TLS|hosting|server outage/i
      );
    }
    expect(
      await fsPromises.readFile(
        path.join(first.executionDirectory, 'layer-1.json'),
        'utf8'
      )
    ).toBe(firstLayerOneBefore);
    expect(
      await fsPromises.readFile(
        path.join(first.executionDirectory, 'execution.json'),
        'utf8'
      )
    ).toContain(first.executionId);
    expect(
      await fsPromises.readFile(
        path.join(second.executionDirectory, 'execution.json'),
        'utf8'
      )
    ).toContain(second.executionId);
  });

  it('does not write a manifest or fabricate layer 8 after real layer 1 persistence fails', async () => {
    const repositoryRoot = await makeTemporaryRoot();
    const persistenceEvents = [];
    const fileSystem = makeTrackingFileSystem(
      persistenceEvents,
      'layer-1-body.bin'
    );
    const requestCalls = [];
    const result = await runProbe(['--timeout-ms', '1250'], {
      createExecutionId: () => '00000000-0000-4000-8000-000000000012',
      evidenceKind: 'synthetic',
      repositoryRoot,
      requestLayer: jest.fn(async ({ requestedLayerId }) => {
        requestCalls.push(requestedLayerId);
        return createRequestOutcome(requestedLayerId);
      }),
      evidenceDependencies: { fileSystem },
    });

    expect(result.exitCode).toBe(2);
    expect(result.localFailure.operation).toBe('persist layer evidence');
    expect(result.manifestPersisted).toBe(false);
    expect(result.attemptedLayerIds).toEqual([1]);
    expect(result.layerRecords).toEqual([]);
    expect(result.failedLayerRecord.requestedLayerId).toBe(1);
    expect(requestCalls).toEqual([1]);
    expect(
      persistenceEvents.some(([, name]) => name === 'execution.json')
    ).toBe(false);
    expect(persistenceEvents.some(([, name]) => name === 'layer-8.json')).toBe(
      false
    );
    expect(await fsPromises.readdir(result.executionDirectory)).toEqual([]);
  });

  it('retains existing parser behavior and remains import-safe', () => {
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
      importedModule = jest.requireActual('../sernanp-metadata-probe-core.js');
    });

    expect(importedModule.parseArguments(['--timeout-ms', '0009'])).toEqual({
      ok: true,
      help: false,
      timeoutMs: 9,
    });
    expect(importedModule.runProbe).toEqual(expect.any(Function));
    expect(fetch).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
    expect(printSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
    expect(filesystemSpies.every((spy) => !spy.mock.calls.length)).toBe(true);
  });
});

describe('CLI reporting and direct invocation', () => {
  it('prints standalone help and exits 0 without invoking probe dependencies', async () => {
    const writeStdout = jest.fn();
    const writeStderr = jest.fn();
    const writeProgress = jest.fn();
    const requestLayer = jest.fn();
    const prepareExecutionDirectory = jest.fn();

    const result = await runCli(['--help'], {
      writeStdout,
      writeStderr,
      writeProgress,
      requestLayer,
      prepareExecutionDirectory,
    });

    expect(result.exitCode).toBe(0);
    expect(writeStdout).toHaveBeenCalledWith(
      expect.stringContaining('--timeout-ms <milliseconds>')
    );
    expect(writeStderr).not.toHaveBeenCalled();
    expect(writeProgress).not.toHaveBeenCalled();
    expect(requestLayer).not.toHaveBeenCalled();
    expect(prepareExecutionDirectory).not.toHaveBeenCalled();
  });

  it('explains invalid arguments and exits 2 before requests or evidence', async () => {
    const writeStdout = jest.fn();
    const writeStderr = jest.fn();
    const writeProgress = jest.fn();
    const requestLayer = jest.fn();
    const prepareExecutionDirectory = jest.fn();

    const result = await runCli(['--timeout-ms', '0'], {
      writeStdout,
      writeStderr,
      writeProgress,
      requestLayer,
      prepareExecutionDirectory,
    });

    expect(result.exitCode).toBe(2);
    expect(writeStderr).toHaveBeenCalledWith(
      expect.stringContaining('Timeout must be an integer')
    );
    expect(writeStdout).not.toHaveBeenCalled();
    expect(writeProgress).not.toHaveBeenCalled();
    expect(requestLayer).not.toHaveBeenCalled();
    expect(prepareExecutionDirectory).not.toHaveBeenCalled();
  });

  it.each([
    ['two valid outcomes', new Map(), 0],
    [
      'a persisted non-valid source outcome',
      new Map([[8, createRequestOutcome(8, { httpStatus: 503 })]]),
      1,
    ],
  ])('reports %s with exit %i', async (_description, outcomes, exitCode) => {
    const harness = makeOrchestrationHarness({ outcomes });
    const writeStdout = jest.fn();
    const writeStderr = jest.fn();
    const writeProgress = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout,
      writeStderr,
      writeProgress,
    });

    expect(result.exitCode).toBe(exitCode);
    expect(result.manifestPersisted).toBe(true);
    expect(writeStderr).not.toHaveBeenCalled();
    expect(writeStdout).toHaveBeenCalledWith(
      expect.stringContaining(`Execution ID: ${result.executionId}`)
    );
    expect(writeStdout).toHaveBeenCalledWith(
      expect.stringContaining(`Evidence location: ${result.executionDirectory}`)
    );
    expect(writeStdout).toHaveBeenCalledWith(
      expect.stringContaining('Layer 1: metadata valid')
    );
    if (exitCode === 1) {
      expect(writeStdout).toHaveBeenCalledWith(
        expect.stringContaining('Layer 8: metadata invalid; HTTP 503')
      );
    }
    expect(writeStdout.mock.calls[0][0]).not.toMatch(
      /territorial coverage|thematic coverage|district coverage|spatial[- ]quer(?:y|ies)|risk(?: assessment| severity)?|purchase safety|absence of risk/i
    );
    expect(writeStdout.mock.calls[0][0]).not.toContain('Synthetic layer 1');
  });

  it('prints bounded runtime diagnostics without bodies, credentials or proxy URLs', async () => {
    const bodyMarker = 'PRIVATE-RESPONSE-BODY-CANARY';
    const unsafeFetchMessage =
      'fetch failed at https://proxy-user:proxy-password@proxy.example/connect?token=query-secret';
    const unsafeBodyMessage =
      'stream failed token=body-secret authorization=Bearer auth-secret';
    const fetchError = {
      name: 'TypeError',
      message: unsafeFetchMessage,
      code: null,
      cause: {
        name: 'Error',
        message: 'connect ECONNRESET',
        code: 'ECONNRESET',
        cause: null,
      },
    };
    const bodyError = {
      name: 'Error',
      message: unsafeBodyMessage,
      code: 'ERR_STREAM_FAILURE',
      cause: null,
    };
    const requestFailure = {
      code: 'request_failed',
      phase: 'request',
      message: 'The HTTP request failed before a response was received.',
      errorName: 'TypeError',
      errorMessage: unsafeFetchMessage,
      errorCode: null,
      sourceDetails: null,
    };
    const bodyFailure = {
      code: 'body_read_failed',
      phase: 'body',
      message: 'The response body could not be read completely.',
      errorName: 'Error',
      errorMessage: unsafeBodyMessage,
      errorCode: 'ERR_STREAM_FAILURE',
      sourceDetails: null,
    };
    const harness = makeOrchestrationHarness({
      outcomes: new Map([
        [
          1,
          createRequestOutcome(1, {
            responseReceived: false,
            findings: [requestFailure],
            runtimeError: fetchError,
          }),
        ],
        [
          8,
          createRequestOutcome(8, {
            root: {
              id: 8,
              name: 'Layer 8',
              type: 'Feature Layer',
              opaque: bodyMarker,
            },
            bodyComplete: false,
            findings: [bodyFailure],
            runtimeError: bodyError,
          }),
        ],
      ]),
    });
    const writeStdout = jest.fn();
    const writeStderr = jest.fn();
    const writeProgress = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout,
      writeStderr,
      writeProgress,
    });

    expect(result.exitCode).toBe(1);
    expect(result.runtimeDiagnostics).toHaveLength(2);
    const report = writeStdout.mock.calls[0][0];
    expect(report).toContain('name=TypeError');
    expect(report).toContain('message=fetch failed at [URL redacted]');
    expect(report).toContain('code=ECONNRESET');
    expect(report).toContain('message=stream failed token=[REDACTED]');
    expect(report).toContain('authorization=[REDACTED]');
    expect(report).toContain(
      'recognized credential/token patterns are redacted'
    );
    expect(report).toContain(
      'do not establish a DNS, TLS, network, server or infrastructure cause'
    );
    expect(report).not.toContain(bodyMarker);
    expect(report).not.toContain('proxy-user');
    expect(report).not.toContain('proxy-password');
    expect(report).not.toContain('proxy.example');
    expect(report).not.toContain('query-secret');
    expect(report).not.toContain('body-secret');
    expect(report).not.toContain('auth-secret');
    const persistedLayerOne = harness.evidence.layerRecords.get(1);
    const persistedLayerEight = harness.evidence.layerRecords.get(8);
    expect(persistedLayerOne).not.toHaveProperty('runtimeError');
    expect(persistedLayerEight).not.toHaveProperty('runtimeError');
    expect(persistedLayerOne.findings[0]).not.toHaveProperty('cause');
    expect(persistedLayerEight.findings[0]).not.toHaveProperty('cause');
    expect(harness.evidence.executionRecord).not.toHaveProperty(
      'runtimeDiagnostics'
    );
  });

  it('reports local persistence failure as exit 2 without claiming a saved manifest', async () => {
    const harness = makeOrchestrationHarness({ failManifest: true });
    const writeStdout = jest.fn();
    const writeStderr = jest.fn();
    const writeProgress = jest.fn();

    const result = await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout,
      writeStderr,
      writeProgress,
    });

    expect(result.exitCode).toBe(2);
    expect(result.manifestPersisted).toBe(false);
    expect(writeStdout).not.toHaveBeenCalled();
    expect(writeStderr).toHaveBeenCalledWith(
      expect.stringContaining('Local failure during persist execution record')
    );
    expect(writeStderr).toHaveBeenCalledWith(
      expect.not.stringMatching(
        /execution\.json.*persisted|evidence set saved/i
      )
    );
  });

  it('propagates a final output writer failure after evidence has persisted', async () => {
    const harness = makeOrchestrationHarness();
    const outputError = new Error('stdout is unavailable');
    const writeStdout = jest.fn(() => {
      throw outputError;
    });
    const writeStderr = jest.fn();

    await expect(
      runCli(['--timeout-ms', '1250'], {
        ...harness.dependencies,
        writeStdout,
        writeStderr,
        writeProgress: jest.fn(),
      })
    ).rejects.toBe(outputError);

    expect(harness.evidence.layerRecords.size).toBe(2);
    expect(harness.evidence.executionRecord).not.toBeNull();
    expect(writeStdout).toHaveBeenCalledTimes(1);
    expect(writeStderr).not.toHaveBeenCalled();
  });

  it('passes the configured repository root to orchestration dependencies', async () => {
    const harness = makeOrchestrationHarness();

    await runCli(['--timeout-ms', '1250'], {
      ...harness.dependencies,
      writeStdout: jest.fn(),
      writeStderr: jest.fn(),
      writeProgress: jest.fn(),
    });

    expect(harness.dependencies.prepareExecutionDirectory).toHaveBeenCalledWith(
      expect.objectContaining({ repositoryRoot: 'test-owned-root' })
    );
  });

  it('runs direct help from a test-owned working directory', async () => {
    const workingDirectory = await makeTemporaryRoot();
    const scriptPath = path.resolve(
      process.cwd(),
      'scripts',
      'sernanp-metadata-probe.js'
    );
    const help = spawnSync(process.execPath, [scriptPath, '--help'], {
      cwd: workingDirectory,
      encoding: 'utf8',
      timeout: 5000,
    });

    expect(help.error).toBeUndefined();
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('--timeout-ms <milliseconds>');
    expect(help.stderr).toBe('');
    expect(await fsPromises.readdir(workingDirectory)).toEqual([]);
  });

  it('keeps a same-named importing entry script side-effect free', async () => {
    const temporaryRoot = await makeTemporaryRoot();
    const workingDirectory = await makeTemporaryRoot();
    const scriptDirectory = path.join(temporaryRoot, 'scripts');
    await fsPromises.mkdir(scriptDirectory);
    const lookalikeEntry = path.join(
      scriptDirectory,
      'sernanp-metadata-probe.js'
    );
    const actualModulePath = path.resolve(
      process.cwd(),
      'scripts',
      'sernanp-metadata-probe.js'
    );
    const actualModuleUrl = pathToFileURL(actualModulePath).href;
    await fsPromises.writeFile(
      lookalikeEntry,
      `await import(${JSON.stringify(actualModuleUrl)});\n`
    );

    const imported = spawnSync(process.execPath, [lookalikeEntry], {
      cwd: workingDirectory,
      encoding: 'utf8',
      timeout: 5000,
    });

    expect(imported.error).toBeUndefined();
    expect(imported.status).toBe(0);
    expect(imported.stdout).toBe('');
    expect(imported.stderr).toBe('');
    expect(await fsPromises.readdir(scriptDirectory)).toEqual([
      'sernanp-metadata-probe.js',
    ]);
    expect(await fsPromises.readdir(workingDirectory)).toEqual([]);
    await expect(
      fsPromises.access(path.join(temporaryRoot, 'evidence'))
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('rejects invalid direct arguments without creating evidence', async () => {
    const workingDirectory = await makeTemporaryRoot();
    const scriptPath = path.resolve(
      process.cwd(),
      'scripts',
      'sernanp-metadata-probe.js'
    );
    const invalid = spawnSync(
      process.execPath,
      [scriptPath, '--timeout-ms', '0'],
      { cwd: workingDirectory, encoding: 'utf8', timeout: 5000 }
    );

    expect(invalid.error).toBeUndefined();
    expect(invalid.status).toBe(2);
    expect(invalid.stderr).toContain('Configuration error:');
    expect(await fsPromises.readdir(workingDirectory)).toEqual([]);
  });

  it('formats local operation, path and original cause context', () => {
    const error = new Error('write refused', {
      cause: new Error('disk full'),
    });
    error.path = 'C:\\temporary\\execution.json';

    expect(
      formatProbeResult({
        exitCode: 2,
        localFailure: { operation: 'persist execution record', error },
        executionId: 'execution-1',
        executionDirectory: 'C:\\temporary',
        layerRecords: [],
        manifestPersisted: false,
      })
    ).toContain(
      'Local failure during persist execution record: write refused (path: C:\\temporary\\execution.json; cause: disk full)'
    );
  });
});
