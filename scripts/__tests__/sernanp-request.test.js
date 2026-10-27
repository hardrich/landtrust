import { createServer } from 'node:http';
import { requestLayer } from '../sernanp-request.js';

const urls = {
  1: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson',
  8: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson',
};

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

const makeHarness = ({ fetch, response, monotonicValues = [10, 16] } = {}) => {
  const timers = [];
  const controllers = [];
  const defaultResponse = response ?? {
    url: 'https://example.test/final',
    status: 200,
    headers: { get: jest.fn(() => 'application/json; charset=utf-8') },
    body: {
      getReader: jest.fn(() => ({
        read: jest.fn().mockResolvedValueOnce({ done: true }),
        releaseLock: jest.fn(),
      })),
    },
  };
  const signalController = () => {
    const listeners = [];
    const signal = {
      reason: undefined,
      addEventListener: jest.fn((event, listener) => {
        if (event === 'abort') listeners.push(listener);
      }),
    };
    const controller = {
      signal,
      abort: jest.fn((reason) => {
        signal.reason = reason;
        listeners.forEach((listener) => listener());
      }),
    };
    controllers.push(controller);
    return controller;
  };
  const dependencies = {
    fetch: fetch ?? jest.fn(async () => defaultResponse),
    now: jest.fn(() => '2026-10-26T12:00:00.000Z'),
    monotonicNow: jest
      .fn()
      .mockReturnValueOnce(monotonicValues[0])
      .mockReturnValueOnce(monotonicValues[1]),
    setTimer: jest.fn((callback, delayMs) => {
      const timer = { callback, delayMs };
      timers.push(timer);
      return timer;
    }),
    clearTimer: jest.fn(),
    createAbortController: jest.fn(signalController),
  };
  return { dependencies, timers, controllers, response: defaultResponse };
};

const runAttempt = (dependencies, requestedLayerId = 1, timeoutMs = 1200) =>
  requestLayer({ requestedLayerId, timeoutMs }, dependencies);

const ownedServers = new Set();

