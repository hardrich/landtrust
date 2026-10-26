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
