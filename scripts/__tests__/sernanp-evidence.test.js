import {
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
  prepareExecutionDirectory,
  writeLayerEvidence,
} from '../sernanp-evidence.js';

const makeLayerRecord = (
  requestedLayerId,
  { bodyBytes = null, bodyComplete = false } = {}
) => {
  const responseReceived = bodyBytes !== null;

  return {
    executionId: 'synthetic-execution',
    evidenceKind: 'synthetic',
    requestedLayerId,
    requestedUrl: `https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/${requestedLayerId}?f=pjson`,
    responseUrl: responseReceived ? 'https://example.test/response' : null,
    consultedAt: '2026-10-26T00:00:00.000Z',
    timeoutMs: 1000,
    elapsedMs: 12,
    lastObservedStage: responseReceived
      ? bodyComplete
        ? 'body_complete'
        : 'headers_received'
      : 'no_response',
    httpStatus: responseReceived ? 200 : null,
    contentType: responseReceived ? 'application/json' : null,
    bodyFile: responseReceived ? `layer-${requestedLayerId}-body.bin` : null,
    receivedByteCount: bodyBytes?.byteLength ?? 0,
    bodyComplete,
    decodingStatus: 'not_run',
    jsonParsingStatus: 'not_run',
    metadataValidation: { status: 'not_run', reasons: [] },
    findings: [],
    metadata: null,
  };
};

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

  describe('writeLayerEvidence', () => {
    const createExecutionDirectory = async (repositoryRoot, executionId) => {
      const evidenceParent = path.join(
        repositoryRoot,
        'evidence',
        'local',
        'sernanp'
      );
      await mkdir(evidenceParent, { recursive: true });
      const executionDirectory = path.join(evidenceParent, executionId);
      await mkdir(executionDirectory, { recursive: false });
      return executionDirectory;
    };

    it.each([1, 8])(
      'writes the fixed filenames for requested layer %s and preserves body bytes',
      async (requestedLayerId) => {
        const repositoryRoot = await createOwnedRoot();
        const executionDirectory = await createExecutionDirectory(
          repositoryRoot,
          `layer-${requestedLayerId}`
        );
        const bodyBytes = new Uint8Array([0x00, 0xff, 0x61, 0x80]);
        const layerRecord = makeLayerRecord(requestedLayerId, { bodyBytes });

        const result = await writeLayerEvidence({
          executionDirectory,
          layerRecord,
          bodyBytes,
        });

        expect(result).toEqual({
          bodyPath: path.join(
            executionDirectory,
            `layer-${requestedLayerId}-body.bin`
          ),
          recordPath: path.join(
            executionDirectory,
            `layer-${requestedLayerId}.json`
          ),
        });
        expect(new Uint8Array(await readFile(result.bodyPath))).toEqual(
          bodyBytes
        );
        expect(JSON.parse(await readFile(result.recordPath, 'utf8'))).toEqual(
          layerRecord
        );
      }
    );

    it.each([
      ['empty complete', new Uint8Array(), true],
      ['interrupted partial', new Uint8Array([0x7b, 0xff, 0x7d]), false],
    ])(
      'writes the body file for an %s response',
      async (_label, bodyBytes, bodyComplete) => {
        const repositoryRoot = await createOwnedRoot();
        const executionDirectory = await createExecutionDirectory(
          repositoryRoot,
          'body-state'
        );
        const layerRecord = makeLayerRecord(1, { bodyBytes, bodyComplete });

        const result = await writeLayerEvidence({
          executionDirectory,
          layerRecord,
          bodyBytes,
        });

        expect(new Uint8Array(await readFile(result.bodyPath))).toEqual(
          bodyBytes
        );
        expect(JSON.parse(await readFile(result.recordPath, 'utf8'))).toEqual(
          layerRecord
        );
        expect(layerRecord.bodyComplete).toBe(bodyComplete);
        expect(layerRecord.receivedByteCount).toBe(bodyBytes.byteLength);
      }
    );

    it('writes no body file and preserves no-response record states', async () => {
      const repositoryRoot = await createOwnedRoot();
      const executionDirectory = await createExecutionDirectory(
        repositoryRoot,
        'no-response'
      );
      const layerRecord = makeLayerRecord(8);

      const result = await writeLayerEvidence({
        executionDirectory,
        layerRecord,
        bodyBytes: null,
      });

      expect(result.bodyPath).toBeNull();
      expect(await readdir(executionDirectory)).toEqual(['layer-8.json']);
      expect(JSON.parse(await readFile(result.recordPath, 'utf8'))).toEqual(
        layerRecord
      );
      expect(layerRecord).toMatchObject({
        responseUrl: null,
        httpStatus: null,
        contentType: null,
        bodyFile: null,
        receivedByteCount: 0,
        bodyComplete: false,
        lastObservedStage: 'no_response',
      });
    });

    it('writes body bytes before the layer record and closes both handles', async () => {
      const repositoryRoot = await createOwnedRoot();
      const executionDirectory = await createExecutionDirectory(
        repositoryRoot,
        'write-order'
      );
      const bodyBytes = new Uint8Array([0x01, 0x02]);
      const layerRecord = makeLayerRecord(1, { bodyBytes });
      const events = [];
      const fileSystem = {
        open: async (filePath, flags) => {
          const filename = path.basename(filePath);
          events.push(`open:${filename}:${flags}`);
          const handle = await open(filePath, flags);
          return {
            writeFile: async (contents) => {
              events.push(`write:${filename}`);
              return handle.writeFile(contents);
            },
            close: async () => {
              events.push(`close:${filename}`);
              return handle.close();
            },
          };
        },
      };

      await writeLayerEvidence({
        executionDirectory,
        layerRecord,
        bodyBytes,
        fileSystem,
      });

      expect(events).toEqual([
        'open:layer-1-body.bin:wx',
        'write:layer-1-body.bin',
        'close:layer-1-body.bin',
        'open:layer-1.json:wx',
        'write:layer-1.json',
        'close:layer-1.json',
      ]);
    });

    it('rejects a body-file collision without changing existing content', async () => {
      const repositoryRoot = await createOwnedRoot();
      const executionDirectory = await createExecutionDirectory(
        repositoryRoot,
        'body-collision'
      );
      const bodyPath = path.join(executionDirectory, 'layer-1-body.bin');
      await writeFile(bodyPath, new Uint8Array([0x09, 0x08]));
      const bodyBytes = new Uint8Array([0x01]);
      const layerRecord = makeLayerRecord(1, { bodyBytes });

      await expect(
        writeLayerEvidence({ executionDirectory, layerRecord, bodyBytes })
      ).rejects.toMatchObject({
        name: 'EvidencePersistenceError',
        code: 'EEXIST',
        path: bodyPath,
        operation: 'write layer response body',
        cause: expect.objectContaining({ code: 'EEXIST' }),
      });

      expect(new Uint8Array(await readFile(bodyPath))).toEqual(
        new Uint8Array([0x09, 0x08])
      );
      expect(await readdir(executionDirectory)).toEqual(['layer-1-body.bin']);
    });

    it('preserves the completed body and existing record when record creation collides', async () => {
      const repositoryRoot = await createOwnedRoot();
      const executionDirectory = await createExecutionDirectory(
        repositoryRoot,
        'record-collision'
      );
      const recordPath = path.join(executionDirectory, 'layer-8.json');
      await writeFile(recordPath, 'existing record', 'utf8');
      const bodyBytes = new Uint8Array([0x10, 0x20, 0x30]);
      const layerRecord = makeLayerRecord(8, { bodyBytes });

      await expect(
        writeLayerEvidence({ executionDirectory, layerRecord, bodyBytes })
      ).rejects.toMatchObject({
        name: 'EvidencePersistenceError',
        code: 'EEXIST',
        path: recordPath,
        operation: 'write layer record',
        cause: expect.objectContaining({ code: 'EEXIST' }),
      });

      expect(
        new Uint8Array(
          await readFile(path.join(executionDirectory, 'layer-8-body.bin'))
        )
      ).toEqual(bodyBytes);
      expect(await readFile(recordPath, 'utf8')).toBe('existing record');
    });

    it.each([
      ['body', 'layer-1-body.bin'],
      ['record', 'layer-1.json'],
    ])(
      'preserves partial output when a %s write fails',
      async (kind, filename) => {
        const repositoryRoot = await createOwnedRoot();
        const executionDirectory = await createExecutionDirectory(
          repositoryRoot,
          `failed-${kind}-write`
        );
        const bodyBytes = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
        const layerRecord = makeLayerRecord(1, { bodyBytes });
        const originalError = Object.assign(
          new Error('controlled write failure'),
          {
            code: 'EIO',
          }
        );
        const fileSystem = {
          open: async (filePath, flags) => {
            const handle = await open(filePath, flags);
            return {
              writeFile: async (contents) => {
                if (path.basename(filePath) === filename) {
                  const partial = Buffer.from(contents).subarray(0, 2);
                  await handle.writeFile(partial);
                  throw originalError;
                }
                return handle.writeFile(contents);
              },
              close: () => handle.close(),
            };
          },
        };

        await expect(
          writeLayerEvidence({
            executionDirectory,
            layerRecord,
            bodyBytes,
            fileSystem,
          })
        ).rejects.toMatchObject({
          name: 'EvidencePersistenceError',
          code: 'EIO',
          path: path.join(executionDirectory, filename),
          cause: originalError,
        });

        const partialPath = path.join(executionDirectory, filename);
        expect((await readFile(partialPath)).byteLength).toBeGreaterThan(0);
        if (kind === 'record') {
          expect(
            new Uint8Array(
              await readFile(path.join(executionDirectory, 'layer-1-body.bin'))
            )
          ).toEqual(bodyBytes);
        } else {
          expect(await readdir(executionDirectory)).toEqual([
            'layer-1-body.bin',
          ]);
        }
      }
    );
  });
});
