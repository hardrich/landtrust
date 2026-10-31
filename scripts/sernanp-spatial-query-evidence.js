import * as defaultFileSystem from 'node:fs/promises';
import path from 'node:path';

const EVIDENCE_ROOT_PARTS = ['evidence', 'local', 'sernanp-spatial-query'];

const isSafeIdentifier = (value) =>
  typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);

const createWrappedError = (name, error, affectedPath, operation) => {
  const wrappedError = new Error(`Unable to ${operation} at ${affectedPath}.`, {
    cause: error,
  });
  wrappedError.name = name;
  wrappedError.path = affectedPath;
  wrappedError.operation = operation;
  if (error && typeof error.code === 'string') {
    wrappedError.code = error.code;
  }
  return wrappedError;
};

const createDirectoryError = (error, directoryPath, operation) =>
  createWrappedError('EvidenceDirectoryError', error, directoryPath, operation);

const createPersistenceError = (error, filePath, operation) =>
  createWrappedError('EvidencePersistenceError', error, filePath, operation);

const assertSafeIdentifier = (value, label) => {
  if (!isSafeIdentifier(value)) {
    throw new TypeError(
      `${label} must be a safe single path component using letters, digits, dots, underscores, or hyphens.`
    );
  }
};

const assertStageDirectory = (stageDirectory, stageRunId) => {
  if (typeof stageDirectory !== 'string' || stageDirectory.length === 0) {
    throw new TypeError('stageDirectory must be a non-empty path.');
  }
  assertSafeIdentifier(stageRunId, 'stageRunId');

  let currentPath = path.resolve(stageDirectory);
  const expectedParts = [...EVIDENCE_ROOT_PARTS, stageRunId].reverse();
  for (const expectedPart of expectedParts) {
    if (path.basename(currentPath) !== expectedPart) {
      throw new TypeError(
        'stageDirectory must be beneath evidence/local/sernanp-spatial-query and match stageRunId.'
      );
    }
    currentPath = path.dirname(currentPath);
  }
  return path.resolve(stageDirectory);
};

const persistExclusive = async (fileSystem, filePath, contents, operation) => {
  let fileHandle;
  let primaryError;
  let closeError;

  try {
    fileHandle = await fileSystem.open(filePath, 'wx');
    await fileHandle.writeFile(contents);
  } catch (error) {
    primaryError = error;
  }

  if (fileHandle) {
    try {
      await fileHandle.close();
    } catch (error) {
      closeError = error;
      if (!primaryError) {
        primaryError = error;
      }
    }
  }

  if (primaryError) {
    const persistenceError = createPersistenceError(
      primaryError,
      filePath,
      operation
    );
    if (closeError && closeError !== primaryError) {
      persistenceError.closeError = closeError;
    }
    throw persistenceError;
  }
};

const serializeJson = (value, filePath, operation) => {
  try {
    return `${JSON.stringify(value, null, 2)}\n`;
  } catch (error) {
    throw createPersistenceError(error, filePath, operation);
  }
};

