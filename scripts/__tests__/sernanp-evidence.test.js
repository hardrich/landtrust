import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { prepareExecutionDirectory } from '../sernanp-evidence.js';

describe('prepareExecutionDirectory', () => {
  let ownedRoots = [];

  const createOwnedRoot = async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'landtrust-evidence-'));
    ownedRoots.push(root);
    return root;
  };

  afterEach(async () => {
    await Promise.all(
      ownedRoots.map((root) => rm(root, { recursive: true, force: true }))
    );
    ownedRoots = [];
  });

  it('prepares parent directories and creates the supplied execution ID directory', async () => {
    const repositoryRoot = await createOwnedRoot();
    const calls = [];
    const fileSystem = {
      mkdir: async (directoryPath, options) => {
        calls.push({ directoryPath, options });
        return mkdir(directoryPath, options);
      },
    };

    const executionDirectory = await prepareExecutionDirectory({
      executionId: 'execution-123',
      repositoryRoot,
      fileSystem,
    });
    const expectedParent = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp'
    );

    expect(executionDirectory).toBe(path.join(expectedParent, 'execution-123'));
    expect(calls).toEqual([
      { directoryPath: expectedParent, options: { recursive: true } },
      {
        directoryPath: executionDirectory,
        options: { recursive: false },
      },
    ]);
  });

  it('fails on an existing execution directory without changing its contents', async () => {
    const repositoryRoot = await createOwnedRoot();
    const executionId = 'existing-execution';
    const executionDirectory = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp',
      executionId
    );
    await mkdir(executionDirectory, { recursive: true });
    const sentinelPath = path.join(executionDirectory, 'sentinel.txt');
    await writeFile(sentinelPath, 'preserve this content', 'utf8');
    const calls = [];
    const fileSystem = {
      mkdir: async (directoryPath, options) => {
        calls.push({ directoryPath, options });
        return mkdir(directoryPath, options);
      },
    };

    await expect(
      prepareExecutionDirectory({ executionId, repositoryRoot, fileSystem })
    ).rejects.toMatchObject({
      name: 'EvidenceDirectoryError',
      code: 'EEXIST',
      path: executionDirectory,
      operation: 'create execution directory',
    });

    expect(calls).toHaveLength(2);
    expect(calls[1].options).toEqual({ recursive: false });
    expect(await readFile(sentinelPath, 'utf8')).toBe('preserve this content');
  });

  it('preserves the original cause and path when parent creation fails', async () => {
    const repositoryRoot = await createOwnedRoot();
    const originalError = Object.assign(
      new Error('controlled filesystem failure'),
      {
        code: 'EACCES',
      }
    );
    const fileSystem = {
      mkdir: async () => {
        throw originalError;
      },
    };
    const expectedParent = path.join(
      repositoryRoot,
      'evidence',
      'local',
      'sernanp'
    );

    await expect(
      prepareExecutionDirectory({
        executionId: 'blocked-execution',
        repositoryRoot,
        fileSystem,
      })
    ).rejects.toMatchObject({
      name: 'EvidenceDirectoryError',
      code: 'EACCES',
      path: expectedParent,
      operation: 'prepare evidence parent directory',
      cause: originalError,
    });
  });
});
