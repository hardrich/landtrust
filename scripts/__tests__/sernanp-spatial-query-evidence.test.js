import {
  access,
  mkdtemp,
  mkdir,
  open,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import os from 'node:os';
import path from 'node:path';
import {
  prepareStageDirectory,
  writeExecutionRecord,
  writeLayerEvidence,
} from '../sernanp-spatial-query-evidence.js';

const makeLayerRecord = (
  requestedLayerId,
  {
    stageRunId = 'synthetic-stage',
    bodyBytes = null,
    bodyComplete = false,
    httpStatus = 200,
    candidateGeometryFile = null,
    acquisitionOutcome,
    candidateObservationStatus,
    returnedFeatureCount,
    decodingStatus,
    jsonParsingStatus,
    responseShapeStatus,
    candidateIdentityStatus,
    requestedAttributePresence,
    featureStructuralObservations,
    candidateObjectId,
    anpNombValue,
    requestFindings,
    bodyFindings,
    candidateSetTransferState,
    acquisitionFindings,
  } = {}
) => {
  const noResponse = bodyBytes === null;
  const incompleteBody = !noResponse && !bodyComplete;
  const resolvedDecodingStatus =
    decodingStatus ?? (noResponse || incompleteBody ? 'not_run' : 'success');
  const resolvedJsonParsingStatus =
    jsonParsingStatus ?? (noResponse || incompleteBody ? 'not_run' : 'success');
  const resolvedResponseShapeStatus =
    responseShapeStatus ?? (noResponse || incompleteBody ? 'not_run' : 'valid');
  const interpretationNotRun =
    noResponse || incompleteBody || resolvedJsonParsingStatus !== 'success';
  const resolvedAcquisitionOutcome =
    acquisitionOutcome ??
    (noResponse
      ? 'request_failed'
      : incompleteBody
        ? 'body_read_failed'
        : 'candidate_observed');
  const observedStructure = {
    featureIndex: 0,
    geometryMemberKind: 'object',
    spatialReferencePresence: true,
    spatialReferenceValue: { wkid: 4326 },
    ringsMemberKind: 'array',
    ringCount: 0,
    coordinatePositionCount: 0,
    positionDimensions: [],
    extent: null,
  };

  if (!noResponse && !incompleteBody && acquisitionOutcome === undefined) {
    throw new Error('Complete-body fixtures must specify acquisitionOutcome.');
  }

  return {
    stageRunId,
    evidenceKind: 'synthetic',
    stage: 'candidate_acquisition',
    requestedLayerId,
    requestedUrl: `https://example.test/MapServer/${requestedLayerId}/query`,
    requestParameters: { where: '1=1', resultRecordCount: 1 },
    responseUrl: bodyBytes === null ? null : 'https://example.test/response',
    consultedAt: '2026-10-30T00:00:00.000Z',
    timeoutMs: 1000,
    elapsedMs: 5,
    lastObservedStage: noResponse
      ? 'no_response'
      : incompleteBody
        ? 'headers_received'
        : 'body_complete',
    httpStatus: noResponse ? null : httpStatus,
    contentType: noResponse ? null : 'application/json',
    bodyFile: noResponse ? null : `layer-${requestedLayerId}-body.bin`,
    receivedByteCount: bodyBytes?.byteLength ?? 0,
    preservedByteCount: bodyBytes?.byteLength ?? 0,
    responseByteThreshold: 16 * 1024 * 1024,
    byteThresholdScope: 'not_reached',
    responseThresholdOvershootByteCount: 0,
    stageThresholdOvershootByteCount: 0,
    bodyComplete,
    captureStatus: noResponse
      ? 'not_received'
      : incompleteBody
        ? 'interrupted'
        : 'complete',
    requestFindings:
      requestFindings ??
      (noResponse
        ? [{ code: 'request_failed', message: 'Synthetic request failure.' }]
        : []),
    bodyFindings:
      bodyFindings ??
      (incompleteBody
        ? [
            {
              code: 'body_read_failed',
              message: 'Synthetic body read failure.',
            },
          ]
        : []),
    persistenceStatus: 'persisted',
    candidateSetTransferState: candidateSetTransferState ?? {
      propertyPresent: false,
      state: interpretationNotRun ? 'not_run' : 'absent',
      rawValue: null,
    },
    decodingStatus: resolvedDecodingStatus,
    jsonParsingStatus: resolvedJsonParsingStatus,
    responseShapeStatus: resolvedResponseShapeStatus,
    candidateObservationStatus:
      candidateObservationStatus ??
      (noResponse
        ? 'unavailable'
        : incompleteBody
          ? 'incomplete'
          : interpretationNotRun
            ? 'unavailable'
            : 'one_feature_observed'),
    acquisitionOutcome: resolvedAcquisitionOutcome,
    candidatePackageId: null,
    returnedFeatureCount:
      returnedFeatureCount ?? (interpretationNotRun ? null : 1),
    candidateObjectId: candidateObjectId ?? (interpretationNotRun ? null : 42),
    candidateIdentityStatus:
      candidateIdentityStatus ?? (interpretationNotRun ? 'not_run' : 'present'),
    anpNombValue:
      anpNombValue ?? (interpretationNotRun ? null : 'Synthetic value'),
    requestedAttributePresence:
      requestedAttributePresence ??
      (interpretationNotRun ? null : { objectid: true, anp_nomb: true }),
    candidateGeometryFile,
    featureStructuralObservations:
      featureStructuralObservations ??
      (interpretationNotRun ? null : [observedStructure]),
    acquisitionFindings:
      acquisitionFindings ??
      (resolvedAcquisitionOutcome === 'decoding_failed' ||
      resolvedAcquisitionOutcome === 'json_parse_failed'
        ? [
            {
              code: resolvedAcquisitionOutcome,
              message: `Synthetic ${resolvedAcquisitionOutcome} outcome.`,
            },
          ]
        : []),
  };
};

const makeExecutionRecord = (
  stageRunId,
  layerRecords,
  stageBytesReceived,
  {
    stageStatus = 'complete',
    stageCriterionStatus = 'passed',
    cliExitCode = null,
    timeoutMs = 1000,
  } = {}
) => ({
  schemaVersion: '1.0.0',
  stageRunId,
  evidenceKind: 'synthetic',
  stage: 'candidate_acquisition',
  authorizationId: null,
  startedAt: '2026-10-30T00:00:00.000Z',
  finishedAt: '2026-10-30T00:00:01.000Z',
  timeoutMs,
  layerRecords,
  stageStatus,
  stageCriterionStatus,
  cliExitCode,
  attemptedLayerIds: layerRecords.map(
    ({ requestedLayerId }) => requestedLayerId
  ),
  stageByteThreshold: 32 * 1024 * 1024,
  stageBytesReceived,
  stageThresholdOvershootByteCount: 0,
  stageByteThresholdReached: false,
});

const makeCandidateBodyBytes = (
  featureCount = 1,
  attributes = { objectid: 42, anp_nomb: 'Synthetic value' }
) =>
  Buffer.from(
    JSON.stringify({
      features: Array.from({ length: featureCount }, () => ({
        attributes,
        geometry: { spatialReference: { wkid: 4326 }, rings: [] },
      })),
    })
  );

const makeArcGisErrorBodyBytes = () =>
  Buffer.from(
    JSON.stringify({
      error: { code: 500, message: 'Synthetic ArcGIS error.' },
      features: [
        {
          attributes: { objectid: 42, anp_nomb: 'Synthetic value' },
          geometry: { spatialReference: { wkid: 4326 }, rings: [] },
        },
      ],
    })
  );

describe('Feature 003 evidence persistence', () => {
  let ownedRoots = [];

  const createOwnedRoot = async () => {
    const root = await mkdtemp(
      path.join(os.tmpdir(), 'landtrust-spatial-evidence-')
    );
    ownedRoots.push(root);
    return root;
  };

  const prepareDirectory = async (
    repositoryRoot,
    stageRunId = 'synthetic-stage'
  ) => prepareStageDirectory({ stageRunId, repositoryRoot });

  const writeOpenedFileSystem = (events = [], overrides = {}) => ({
    open: async (filePath, flags) => {
      events.push(`open:${path.basename(filePath)}:${flags}`);
      const handle = await open(filePath, flags);
      return {
        writeFile: async (contents) => {
          events.push(`write:${path.basename(filePath)}`);
          return handle.writeFile(contents);
        },
        close: async () => {
          events.push(`close:${path.basename(filePath)}`);
          return handle.close();
        },
        ...overrides.handle?.(filePath, handle),
      };
    },
  });

  const expectExclusiveCompletedWrites = (events) => {
    const openedFiles = events
      .filter((event) => event.startsWith('open:'))
      .map((event) => event.split(':'));
    expect(openedFiles.every(([, , flags]) => flags === 'wx')).toBe(true);
    for (const [, filename] of openedFiles) {
      const openIndex = events.indexOf(`open:${filename}:wx`);
      const writeIndex = events.indexOf(`write:${filename}`, openIndex + 1);
      const closeIndex = events.indexOf(`close:${filename}`, writeIndex + 1);
      expect(writeIndex).toBeGreaterThan(openIndex);
      expect(closeIndex).toBeGreaterThan(writeIndex);
    }
  };

  afterEach(async () => {
    await Promise.all(
      ownedRoots.map((root) => rm(root, { recursive: true, force: true }))
    );
    ownedRoots = [];
  });

  it('creates the stage directory exclusively under the Feature 003 root', async () => {
    const repositoryRoot = await createOwnedRoot();
    const calls = [];
    const fileSystem = {
      mkdir: async (directoryPath, options) => {
        calls.push({ directoryPath, options });
        return mkdir(directoryPath, options);
      },
    };

    const stageDirectory = await prepareStageDirectory({
      stageRunId: 'stage-123',
      repositoryRoot,
      fileSystem,
    });
    const expectedParent = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp-spatial-query'
    );

    expect(stageDirectory).toBe(path.join(expectedParent, 'stage-123'));
    expect(calls).toEqual([
      { directoryPath: expectedParent, options: { recursive: true } },
      {
        directoryPath: stageDirectory,
        options: { recursive: false },
      },
    ]);
    await expect(
      prepareStageDirectory({ stageRunId: '../escape', repositoryRoot })
    ).rejects.toBeDefined();
    await expect(
      access(path.join(repositoryRoot, 'evidence', 'local', 'escape'))
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('preserves the original cause and path when evidence-root creation fails', async () => {
    const repositoryRoot = await createOwnedRoot();
    const originalError = Object.assign(
      new Error('controlled evidence-root failure'),
      { code: 'EIO' }
    );
    const calls = [];
    const fileSystem = {
      mkdir: async (directoryPath, options) => {
        calls.push({ directoryPath, options });
        throw originalError;
      },
    };
    const evidenceRoot = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp-spatial-query'
    );

    await expect(
      prepareStageDirectory({
        stageRunId: 'failed-stage',
        repositoryRoot,
        fileSystem,
      })
    ).rejects.toMatchObject({
      name: 'EvidenceDirectoryError',
      code: 'EIO',
      path: evidenceRoot,
      operation: 'prepare Feature 003 evidence root',
      cause: originalError,
    });
    expect(calls).toEqual([
      { directoryPath: evidenceRoot, options: { recursive: true } },
    ]);
  });

  it('preserves an existing stage directory and its contents on collision', async () => {
    const repositoryRoot = await createOwnedRoot();
    const existingDirectory = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp-spatial-query',
      'existing-stage'
    );
    await mkdir(existingDirectory, { recursive: true });
    await writeFile(
      path.join(existingDirectory, 'sentinel.txt'),
      'keep',
      'utf8'
    );

    await expect(
      prepareStageDirectory({
        stageRunId: 'existing-stage',
        repositoryRoot,
      })
    ).rejects.toMatchObject({
      name: 'EvidenceDirectoryError',
      code: 'EEXIST',
      path: existingDirectory,
      cause: expect.objectContaining({ code: 'EEXIST' }),
    });
    expect(
      await readFile(path.join(existingDirectory, 'sentinel.txt'), 'utf8')
    ).toBe('keep');
  });

  it('rejects escaping layer and manifest references before writing files', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyBytes = makeCandidateBodyBytes();
    const escapingLayerRecord = makeLayerRecord(1, {
      bodyBytes,
      bodyComplete: true,
      candidateGeometryFile: '../outside.json',
      acquisitionOutcome: 'candidate_observed',
      candidateObservationStatus: 'one_feature_observed',
    });
    const writeCalls = [];
    const fileSystem = {
      open: async (filePath, flags) => {
        writeCalls.push({ filePath, flags });
        return open(filePath, flags);
      },
    };

    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: escapingLayerRecord,
        bodyBytes,
        candidateGeometrySnapshot: { geometry: { rings: [] } },
        fileSystem,
      })
    ).rejects.toThrow('layerRecord.candidateGeometryFile');
    const escapingManifest = makeExecutionRecord(
      'synthetic-stage',
      [{ requestedLayerId: 1, recordFile: '../outside.json' }],
      0,
      {
        stageStatus: 'source_outcome_incomplete',
        stageCriterionStatus: 'not_passed',
        cliExitCode: 1,
      }
    );
    await expect(
      writeExecutionRecord({
        stageDirectory,
        executionRecord: escapingManifest,
        fileSystem,
      })
    ).rejects.toThrow('fixed layer filenames');

    expect(writeCalls).toEqual([]);
    expect(await readdir(stageDirectory)).toEqual([]);
  });

  it.each([
    [1, new Uint8Array([0, 255, 1]), 'decoding_failed', 'failed', 'not_run'],
    [8, new Uint8Array([9, 0, 8]), 'json_parse_failed', 'success', 'failed'],
    [1, new Uint8Array(), 'json_parse_failed', 'success', 'failed'],
  ])(
    'writes exact bytes for layer %s with the stated complete-body outcome',
    async (
      layerId,
      bodyBytes,
      acquisitionOutcome,
      decodingStatus,
      jsonParsingStatus
    ) => {
      const repositoryRoot = await createOwnedRoot();
      const stageDirectory = await prepareDirectory(repositoryRoot);
      const layerRecord = makeLayerRecord(layerId, {
        bodyBytes,
        bodyComplete: true,
        acquisitionOutcome,
        candidateObservationStatus: 'unavailable',
        returnedFeatureCount: null,
        decodingStatus,
        jsonParsingStatus,
        responseShapeStatus: 'not_run',
        candidateIdentityStatus: 'not_run',
        requestedAttributePresence: null,
        featureStructuralObservations: null,
      });

      await writeLayerEvidence({ stageDirectory, layerRecord, bodyBytes });

      expect(
        new Uint8Array(
          await readFile(path.join(stageDirectory, `layer-${layerId}-body.bin`))
        )
      ).toEqual(bodyBytes);
      expect(
        JSON.parse(
          await readFile(
            path.join(stageDirectory, `layer-${layerId}.json`),
            'utf8'
          )
        )
      ).toEqual(layerRecord);
    }
  );

  it('writes incomplete response bytes unchanged and writes no body for no response', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const partialBytes = new Uint8Array([0x7b, 0xff]);
    const incompleteRecord = makeLayerRecord(1, {
      bodyBytes: partialBytes,
      bodyComplete: false,
      acquisitionOutcome: 'body_read_failed',
      candidateObservationStatus: 'incomplete',
    });
    await writeLayerEvidence({
      stageDirectory,
      layerRecord: incompleteRecord,
      bodyBytes: partialBytes,
    });
    expect(incompleteRecord).toMatchObject({
      lastObservedStage: 'headers_received',
      captureStatus: 'interrupted',
      decodingStatus: 'not_run',
      jsonParsingStatus: 'not_run',
      responseShapeStatus: 'not_run',
      candidateObservationStatus: 'incomplete',
      acquisitionOutcome: 'body_read_failed',
      bodyFindings: [
        { code: 'body_read_failed', message: 'Synthetic body read failure.' },
      ],
    });
    const noResponseRecord = makeLayerRecord(8);
    await writeLayerEvidence({
      stageDirectory,
      layerRecord: noResponseRecord,
      bodyBytes: null,
    });

    expect(
      new Uint8Array(
        await readFile(path.join(stageDirectory, 'layer-1-body.bin'))
      )
    ).toEqual(partialBytes);
    expect(await readdir(stageDirectory)).toEqual(
      expect.arrayContaining([
        'layer-1-body.bin',
        'layer-1.json',
        'layer-8.json',
      ])
    );
    expect(await readdir(stageDirectory)).not.toContain('layer-8-body.bin');
    expect(
      JSON.parse(
        await readFile(path.join(stageDirectory, 'layer-8.json'), 'utf8')
      )
    ).toMatchObject({
      bodyFile: null,
      receivedByteCount: 0,
      preservedByteCount: 0,
      bodyComplete: false,
      captureStatus: 'not_received',
      lastObservedStage: 'no_response',
      decodingStatus: 'not_run',
      jsonParsingStatus: 'not_run',
      responseShapeStatus: 'not_run',
      candidateObservationStatus: 'unavailable',
      acquisitionOutcome: 'request_failed',
      candidateIdentityStatus: 'not_run',
      requestedAttributePresence: null,
      featureStructuralObservations: null,
      requestFindings: [
        { code: 'request_failed', message: 'Synthetic request failure.' },
      ],
    });
  });

  it('writes the unapproved geometry snapshot before its referencing layer record', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyBytes = makeCandidateBodyBytes(1, { objectid: 42 });
    const snapshot = {
      featureIndex: 0,
      geometry: {
        spatialReference: { wkid: 4326 },
        rings: [],
      },
      observation: {
        spatialReferencePresence: true,
        spatialReferenceValue: { wkid: 4326 },
        ringsMemberKind: 'array',
        ringCount: 0,
        coordinatePositionCount: 0,
        positionDimensions: [],
        extent: null,
      },
    };
    const layerRecord = makeLayerRecord(1, {
      bodyBytes,
      bodyComplete: true,
      candidateGeometryFile: 'layer-1-candidate-geometry.json',
      acquisitionOutcome: 'unexpected_shape',
      candidateObservationStatus: 'one_feature_observed',
      responseShapeStatus: 'invalid',
      requestedAttributePresence: { objectid: true, anp_nomb: false },
      anpNombValue: null,
      acquisitionFindings: [
        {
          phase: 'interpretation',
          code: 'unexpected_shape',
          message: 'A requested attribute key is missing.',
        },
      ],
    });
    const events = [];

    await writeLayerEvidence({
      stageDirectory,
      layerRecord,
      bodyBytes,
      candidateGeometrySnapshot: snapshot,
      fileSystem: writeOpenedFileSystem(events),
    });

    expect(events.map((event) => event.split(':')[1])).toEqual([
      'layer-1-body.bin',
      'layer-1-body.bin',
      'layer-1-body.bin',
      'layer-1-candidate-geometry.json',
      'layer-1-candidate-geometry.json',
      'layer-1-candidate-geometry.json',
      'layer-1.json',
      'layer-1.json',
      'layer-1.json',
    ]);
    expect(
      JSON.parse(
        await readFile(
          path.join(stageDirectory, 'layer-1-candidate-geometry.json'),
          'utf8'
        )
      )
    ).toEqual(snapshot);
    expect(
      JSON.parse(
        await readFile(path.join(stageDirectory, 'layer-1.json'), 'utf8')
      ).candidateGeometryFile
    ).toBe('layer-1-candidate-geometry.json');
    const persistedRecord = JSON.parse(
      await readFile(path.join(stageDirectory, 'layer-1.json'), 'utf8')
    );
    expect(persistedRecord.responseShapeStatus).toBe('invalid');
    expect(persistedRecord.requestedAttributePresence).toEqual({
      objectid: true,
      anp_nomb: false,
    });
    for (const artifact of [persistedRecord, snapshot]) {
      expect(artifact).not.toHaveProperty('topologyStatus');
      expect(artifact).not.toHaveProperty('derivedPoint');
      expect(artifact).not.toHaveProperty('humanApproval');
    }
    expect(persistedRecord.candidatePackageId).toBeNull();
    expectExclusiveCompletedWrites(events);
  });

  it.each([
    'incomplete body',
    'non-2xx response',
    'recorded ArcGIS error',
    'multiple returned features',
  ])(
    'rejects a geometry snapshot attached to a %s before opening files',
    async (scenario) => {
      const repositoryRoot = await createOwnedRoot();
      const stageDirectory = await prepareDirectory(repositoryRoot);
      const snapshotFilename = 'layer-1-candidate-geometry.json';
      let bodyBytes = makeCandidateBodyBytes();
      let layerOptions = {
        bodyBytes,
        bodyComplete: true,
        candidateGeometryFile: snapshotFilename,
        acquisitionOutcome: 'candidate_observed',
        candidateObservationStatus: 'one_feature_observed',
      };

      if (scenario === 'incomplete body') {
        layerOptions = {
          ...layerOptions,
          bodyComplete: false,
          acquisitionOutcome: 'body_read_failed',
          candidateObservationStatus: 'incomplete',
        };
      } else if (scenario === 'non-2xx response') {
        layerOptions = {
          ...layerOptions,
          httpStatus: 503,
          acquisitionOutcome: 'http_error',
          requestFindings: [
            {
              phase: 'request',
              code: 'http_error',
              message: 'Synthetic HTTP error.',
            },
          ],
        };
      } else if (scenario === 'recorded ArcGIS error') {
        bodyBytes = makeArcGisErrorBodyBytes();
        layerOptions = {
          ...layerOptions,
          bodyBytes,
          acquisitionOutcome: 'arcgis_error',
          acquisitionFindings: [
            {
              phase: 'interpretation',
              code: 'arcgis_error',
              message: 'The response contains an own ArcGIS error property.',
              value: { code: 500, message: 'Synthetic ArcGIS error.' },
            },
          ],
        };
      } else {
        bodyBytes = makeCandidateBodyBytes(2);
        layerOptions = {
          ...layerOptions,
          bodyBytes,
          acquisitionOutcome: 'candidate_selection_contract_violated',
          candidateObservationStatus: 'multiple_features',
          returnedFeatureCount: 2,
          candidateObjectId: null,
          candidateIdentityStatus: 'not_run',
          anpNombValue: null,
          requestedAttributePresence: null,
          featureStructuralObservations: [0, 1].map((featureIndex) => ({
            featureIndex,
            geometryMemberKind: 'object',
            spatialReferencePresence: true,
            spatialReferenceValue: { wkid: 4326 },
            ringsMemberKind: 'array',
            ringCount: 0,
            coordinatePositionCount: 0,
            positionDimensions: [],
            extent: null,
          })),
          acquisitionFindings: [
            {
              phase: 'candidate',
              code: 'candidate_selection_contract_violated',
              message: 'The response contains more than one feature.',
              value: 2,
            },
          ],
        };
      }

      const layerRecord = makeLayerRecord(1, layerOptions);
      const openCalls = [];
      const fileSystem = {
        open: async (filePath, flags) => {
          openCalls.push({ filePath, flags });
          return open(filePath, flags);
        },
      };

      await expect(
        writeLayerEvidence({
          stageDirectory,
          layerRecord,
          bodyBytes,
          candidateGeometrySnapshot: {
            featureIndex: 0,
            geometry: { spatialReference: { wkid: 4326 }, rings: [] },
          },
          fileSystem,
        })
      ).rejects.toThrow('candidateGeometrySnapshot requires');
      expect(openCalls).toEqual([]);
      expect(await readdir(stageDirectory)).toEqual([]);
    }
  );

  it('preserves partial body bytes and omits the layer record after a body write failure', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyBytes = makeCandidateBodyBytes();
    const partialBody = bodyBytes.subarray(0, 8);
    const originalError = Object.assign(new Error('body write failed'), {
      code: 'EIO',
    });
    const events = [];
    const fileSystem = {
      open: async (filePath, flags) => {
        events.push(`open:${path.basename(filePath)}:${flags}`);
        const handle = await open(filePath, flags);
        return {
          writeFile: async () => {
            events.push(`write:${path.basename(filePath)}`);
            await handle.writeFile(partialBody);
            throw originalError;
          },
          close: async () => {
            events.push(`close:${path.basename(filePath)}`);
            await handle.close();
          },
        };
      },
    };

    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(1, {
          bodyBytes,
          bodyComplete: true,
          acquisitionOutcome: 'candidate_observed',
          candidateObservationStatus: 'one_feature_observed',
        }),
        bodyBytes,
        fileSystem,
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EIO',
      path: path.join(stageDirectory, 'layer-1-body.bin'),
      cause: originalError,
    });
    expect(
      new Uint8Array(
        await readFile(path.join(stageDirectory, 'layer-1-body.bin'))
      )
    ).toEqual(partialBody);
    expect(await readdir(stageDirectory)).toEqual(['layer-1-body.bin']);
    expect(events).toEqual([
      'open:layer-1-body.bin:wx',
      'write:layer-1-body.bin',
      'close:layer-1-body.bin',
    ]);
  });

  it('preserves body and partial snapshot bytes without a layer record after snapshot write failure', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyBytes = makeCandidateBodyBytes();
    const snapshot = {
      geometry: { spatialReference: { wkid: 4326 }, rings: [] },
    };
    const partialSnapshot = Buffer.from(JSON.stringify(snapshot)).subarray(
      0,
      8
    );
    const originalError = Object.assign(new Error('snapshot write failed'), {
      code: 'EIO',
    });
    const events = [];
    const snapshotFilename = 'layer-1-candidate-geometry.json';
    const fileSystem = {
      open: async (filePath, flags) => {
        events.push(`open:${path.basename(filePath)}:${flags}`);
        const handle = await open(filePath, flags);
        return {
          writeFile: async (contents) => {
            events.push(`write:${path.basename(filePath)}`);
            if (path.basename(filePath) === snapshotFilename) {
              await handle.writeFile(partialSnapshot);
              throw originalError;
            }
            return handle.writeFile(contents);
          },
          close: async () => {
            events.push(`close:${path.basename(filePath)}`);
            await handle.close();
          },
        };
      },
    };

    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(1, {
          bodyBytes,
          bodyComplete: true,
          candidateGeometryFile: snapshotFilename,
          acquisitionOutcome: 'candidate_observed',
          candidateObservationStatus: 'one_feature_observed',
        }),
        bodyBytes,
        candidateGeometrySnapshot: snapshot,
        fileSystem,
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EIO',
      path: path.join(stageDirectory, snapshotFilename),
      cause: originalError,
    });
    expect(
      new Uint8Array(
        await readFile(path.join(stageDirectory, 'layer-1-body.bin'))
      )
    ).toEqual(bodyBytes);
    expect(await readFile(path.join(stageDirectory, snapshotFilename))).toEqual(
      partialSnapshot
    );
    expect(await readdir(stageDirectory)).toEqual([
      'layer-1-body.bin',
      snapshotFilename,
    ]);
    expect(events).toEqual([
      'open:layer-1-body.bin:wx',
      'write:layer-1-body.bin',
      'close:layer-1-body.bin',
      `open:${snapshotFilename}:wx`,
      `write:${snapshotFilename}`,
      `close:${snapshotFilename}`,
    ]);
  });

  it('preserves an existing geometry snapshot collision and does not write its layer record', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyBytes = makeCandidateBodyBytes();
    const snapshotFilename = 'layer-8-candidate-geometry.json';
    const snapshotPath = path.join(stageDirectory, snapshotFilename);
    const existingSnapshot = '{"existing":true}';
    await writeFile(snapshotPath, existingSnapshot, 'utf8');
    const events = [];

    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(8, {
          bodyBytes,
          bodyComplete: true,
          candidateGeometryFile: snapshotFilename,
          acquisitionOutcome: 'candidate_observed',
          candidateObservationStatus: 'one_feature_observed',
        }),
        bodyBytes,
        candidateGeometrySnapshot: {
          geometry: { spatialReference: { wkid: 4326 }, rings: [] },
        },
        fileSystem: writeOpenedFileSystem(events),
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EEXIST',
      path: snapshotPath,
      cause: expect.objectContaining({ code: 'EEXIST' }),
    });
    expect(await readFile(snapshotPath, 'utf8')).toBe(existingSnapshot);
    expect(
      new Uint8Array(
        await readFile(path.join(stageDirectory, 'layer-8-body.bin'))
      )
    ).toEqual(bodyBytes);
    expect(await readdir(stageDirectory)).toEqual([
      'layer-8-body.bin',
      snapshotFilename,
    ]);
    expect(events).toContain(`open:${snapshotFilename}:wx`);
    expect(events).not.toContain('open:layer-8.json:wx');
    expect(events).toEqual([
      'open:layer-8-body.bin:wx',
      'write:layer-8-body.bin',
      'close:layer-8-body.bin',
      `open:${snapshotFilename}:wx`,
    ]);
  });

  it('does not create geometry snapshot for a response without one', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const layerRecord = makeLayerRecord(8);

    await writeLayerEvidence({ stageDirectory, layerRecord, bodyBytes: null });

    expect(await readdir(stageDirectory)).toEqual(['layer-8.json']);
  });

  it('rejects body and record collisions without overwriting existing evidence', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const bodyPath = path.join(stageDirectory, 'layer-1-body.bin');
    const bodyBytes = new Uint8Array([1, 2]);
    await writeFile(bodyPath, new Uint8Array([9]));

    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(1, {
          bodyBytes,
          bodyComplete: true,
          acquisitionOutcome: 'candidate_observed',
          candidateObservationStatus: 'one_feature_observed',
        }),
        bodyBytes,
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EEXIST',
      path: bodyPath,
      cause: expect.objectContaining({ code: 'EEXIST' }),
    });
    expect(new Uint8Array(await readFile(bodyPath))).toEqual(
      new Uint8Array([9])
    );

    const recordPath = path.join(stageDirectory, 'layer-8.json');
    await writeFile(recordPath, 'existing', 'utf8');
    await expect(
      writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(8),
        bodyBytes: null,
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EEXIST',
      path: recordPath,
    });
    expect(await readFile(recordPath, 'utf8')).toBe('existing');
  });

  it.each(['write', 'close'])(
    'reports path and original cause for a layer record %s failure and preserves earlier files',
    async (failurePoint) => {
      const repositoryRoot = await createOwnedRoot();
      const stageDirectory = await prepareDirectory(repositoryRoot);
      const bodyBytes = makeCandidateBodyBytes();
      const originalError = Object.assign(
        new Error(`controlled ${failurePoint} failure`),
        {
          code: 'EIO',
        }
      );
      const closeError = Object.assign(new Error('controlled close failure'), {
        code: 'ECLOSE',
      });
      const events = [];
      const fileSystem = {
        open: async (filePath, flags) => {
          events.push(`open:${path.basename(filePath)}:${flags}`);
          const handle = await open(filePath, flags);
          return {
            writeFile: async (contents) => {
              events.push(`write:${path.basename(filePath)}`);
              if (
                failurePoint === 'write' &&
                path.basename(filePath) === 'layer-1.json'
              ) {
                await handle.writeFile(Buffer.from(contents).subarray(0, 8));
                throw originalError;
              }
              return handle.writeFile(contents);
            },
            close: async () => {
              events.push(`close:${path.basename(filePath)}`);
              await handle.close();
              if (path.basename(filePath) === 'layer-1.json') {
                if (failurePoint === 'close') {
                  throw originalError;
                }
                throw closeError;
              }
            },
          };
        },
      };

      const persistence = writeLayerEvidence({
        stageDirectory,
        layerRecord: makeLayerRecord(1, {
          bodyBytes,
          bodyComplete: true,
          acquisitionOutcome: 'candidate_observed',
          candidateObservationStatus: 'one_feature_observed',
        }),
        bodyBytes,
        fileSystem,
      });
      const expectedPersistenceError = {
        name: 'EvidencePersistenceError',
        code: 'EIO',
        path: path.join(stageDirectory, 'layer-1.json'),
        cause: originalError,
      };
      if (failurePoint === 'write') {
        expectedPersistenceError.closeError = closeError;
      }
      await expect(persistence).rejects.toMatchObject(expectedPersistenceError);
      expect(events).toContain('open:layer-1.json:wx');
      expect(events.indexOf('write:layer-1.json')).toBeLessThan(
        events.indexOf('close:layer-1.json')
      );
      expect(
        new Uint8Array(
          await readFile(path.join(stageDirectory, 'layer-1-body.bin'))
        )
      ).toEqual(bodyBytes);
      const persistedRecord = await readFile(
        path.join(stageDirectory, 'layer-1.json')
      );
      if (failurePoint === 'write') {
        expect(persistedRecord).toHaveLength(8);
      } else {
        expect(persistedRecord.byteLength).toBeGreaterThan(0);
      }
    }
  );

  it('awaits layer persistence before manifest creation and keeps supplied stage accounting', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const events = [];
    const fileSystem = writeOpenedFileSystem(events);
    const bodyBytes = makeCandidateBodyBytes();
    const layerOne = makeLayerRecord(1, {
      bodyBytes,
      bodyComplete: true,
      acquisitionOutcome: 'candidate_observed',
      candidateObservationStatus: 'one_feature_observed',
    });
    const layerEight = makeLayerRecord(8);
    const expectedStageBytes =
      layerOne.receivedByteCount + layerEight.receivedByteCount;

    await writeLayerEvidence({
      stageDirectory,
      layerRecord: layerOne,
      bodyBytes,
      fileSystem,
    });
    await writeLayerEvidence({
      stageDirectory,
      layerRecord: layerEight,
      bodyBytes: null,
      fileSystem,
    });
    await writeExecutionRecord({
      stageDirectory,
      executionRecord: makeExecutionRecord(
        'synthetic-stage',
        [
          { requestedLayerId: 1, recordFile: 'layer-1.json' },
          { requestedLayerId: 8, recordFile: 'layer-8.json' },
        ],
        expectedStageBytes,
        {
          stageStatus: 'source_outcome_incomplete',
          stageCriterionStatus: 'not_passed',
          cliExitCode: 1,
        }
      ),
      fileSystem,
    });

    const filenames = events
      .filter((event) => event.startsWith('open:'))
      .map((event) => event.split(':')[1]);
    expect(filenames).toEqual([
      'layer-1-body.bin',
      'layer-1.json',
      'layer-8.json',
      'execution.json',
    ]);
    expectExclusiveCompletedWrites(events);
    const savedManifest = JSON.parse(
      await readFile(path.join(stageDirectory, 'execution.json'), 'utf8')
    );
    expect(savedManifest.layerRecords).toEqual([
      { requestedLayerId: 1, recordFile: 'layer-1.json' },
      { requestedLayerId: 8, recordFile: 'layer-8.json' },
    ]);
    expect(savedManifest.stageBytesReceived).toBe(expectedStageBytes);
    expect(savedManifest.stageThresholdOvershootByteCount).toBe(0);
    const persistedLayerOne = JSON.parse(
      await readFile(path.join(stageDirectory, 'layer-1.json'), 'utf8')
    );
    for (const artifact of [savedManifest, persistedLayerOne]) {
      expect(artifact).not.toHaveProperty('topologyStatus');
      expect(artifact).not.toHaveProperty('derivedPoint');
      expect(artifact).not.toHaveProperty('humanApproval');
    }
  });

  it('writes a manifest containing only attempted persisted layers in fixed layer order', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    await writeLayerEvidence({
      stageDirectory,
      layerRecord: makeLayerRecord(8),
      bodyBytes: null,
    });
    const executionRecord = makeExecutionRecord(
      'synthetic-stage',
      [{ requestedLayerId: 8, recordFile: 'layer-8.json' }],
      0,
      {
        stageStatus: 'source_outcome_incomplete',
        stageCriterionStatus: 'not_passed',
        cliExitCode: 1,
      }
    );

    await writeExecutionRecord({ stageDirectory, executionRecord });

    expect(
      JSON.parse(
        await readFile(path.join(stageDirectory, 'execution.json'), 'utf8')
      )
    ).toEqual(executionRecord);
    expect(executionRecord.layerRecords).toEqual([
      { requestedLayerId: 8, recordFile: 'layer-8.json' },
    ]);
    expect(await readdir(stageDirectory)).not.toContain('layer-1.json');
  });

  it('uses exclusive manifest creation and preserves prior manifest content on collision', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    const manifestPath = path.join(stageDirectory, 'execution.json');
    await writeFile(manifestPath, 'keep manifest', 'utf8');

    await expect(
      writeExecutionRecord({
        stageDirectory,
        executionRecord: makeExecutionRecord('synthetic-stage', [], 0, {
          stageStatus: 'not_started',
          stageCriterionStatus: 'not_run',
          cliExitCode: null,
          timeoutMs: null,
        }),
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EEXIST',
      path: manifestPath,
      cause: expect.objectContaining({ code: 'EEXIST' }),
    });
    expect(await readFile(manifestPath, 'utf8')).toBe('keep manifest');
  });

  it('preserves earlier layer records and partial manifest bytes after manifest failure', async () => {
    const repositoryRoot = await createOwnedRoot();
    const stageDirectory = await prepareDirectory(repositoryRoot);
    await writeLayerEvidence({
      stageDirectory,
      layerRecord: makeLayerRecord(1),
      bodyBytes: null,
    });
    const originalError = Object.assign(new Error('manifest write failed'), {
      code: 'EIO',
    });
    const fileSystem = {
      open: async (filePath, flags) => {
        const handle = await open(filePath, flags);
        return {
          writeFile: async (contents) => {
            if (path.basename(filePath) === 'execution.json') {
              await handle.writeFile(Buffer.from(contents).subarray(0, 10));
              throw originalError;
            }
            return handle.writeFile(contents);
          },
          close: () => handle.close(),
        };
      },
    };

    await expect(
      writeExecutionRecord({
        stageDirectory,
        executionRecord: makeExecutionRecord(
          'synthetic-stage',
          [{ requestedLayerId: 1, recordFile: 'layer-1.json' }],
          0,
          {
            stageStatus: 'source_outcome_incomplete',
            stageCriterionStatus: 'not_passed',
            cliExitCode: 1,
          }
        ),
        fileSystem,
      })
    ).rejects.toMatchObject({
      name: 'EvidencePersistenceError',
      code: 'EIO',
      path: path.join(stageDirectory, 'execution.json'),
      cause: originalError,
    });
    expect(
      await readFile(path.join(stageDirectory, 'execution.json'))
    ).toHaveLength(10);
    expect(
      JSON.parse(
        await readFile(path.join(stageDirectory, 'layer-1.json'), 'utf8')
      ).requestedLayerId
    ).toBe(1);
  });
});