const assertLayerRecord = (
  layerRecord,
  bodyBytes,
  candidateGeometrySnapshot
) => {
  if (
    !layerRecord ||
    typeof layerRecord !== 'object' ||
    Array.isArray(layerRecord)
  ) {
    throw new TypeError('layerRecord must be a non-array object.');
  }
  const { requestedLayerId, stageRunId } = layerRecord;
  if (requestedLayerId !== 1 && requestedLayerId !== 8) {
    throw new TypeError('layerRecord.requestedLayerId must be 1 or 8.');
  }
  assertSafeIdentifier(stageRunId, 'layerRecord.stageRunId');
  if (bodyBytes !== null && !(bodyBytes instanceof Uint8Array)) {
    throw new TypeError('bodyBytes must be a Uint8Array or null.');
  }

  const expectedBodyFile =
    bodyBytes === null ? null : `layer-${requestedLayerId}-body.bin`;
  if (layerRecord.bodyFile !== expectedBodyFile) {
    throw new TypeError(
      `layerRecord.bodyFile must be ${expectedBodyFile === null ? 'null' : `'${expectedBodyFile}'`}.`
    );
  }

  const snapshotProvided =
    candidateGeometrySnapshot !== undefined &&
    candidateGeometrySnapshot !== null;
  const expectedSnapshotFile = snapshotProvided
    ? `layer-${requestedLayerId}-candidate-geometry.json`
    : null;
  if (layerRecord.candidateGeometryFile !== expectedSnapshotFile) {
    throw new TypeError(
      `layerRecord.candidateGeometryFile must be ${expectedSnapshotFile === null ? 'null' : `'${expectedSnapshotFile}'`}.`
    );
  }

  if (bodyBytes === null) {
    if (
      layerRecord.lastObservedStage !== 'no_response' ||
      layerRecord.responseUrl !== null ||
      layerRecord.httpStatus !== null ||
      layerRecord.contentType !== null ||
      layerRecord.receivedByteCount !== 0 ||
      layerRecord.preservedByteCount !== 0 ||
      layerRecord.bodyComplete !== false ||
      layerRecord.captureStatus !== 'not_received'
    ) {
      throw new TypeError(
        'A no-response layer record must preserve null HTTP facts, zero bytes, and incomplete not-received body state.'
      );
    }
  } else {
    if (
      !['headers_received', 'body_complete'].includes(
        layerRecord.lastObservedStage
      ) ||
      layerRecord.receivedByteCount !== bodyBytes.byteLength ||
      layerRecord.preservedByteCount !== bodyBytes.byteLength ||
      layerRecord.bodyComplete !==
        (layerRecord.lastObservedStage === 'body_complete') ||
      (layerRecord.bodyComplete && layerRecord.captureStatus !== 'complete') ||
      (!layerRecord.bodyComplete &&
        !['interrupted', 'threshold_stopped'].includes(
          layerRecord.captureStatus
        ))
    ) {
      throw new TypeError(
        'Layer body bytes, counts, observed stage, completeness, and capture status must be internally consistent.'
      );
    }
  }
  if (snapshotProvided && bodyBytes === null) {
    throw new TypeError(
      'A candidate geometry snapshot requires a received response body.'
    );
  }
  if (
    snapshotProvided &&
    (typeof candidateGeometrySnapshot !== 'object' ||
      Array.isArray(candidateGeometrySnapshot))
  ) {
    throw new TypeError(
      'candidateGeometrySnapshot must be a non-array object.'
    );
  }
  if (snapshotProvided) {
    const hasRecordedArcGisError =
      layerRecord.acquisitionOutcome === 'arcgis_error' ||
      (Array.isArray(layerRecord.acquisitionFindings) &&
        layerRecord.acquisitionFindings.some(
          (finding) => finding?.code === 'arcgis_error'
        ));
    const eligibleSnapshotInput =
      bodyBytes !== null &&
      layerRecord.bodyComplete === true &&
      layerRecord.captureStatus === 'complete' &&
      layerRecord.lastObservedStage === 'body_complete' &&
      Number.isInteger(layerRecord.httpStatus) &&
      layerRecord.httpStatus >= 200 &&
      layerRecord.httpStatus <= 299 &&
      layerRecord.decodingStatus === 'success' &&
      layerRecord.jsonParsingStatus === 'success' &&
      layerRecord.returnedFeatureCount === 1 &&
      !hasRecordedArcGisError;
    if (!eligibleSnapshotInput) {
      throw new TypeError(
        'candidateGeometrySnapshot requires a complete captured 2xx response, successful decoding and parsing, exactly one returned feature, and no recorded ArcGIS error.'
      );
    }
  }

  return {
    requestedLayerId,
    stageRunId,
    expectedBodyFile,
    expectedSnapshotFile,
  };
};

/** Create the Feature 003 evidence parent and exclusively create one stage directory. */
export async function prepareStageDirectory({
  stageRunId,
  repositoryRoot,
  fileSystem = defaultFileSystem,
}) {
  assertSafeIdentifier(stageRunId, 'stageRunId');
  if (typeof repositoryRoot !== 'string' || repositoryRoot.length === 0) {
    throw new TypeError('repositoryRoot must be a non-empty path.');
  }

  const evidenceRoot = path.resolve(repositoryRoot, ...EVIDENCE_ROOT_PARTS);
  const stageDirectory = path.resolve(evidenceRoot, stageRunId);
  if (path.dirname(stageDirectory) !== evidenceRoot) {
    throw new TypeError(
      'stageRunId must identify one directory beneath the evidence root.'
    );
  }

  try {
    await fileSystem.mkdir(evidenceRoot, { recursive: true });
  } catch (error) {
    throw createDirectoryError(
      error,
      evidenceRoot,
      'prepare Feature 003 evidence root'
    );
  }

  try {
    await fileSystem.mkdir(stageDirectory, { recursive: false });
  } catch (error) {
    throw createDirectoryError(error, stageDirectory, 'create stage directory');
  }

  return stageDirectory;
}

