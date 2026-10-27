import * as fileSystem from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCli } from './sernanp-metadata-probe-core.js';

const MODULE_PATH = fileSystem.realpathSync.native(
  fileURLToPath(import.meta.url)
);

const getRepositoryRoot = () => {
  if (
    path.basename(MODULE_PATH) !== 'sernanp-metadata-probe.js' ||
    path.basename(path.dirname(MODULE_PATH)) !== 'scripts'
  ) {
    throw new Error(
      `Cannot resolve the repository root from module path ${MODULE_PATH}.`
    );
  }
  return path.resolve(path.dirname(MODULE_PATH), '..');
};

const getEntryPath = () => {
  if (typeof process.argv[1] !== 'string') return null;
  try {
    return fileSystem.realpathSync.native(path.resolve(process.argv[1]));
  } catch {
    return null;
  }
};

const getErrorMessage = (error) =>
  error && typeof error.message === 'string' ? error.message : String(error);

if (getEntryPath() === MODULE_PATH) {
  try {
    const repositoryRoot = getRepositoryRoot();
    runCli(process.argv.slice(2), { repositoryRoot })
      .then(({ exitCode }) => {
        process.exitCode = exitCode;
      })
      .catch((error) => {
        process.stderr.write(
          `Local failure during CLI reporting: ${getErrorMessage(error)}\n`
        );
        process.exitCode = 2;
      });
  } catch (error) {
    process.stderr.write(
      `Local failure during resolve repository root: ${getErrorMessage(error)}\n`
    );
    process.exitCode = 2;
  }
}
