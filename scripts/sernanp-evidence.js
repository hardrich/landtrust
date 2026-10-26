import * as fileSystem from 'node:fs/promises';
import path from 'node:path';

const createDirectoryError = (error, directoryPath, operation) => {
  const wrappedError = new Error(
    `Unable to ${operation} at ${directoryPath}.`,
    { cause: error }
  );
  wrappedError.name = 'EvidenceDirectoryError';
  wrappedError.path = directoryPath;
  wrappedError.operation = operation;
  if (error && typeof error.code === 'string') {
    wrappedError.code = error.code;
  }
  return wrappedError;
};

const createPersistenceError = (error, filePath, operation) => {
  const wrappedError = new Error(`Unable to ${operation} at ${filePath}.`, {
    cause: error,
  });
  wrappedError.name = 'EvidencePersistenceError';
  wrappedError.path = filePath;
  wrappedError.operation = operation;
  if (error && typeof error.code === 'string') {
    wrappedError.code = error.code;
  }
  return wrappedError;
};

const writeExclusive = async (
  fileSystemOperations,
  filePath,
  contents,
  operation
) => {
  let fileHandle;
  let writeError;
  let closeError;

  try {
    fileHandle = await fileSystemOperations.open(filePath, 'wx');
    await fileHandle.writeFile(contents);
  } catch (error) {
    writeError = error;
  }

  if (fileHandle) {
    try {
      await fileHandle.close();
    } catch (error) {
      closeError = error;
      if (!writeError) {
        writeError = error;
      }
    }
  }

  if (writeError) {
    const persistenceError = createPersistenceError(
      writeError,
      filePath,
      operation
    );
    if (closeError && closeError !== writeError) {
      persistenceError.closeError = closeError;
    }
    throw persistenceError;
  }
};

/** Prepare the approved evidence parent and exclusively create one execution directory. */
export async function prepareExecutionDirectory({
  executionId,
  repositoryRoot = process.cwd(),
  fileSystem: fileSystemOperations = fileSystem,
}) {
  if (typeof executionId !== 'string' || executionId.length === 0) {
    throw new TypeError('executionId must be a non-empty string.');
  }

  const evidenceParent = path.resolve(
    repositoryRoot,
    'evidence',
    'local',
    'sernanp'
  );
  const executionDirectory = path.resolve(evidenceParent, executionId);
  if (path.dirname(executionDirectory) !== evidenceParent) {
    throw new TypeError(
      'executionId must identify one directory beneath the evidence root.'
    );
  }

  try {
    await fileSystemOperations.mkdir(evidenceParent, { recursive: true });
  } catch (error) {
    throw createDirectoryError(
      error,
      evidenceParent,
      'prepare evidence parent directory'
    );
  }

  try {
    await fileSystemOperations.mkdir(executionDirectory, { recursive: false });
  } catch (error) {
    throw createDirectoryError(
      error,
      executionDirectory,
      'create execution directory'
    );
  }

  return executionDirectory;
}

/** Persist one layer's optional original body bytes and its JSON record. */
export async function writeLayerEvidence({
  executionDirectory,
  layerRecord,
  bodyBytes,
  fileSystem: fileSystemOperations = fileSystem,
}) {
  const requestedLayerId = layerRecord?.requestedLayerId;
  if (requestedLayerId !== 1 && requestedLayerId !== 8) {
    throw new TypeError('layerRecord.requestedLayerId must be 1 or 8.');
  }
  if (bodyBytes !== null && !(bodyBytes instanceof Uint8Array)) {
    throw new TypeError('bodyBytes must be a Uint8Array or null.');
  }
  if (
    !layerRecord ||
    typeof layerRecord !== 'object' ||
    Array.isArray(layerRecord)
  ) {
    throw new TypeError('layerRecord must be an object.');
  }

  const recordFile = `layer-${requestedLayerId}.json`;
  const expectedBodyFile = `layer-${requestedLayerId}-body.bin`;
  const responseReceived = bodyBytes !== null;
  const bodyFile = responseReceived ? expectedBodyFile : null;
  if (layerRecord.bodyFile !== bodyFile) {
    throw new TypeError(
      `layerRecord.bodyFile must be ${bodyFile === null ? 'null' : `'${bodyFile}'`}.`
    );
  }

  const recordPath = path.join(executionDirectory, recordFile);
  const bodyPath = responseReceived
    ? path.join(executionDirectory, expectedBodyFile)
    : null;
  const recordContents = `${JSON.stringify(layerRecord, null, 2)}\n`;

  if (responseReceived) {
    await writeExclusive(
      fileSystemOperations,
      bodyPath,
      new Uint8Array(bodyBytes),
      'write layer response body'
    );
  }

  await writeExclusive(
    fileSystemOperations,
    recordPath,
    recordContents,
    'write layer record'
  );

  return { bodyPath, recordPath };
}

/**
 * Write execution.json exclusively. The caller must await successful writes for both layer records first.
 * The manifest's existence alone does not prove the referenced evidence is complete or valid.
 */
export async function writeExecutionRecord({
  executionDirectory,
  executionRecord,
  fileSystem: fileSystemOperations = fileSystem,
}) {
  if (
    !executionRecord ||
    typeof executionRecord !== 'object' ||
    Array.isArray(executionRecord)
  ) {
    throw new TypeError('executionRecord must be an object.');
  }

  const {
    schemaVersion,
    executionId,
    evidenceKind,
    startedAt,
    finishedAt,
    timeoutMs,
    exitCode,
  } = executionRecord;
  if (schemaVersion !== '1.0.0') {
    throw new TypeError("executionRecord.schemaVersion must be '1.0.0'.");
  }
  if (typeof executionId !== 'string' || executionId.length === 0) {
    throw new TypeError(
      'executionRecord.executionId must be a non-empty string.'
    );
  }
  if (evidenceKind !== 'live' && evidenceKind !== 'synthetic') {
    throw new TypeError(
      "executionRecord.evidenceKind must be 'live' or 'synthetic'."
    );
  }
  if (typeof startedAt !== 'string' || typeof finishedAt !== 'string') {
    throw new TypeError('executionRecord timestamps must be strings.');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
    throw new TypeError(
      'executionRecord.timeoutMs is outside the supported range.'
    );
  }
  if (!Number.isInteger(exitCode) || exitCode < 0 || exitCode > 2) {
    throw new TypeError('executionRecord.exitCode must be 0, 1, or 2.');
  }
  const directoryPath = path.resolve(executionDirectory);
  const recordPath = path.join(directoryPath, 'execution.json');
  const manifest = {
    schemaVersion,
    executionId,
    evidenceKind,
    startedAt,
    finishedAt,
    timeoutMs,
    layerRecords: [
      { requestedLayerId: 1, recordFile: 'layer-1.json' },
      { requestedLayerId: 8, recordFile: 'layer-8.json' },
    ],
    exitCode,
  };
  const recordContents = `${JSON.stringify(manifest, null, 2)}\n`;

  await writeExclusive(
    fileSystemOperations,
    recordPath,
    recordContents,
    'write execution record'
  );

  return recordPath;
}