/** Persist a layer's original body, optional structural snapshot, then supplied record. */
export async function writeLayerEvidence({
  stageDirectory,
  layerRecord,
  bodyBytes,
  candidateGeometrySnapshot,
  fileSystem = defaultFileSystem,
}) {
  const record = assertLayerRecord(
    layerRecord,
    bodyBytes,
    candidateGeometrySnapshot
  );
  const resolvedDirectory = assertStageDirectory(
    stageDirectory,
    record.stageRunId
  );
  const bodyPath =
    record.expectedBodyFile === null
      ? null
      : path.join(resolvedDirectory, record.expectedBodyFile);
  const snapshotPath =
    record.expectedSnapshotFile === null
      ? null
      : path.join(resolvedDirectory, record.expectedSnapshotFile);
  const recordPath = path.join(
    resolvedDirectory,
    `layer-${record.requestedLayerId}.json`
  );

  if (bodyBytes !== null && layerRecord.lastObservedStage === 'no_response') {
    throw new TypeError(
      'A no-response layer record cannot reference body bytes.'
    );
  }
  if (bodyBytes === null && layerRecord.lastObservedStage !== 'no_response') {
    throw new TypeError(
      'A response body must be supplied when an HTTP response was received.'
    );
  }

  if (bodyBytes !== null) {
    await persistExclusive(
      fileSystem,
      bodyPath,
      new Uint8Array(bodyBytes),
      'write layer response body'
    );
  }

  if (snapshotPath !== null) {
    const snapshotContents = serializeJson(
      candidateGeometrySnapshot,
      snapshotPath,
      'write candidate geometry snapshot'
    );
    await persistExclusive(
      fileSystem,
      snapshotPath,
      snapshotContents,
      'write candidate geometry snapshot'
    );
  }

  const recordContents = serializeJson(
    layerRecord,
    recordPath,
    'write layer record'
  );
  await persistExclusive(
    fileSystem,
    recordPath,
    recordContents,
    'write layer record'
  );

  return { bodyPath, candidateGeometryPath: snapshotPath, recordPath };
}

const validateManifestReferences = (executionRecord) => {
  const { layerRecords, attemptedLayerIds } = executionRecord;
  if (!Array.isArray(layerRecords) || !Array.isArray(attemptedLayerIds)) {
    throw new TypeError(
      'executionRecord.layerRecords and attemptedLayerIds must be arrays.'
    );
  }
  const referencedLayerIds = layerRecords.map((reference) => {
    if (
      !reference ||
      typeof reference !== 'object' ||
      Array.isArray(reference)
    ) {
      throw new TypeError('Each layer record reference must be an object.');
    }
    const { requestedLayerId, recordFile } = reference;
    if (
      (requestedLayerId !== 1 && requestedLayerId !== 8) ||
      recordFile !== `layer-${requestedLayerId}.json`
    ) {
      throw new TypeError(
        'Layer record references must use the fixed layer filenames.'
      );
    }
    return requestedLayerId;
  });
  const isLayerOrder = (values) =>
    values.every((value, index) => index === 0 || values[index - 1] < value);
  if (!isLayerOrder(referencedLayerIds) || !isLayerOrder(attemptedLayerIds)) {
    throw new TypeError(
      'Layer references and attempts must be ordered 1 then 8 without duplicates.'
    );
  }
  if (
    attemptedLayerIds.some((layerId) => layerId !== 1 && layerId !== 8) ||
    referencedLayerIds.length !== attemptedLayerIds.length ||
    referencedLayerIds.some(
      (layerId, index) => layerId !== attemptedLayerIds[index]
    )
  ) {
    throw new TypeError(
      'Manifest references must match attemptedLayerIds and include only persisted attempts.'
    );
  }
};

/**
 * Write the supplied manifest exclusively. The caller must await successful layer writes first
 * and supply references only for attempted, persisted layers; this operation does not prove that sequence.
 */
export async function writeExecutionRecord({
  stageDirectory,
  executionRecord,
  fileSystem = defaultFileSystem,
}) {
  if (
    !executionRecord ||
    typeof executionRecord !== 'object' ||
    Array.isArray(executionRecord)
  ) {
    throw new TypeError('executionRecord must be a non-array object.');
  }
  assertSafeIdentifier(
    executionRecord.stageRunId,
    'executionRecord.stageRunId'
  );
  const resolvedDirectory = assertStageDirectory(
    stageDirectory,
    executionRecord.stageRunId
  );
  validateManifestReferences(executionRecord);

  const manifestPath = path.join(resolvedDirectory, 'execution.json');
  const manifestContents = serializeJson(
    executionRecord,
    manifestPath,
    'write stage execution record'
  );
  await persistExclusive(
    fileSystem,
    manifestPath,
    manifestContents,
    'write stage execution record'
  );
  return manifestPath;
}