const startLoopbackServer = async (handler) => {
  const server = createServer(handler);
  const sockets = new Set();
  server.on('connection', (socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const owned = {
    server,
    sockets,
    url: `http://127.0.0.1:${address.port}/request`,
  };
  ownedServers.add(owned);
  return owned;
};

afterEach(async () => {
  const servers = [...ownedServers];
  ownedServers.clear();
  await Promise.all(
    servers.map(
      ({ server, sockets }) =>
        new Promise((resolve) => {
          if (!server.listening) {
            resolve();
            return;
          }

          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            globalThis.clearTimeout(watchdog);
            resolve();
          };
          const watchdog = globalThis.setTimeout(finish, 1000);
          server.close(finish);
          server.closeAllConnections();
          for (const socket of sockets) socket.destroy();
        })
    )
  );
});

describe('requestLayer', () => {
  it.each([1, 8])('uses the exact approved URL for layer %s', async (id) => {
    const { dependencies } = makeHarness();

    const result = await runAttempt(dependencies, id);

    expect(dependencies.fetch).toHaveBeenCalledTimes(1);
    expect(dependencies.fetch).toHaveBeenCalledWith(urls[id], {
      method: 'GET',
      signal: expect.any(Object),
    });
    expect(result.requestedUrl).toBe(urls[id]);
    expect(result.requestedLayerId).toBe(id);
  });

  it('retains multiple byte chunks unchanged, including a split multibyte sequence', async () => {
    const first = new Uint8Array([0x7b, 0x22, 0xc3]);
    const second = new Uint8Array([0xa9, 0x22, 0x7d]);
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ done: false, value: first })
        .mockResolvedValueOnce({ done: false, value: second })
        .mockResolvedValueOnce({ done: true }),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/final',
      status: 200,
      headers: { get: jest.fn(() => 'application/json; charset=utf-8') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = makeHarness({ response });

    const result = await runAttempt(dependencies);

    expect(result).toMatchObject({
      consultedAt: '2026-10-26T12:00:00.000Z',
      elapsedMs: 6,
      lastObservedStage: 'body_complete',
      responseUrl: response.url,
      httpStatus: 200,
      contentType: 'application/json; charset=utf-8',
      bodyComplete: true,
      receivedByteCount: 6,
      findings: [],
    });
    expect(result.bodyBytes).toEqual(
      new Uint8Array([0x7b, 0x22, 0xc3, 0xa9, 0x22, 0x7d])
    );
    expect(result).not.toHaveProperty('response');
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
    expect(first).toEqual(new Uint8Array([0x7b, 0x22, 0xc3]));
    expect(second).toEqual(new Uint8Array([0xa9, 0x22, 0x7d]));
  });

  it('distinguishes an empty complete body from no response', async () => {
    const reader = {
      read: jest.fn().mockResolvedValue({ done: true }),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/empty',
      status: 204,
      headers: { get: jest.fn(() => null) },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies } = makeHarness({ response });

    const result = await runAttempt(dependencies);

    expect(result).toMatchObject({
      lastObservedStage: 'body_complete',
      responseUrl: response.url,
      httpStatus: 204,
      contentType: null,
      bodyComplete: true,
      receivedByteCount: 0,
      findings: [],
    });
    expect(result.bodyBytes).toEqual(new Uint8Array());
  });

  it('ignores a stale timer callback after body completion and timer cleanup', async () => {
    const { dependencies, timers, controllers } = makeHarness();

    const result = await runAttempt(dependencies);
    timers[0].callback();

    expect(result.lastObservedStage).toBe('body_complete');
    expect(result.findings).toEqual([]);
    expect(controllers[0].abort).not.toHaveBeenCalled();
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records timeout before headers without fabricating response facts', async () => {
    const fetchStarted = deferred();
    const fetch = jest.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          fetchStarted.resolve();
          signal.addEventListener('abort', () => reject(signal.reason));
        })
    );
    const { dependencies, timers, controllers } = makeHarness({ fetch });

    const attempt = runAttempt(dependencies, 1, 75);
    await fetchStarted.promise;
    timers[0].callback();
    const result = await attempt;

    expect(controllers[0].abort).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      lastObservedStage: 'no_response',
      httpStatus: null,
      responseUrl: null,
      contentType: null,
      bodyBytes: null,
      bodyComplete: false,
      receivedByteCount: 0,
    });
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'timeout', phase: 'request' }),
    ]);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('preserves a late response after timer expiry and cancels its body', async () => {
    const fetchStarted = deferred();
    const fetchResult = deferred();
    const reader = {
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/late',
      status: 503,
      headers: { get: jest.fn(() => 'application/problem+json') },
      body: { getReader: jest.fn(() => reader) },
    };
    const fetch = jest.fn(() => {
      fetchStarted.resolve();
      return fetchResult.promise;
    });
    const { dependencies, timers, controllers } = makeHarness({ fetch });

    const attempt = runAttempt(dependencies, 8, 80);
    await fetchStarted.promise;
    timers[0].callback();
    fetchResult.resolve(response);
    const result = await attempt;

    expect(controllers[0].abort).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      lastObservedStage: 'headers_received',
      responseUrl: response.url,
      httpStatus: 503,
      contentType: 'application/problem+json',
      bodyBytes: new Uint8Array(),
      bodyComplete: false,
      receivedByteCount: 0,
    });
    expect(result.findings.map(({ code }) => code)).toEqual([
      'http_error',
      'timeout',
    ]);
    expect(reader.cancel).toHaveBeenCalledWith(controllers[0].signal.reason);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records timeout during body reading and preserves prior chunks and headers', async () => {
    const readStarted = deferred();
    const firstChunk = new Uint8Array([0x41, 0x42]);
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ done: false, value: firstChunk })
        .mockImplementationOnce(
          () =>
            new Promise((_resolve, reject) => {
              readStarted.resolve();
              activeSignal.addEventListener('abort', () =>
                reject(activeSignal.reason)
              );
            })
        ),
      releaseLock: jest.fn(),
    };
    let activeSignal;
    const response = {
      url: 'https://example.test/partial',
      status: 200,
      headers: { get: jest.fn(() => 'application/octet-stream') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers, controllers } = makeHarness({
      response,
      fetch: jest.fn(async (_url, { signal }) => {
        activeSignal = signal;
        return response;
      }),
    });

    const attempt = runAttempt(dependencies, 8, 90);
    await readStarted.promise;
    timers[0].callback();
    const result = await attempt;

    expect(controllers[0].abort).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      lastObservedStage: 'headers_received',
      responseUrl: response.url,
      httpStatus: 200,
      contentType: 'application/octet-stream',
      bodyComplete: false,
      receivedByteCount: 2,
    });
    expect(result.bodyBytes).toEqual(firstChunk);
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'timeout', phase: 'body' }),
    ]);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('retains a chunk resolved after timeout, cancels the remaining stream and releases the reader', async () => {
    const readStarted = deferred();
    const pendingRead = deferred();
    const reader = {
      read: jest.fn(() => {
        readStarted.resolve();
        return pendingRead.promise;
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/late-chunk',
      status: 200,
      headers: { get: jest.fn(() => null) },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers, controllers } = makeHarness({ response });

    const attempt = runAttempt(dependencies);
    await readStarted.promise;
    timers[0].callback();
    pendingRead.resolve({ done: false, value: new Uint8Array([7, 8, 9]) });
    const result = await attempt;

    expect(result).toMatchObject({
      lastObservedStage: 'headers_received',
      bodyComplete: false,
      receivedByteCount: 3,
    });
    expect(result.bodyBytes).toEqual(new Uint8Array([7, 8, 9]));
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'timeout', phase: 'body' }),
    ]);
    expect(reader.cancel).toHaveBeenCalledWith(controllers[0].signal.reason);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records a late successful end-of-stream without a timeout finding', async () => {
    const readStarted = deferred();
    const pendingRead = deferred();
    const reader = {
      read: jest.fn(() => {
        readStarted.resolve();
        return pendingRead.promise;
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/late-complete',
      status: 200,
      headers: { get: jest.fn(() => null) },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = makeHarness({ response });

    const attempt = runAttempt(dependencies);
    await readStarted.promise;
    timers[0].callback();
    pendingRead.resolve({ done: true });
    const result = await attempt;

    expect(result).toMatchObject({
      lastObservedStage: 'body_complete',
      bodyComplete: true,
      receivedByteCount: 0,
      bodyBytes: new Uint8Array(),
    });
    expect(result.findings).toEqual([]);
    expect(reader.cancel).not.toHaveBeenCalled();
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records an ordinary request failure and clears its timer without retrying', async () => {
    const originalError = Object.assign(new TypeError('fetch failed'), {
      code: 'ECONNRESET',
    });
    const fetch = jest.fn().mockRejectedValue(originalError);
    const { dependencies, timers } = makeHarness({ fetch });

    const result = await runAttempt(dependencies);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      lastObservedStage: 'no_response',
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      bodyBytes: null,
      bodyComplete: false,
      receivedByteCount: 0,
    });
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'request_failed',
        phase: 'request',
        errorName: 'TypeError',
        errorMessage: 'fetch failed',
        errorCode: 'ECONNRESET',
      }),
    ]);
    expect(result.runtimeError).toEqual({
      name: 'TypeError',
      message: 'fetch failed',
      code: 'ECONNRESET',
      cause: null,
    });
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('retains a bounded nested cause for fetch failures in memory', async () => {
    const cause = Object.assign(new Error('connect ECONNRESET'), {
      code: 'ECONNRESET',
      cause: new Error('socket details', {
        cause: new Error('additional details', {
          cause: new Error('deepest detail'),
        }),
      }),
    });
    const fetchError = Object.assign(new TypeError('fetch failed'), {
      cause,
    });
    const { dependencies } = makeHarness({
      fetch: jest.fn().mockRejectedValue(fetchError),
    });

    const result = await runAttempt(dependencies);

    expect(result.findings[0]).toMatchObject({
      code: 'request_failed',
      errorName: 'TypeError',
      errorMessage: 'fetch failed',
      errorCode: null,
    });
    expect(result.runtimeError).toEqual({
      name: 'TypeError',
      message: 'fetch failed',
      code: null,
      cause: {
        name: 'Error',
        message: 'connect ECONNRESET',
        code: 'ECONNRESET',
        cause: {
          name: 'Error',
          message: 'socket details',
          code: null,
          cause: {
            name: 'Error',
            message: 'additional details',
            code: null,
            cause: { truncated: true },
          },
        },
      },
    });
  });

  it('does not infer a timeout from an abort-shaped error without timer expiry', async () => {
    const abortError = Object.assign(new Error('aborted elsewhere'), {
      name: 'AbortError',
    });
    const fetch = jest.fn().mockRejectedValue(abortError);
    const { dependencies } = makeHarness({ fetch });

    const result = await runAttempt(dependencies);

    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'request_failed', phase: 'request' }),
    ]);
  });

  it('preserves an unrelated request failure that settles after timer expiry', async () => {
    const fetchStarted = deferred();
    const fetchResult = deferred();
    const originalError = Object.assign(new Error('connection reset'), {
      code: 'ECONNRESET',
    });
    const fetch = jest.fn(() => {
      fetchStarted.resolve();
      return fetchResult.promise;
    });
    const { dependencies, timers } = makeHarness({ fetch });

    const attempt = runAttempt(dependencies);
    await fetchStarted.promise;
    timers[0].callback();
    fetchResult.reject(originalError);
    const result = await attempt;

    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'request_failed',
        phase: 'request',
        errorMessage: 'connection reset',
        errorCode: 'ECONNRESET',
      }),
    ]);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records an ordinary body failure and preserves received bytes', async () => {
    const originalCause = Object.assign(new Error('socket closed'), {
      code: 'ECONNRESET',
    });
    const originalError = Object.assign(
      new Error('stream interrupted', { cause: originalCause }),
      {
        code: 'ERR_STREAM_PREMATURE_CLOSE',
      }
    );
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ done: false, value: new Uint8Array([4, 5]) })
        .mockRejectedValueOnce(originalError),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/interrupted',
      status: 200,
      headers: { get: jest.fn(() => 'application/json') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = makeHarness({ response });

    const result = await runAttempt(dependencies);

    expect(result.lastObservedStage).toBe('headers_received');
    expect(result.bodyComplete).toBe(false);
    expect(result.bodyBytes).toEqual(new Uint8Array([4, 5]));
    expect(result.receivedByteCount).toBe(2);
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'body_read_failed',
        phase: 'body',
        errorMessage: 'stream interrupted',
        errorCode: 'ERR_STREAM_PREMATURE_CLOSE',
      }),
    ]);
    expect(result.runtimeError).toEqual({
      name: 'Error',
      message: 'stream interrupted',
      code: 'ERR_STREAM_PREMATURE_CLOSE',
      cause: {
        name: 'Error',
        message: 'socket closed',
        code: 'ECONNRESET',
        cause: null,
      },
    });
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('preserves an unrelated body failure that settles after timer expiry', async () => {
    const readStarted = deferred();
    const pendingRead = deferred();
    const originalError = Object.assign(new Error('source stream error'), {
      code: 'ERR_STREAM_FAILURE',
    });
    const reader = {
      read: jest.fn(() => {
        readStarted.resolve();
        return pendingRead.promise;
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://example.test/body-race',
      status: 200,
      headers: { get: jest.fn(() => null) },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = makeHarness({ response });

    const attempt = runAttempt(dependencies);
    await readStarted.promise;
    timers[0].callback();
    pendingRead.reject(originalError);
    const result = await attempt;

    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'body_read_failed',
        phase: 'body',
        errorMessage: 'source stream error',
        errorCode: 'ERR_STREAM_FAILURE',
      }),
    ]);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('preserves an HTTP error finding alongside a body failure', async () => {
    const response = {
      url: 'https://example.test/error',
      status: 503,
      headers: { get: jest.fn(() => 'application/json') },
      body: {
        getReader: jest.fn(() => ({
          read: jest.fn().mockRejectedValue(new Error('read failed')),
          releaseLock: jest.fn(),
        })),
      },
    };
    const { dependencies } = makeHarness({ response });

    const result = await runAttempt(dependencies);

    expect(result.httpStatus).toBe(503);
    expect(result.findings.map(({ code }) => code)).toEqual([
      'http_error',
      'body_read_failed',
    ]);
  });

  it('clears a distinct timer for each attempt and does not retry either request', async () => {
    const fetch = jest.fn(async () => ({
      url: '',
      status: 200,
      headers: { get: jest.fn(() => null) },
      body: null,
    }));
    const { dependencies, timers, controllers } = makeHarness({ fetch });

    await runAttempt(dependencies, 1, 10);
    await runAttempt(dependencies, 8, 20);

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(timers.map(({ delayMs }) => delayMs)).toEqual([10, 20]);
    expect(controllers).toHaveLength(2);
    expect(controllers[0]).not.toBe(controllers[1]);
    expect(dependencies.clearTimer).toHaveBeenCalledTimes(2);
    expect(dependencies.clearTimer).toHaveBeenNthCalledWith(1, timers[0]);
    expect(dependencies.clearTimer).toHaveBeenNthCalledWith(2, timers[1]);
  });

  it('uses native fetch and aborts before loopback response headers', async () => {
    const requestSeen = deferred();
    const nativeFailure = deferred();
    const owned = await startLoopbackServer(() => {
      requestSeen.resolve();
    });
    let timerCallback;
    const dependencies = {
      fetch: async (approvedUrl, options) => {
        expect(approvedUrl).toBe(urls[1]);
        try {
          return await globalThis.fetch(owned.url, options);
        } catch (error) {
          nativeFailure.resolve({ error, reason: options.signal.reason });
          throw error;
        }
      },
      setTimer: jest.fn((callback) => {
        timerCallback = callback;
        return { controlled: true };
      }),
      clearTimer: jest.fn(),
    };

    const attempt = runAttempt(dependencies, 1, 500);
    await requestSeen.promise;
    timerCallback();
    const result = await attempt;
    const observed = await nativeFailure.promise;

    expect(result).toMatchObject({
      requestedUrl: urls[1],
      lastObservedStage: 'no_response',
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      bodyBytes: null,
      bodyComplete: false,
      receivedByteCount: 0,
    });
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'timeout', phase: 'request' }),
    ]);
    expect(observed.error).toBe(observed.reason);
    expect(dependencies.clearTimer).toHaveBeenCalledTimes(1);
  }, 8000);

  it('uses native fetch and retains partial loopback bytes when aborted during body reading', async () => {
    const firstChunkSeen = deferred();
    const secondReadStarted = deferred();
    const nativeReadFailure = deferred();
    const owned = await startLoopbackServer((_request, response) => {
      response.writeHead(200, { 'content-type': 'application/octet-stream' });
      response.flushHeaders();
      response.write(new Uint8Array([0x31, 0x32, 0x33]));
    });
    let timerCallback;
    let observedResponseUrl;
    const dependencies = {
      fetch: async (approvedUrl, options) => {
        expect(approvedUrl).toBe(urls[8]);
        const response = await globalThis.fetch(owned.url, options);
        observedResponseUrl = response.url;
        const nativeReader = response.body.getReader();
        let readCount = 0;
        return {
          url: response.url,
          status: response.status,
          headers: response.headers,
          body: {
            getReader: () => ({
              read: async () => {
                readCount += 1;
                if (readCount === 2) secondReadStarted.resolve();
                try {
                  const readResult = await nativeReader.read();
                  if (readCount === 1 && !readResult.done) {
                    firstChunkSeen.resolve(readResult.value);
                  }
                  return readResult;
                } catch (error) {
                  nativeReadFailure.resolve({
                    error,
                    reason: options.signal.reason,
                  });
                  throw error;
                }
              },
              cancel: (reason) => nativeReader.cancel(reason),
              releaseLock: () => nativeReader.releaseLock(),
            }),
          },
        };
      },
      setTimer: jest.fn((callback) => {
        timerCallback = callback;
        return { controlled: true };
      }),
      clearTimer: jest.fn(),
    };

    const attempt = runAttempt(dependencies, 8, 500);
    const firstChunk = await firstChunkSeen.promise;
    await secondReadStarted.promise;
    timerCallback();
    const result = await attempt;
    const observed = await nativeReadFailure.promise;

    expect(result).toMatchObject({
      requestedUrl: urls[8],
      lastObservedStage: 'headers_received',
      responseUrl: observedResponseUrl,
      httpStatus: 200,
      contentType: 'application/octet-stream',
      bodyComplete: false,
      receivedByteCount: firstChunk.byteLength,
    });
    expect(result.bodyBytes).toEqual(firstChunk);
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'timeout', phase: 'body' }),
    ]);
    expect(observed.error).toBe(observed.reason);
    expect(dependencies.clearTimer).toHaveBeenCalledTimes(1);
  }, 8000);

  it('rejects unsupported layers and invalid timeout configuration before HTTP', async () => {
    const { dependencies } = makeHarness();

    await expect(runAttempt(dependencies, 2, 100)).rejects.toThrow(
      'requestedLayerId must be 1 or 8.'
    );
    await expect(runAttempt(dependencies, 1, 0)).rejects.toThrow(
      'timeoutMs must be an integer'
    );
    expect(dependencies.fetch).not.toHaveBeenCalled();
    expect(dependencies.setTimer).not.toHaveBeenCalled();
  });
});
