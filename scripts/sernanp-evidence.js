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
      if (writeError) {
        writeError.closeError = error;
      } else {
        writeError = error;
      }
    }
  }

  if (writeError) {
    throw createPersistenceError(writeError, filePath, operation);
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
