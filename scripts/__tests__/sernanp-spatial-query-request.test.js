import { URL } from 'node:url';
import { requestCandidateLayer } from '../sernanp-spatial-query-request.js';

const approvedEndpoints = {
  1: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1/query',
  8: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8/query',
};

const candidateParameters = [
  ['where', '1=1'],
  ['outFields', 'objectid,anp_nomb'],
  ['returnGeometry', 'true'],
  ['returnIdsOnly', 'false'],
  ['returnCountOnly', 'false'],
  ['orderByFields', 'objectid ASC'],
  ['resultRecordCount', '1'],
  ['f', 'json'],
];

const createHarness = ({ fetch, response } = {}) => {
  const timers = [];
  const controllers = [];
  const defaultReader = {
    read: jest.fn().mockResolvedValue({ done: true }),
    cancel: jest.fn().mockResolvedValue(undefined),
    releaseLock: jest.fn(),
  };
  const defaultResponse = response ?? {
    url: 'https://geoservicios.sernanp.gob.pe/final-response',
    status: 200,
    headers: { get: jest.fn(() => 'application/json; charset=utf-8') },
    body: { getReader: jest.fn(() => defaultReader) },
  };
  const dependencies = {
    fetch: fetch ?? jest.fn(async () => defaultResponse),
    now: jest.fn(() => '2026-10-28T12:00:00.000Z'),
    monotonicNow: jest.fn().mockReturnValueOnce(10).mockReturnValueOnce(18),
    setTimer: jest.fn((callback, delayMs) => {
      const timer = { callback, delayMs };
      timers.push(timer);
      return timer;
    }),
    clearTimer: jest.fn(),
    createAbortController: jest.fn(() => {
      const controller = new globalThis.AbortController();
      const abortSpy = jest.spyOn(controller, 'abort');
      controllers.push({ controller, abortSpy });
      return controller;
    }),
  };

  return {
    dependencies,
    timers,
    controllers,
    response: defaultResponse,
    reader: defaultReader,
  };
};

const attemptLayer = (dependencies, requestedLayerId = 1, timeoutMs = 30000) =>
  requestCandidateLayer({ requestedLayerId, timeoutMs }, dependencies);

const expectFixedGet = (fetchMock, requestedLayerId) => {
  expect(fetchMock).toHaveBeenCalledTimes(1);

  const [requestUrl, requestOptions] = fetchMock.mock.calls[0];
  const parsedUrl = new URL(requestUrl);
  const endpoint = `${parsedUrl.origin}${parsedUrl.pathname}`;

  expect(endpoint).toBe(approvedEndpoints[requestedLayerId]);
  expect(parsedUrl.searchParams.size).toBe(candidateParameters.length);
  expect([...parsedUrl.searchParams.keys()].sort()).toEqual(
    candidateParameters.map(([key]) => key).sort()
  );
  for (const [key, value] of candidateParameters) {
    expect(parsedUrl.searchParams.getAll(key)).toEqual([value]);
  }
  expect(requestOptions).toEqual(
    expect.objectContaining({
      method: 'GET',
      signal: expect.any(Object),
    })
  );
  expect(requestOptions).not.toHaveProperty('body');
};

describe('requestCandidateLayer', () => {
  it.each([1, 8])(
    'uses the approved endpoint and fixed GET parameters for layer %s',
    async (layerId) => {
      const { dependencies, response, reader } = createHarness();

      const result = await attemptLayer(dependencies, layerId);

      expectFixedGet(dependencies.fetch, layerId);
      expect(result).toMatchObject({
        requestedLayerId: layerId,
        requestedUrl: expect.stringContaining(approvedEndpoints[layerId]),
        responseUrl: response.url,
        httpStatus: response.status,
        contentType: 'application/json; charset=utf-8',
        lastObservedStage: 'body_complete',
        bodyComplete: true,
      });
      expect(reader.read).toHaveBeenCalledTimes(1);
      expect(dependencies.clearTimer).toHaveBeenCalledTimes(1);
    }
  );

  it('makes one fetch call and does not retry a rejected request', async () => {
    const fetchError = new TypeError('controlled fetch rejection');
    const fetch = jest.fn().mockRejectedValue(fetchError);
    const { dependencies, timers } = createHarness({ fetch });

    const result = await attemptLayer(dependencies, 8);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      requestedLayerId: 8,
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      lastObservedStage: 'no_response',
      bodyBytes: null,
      receivedByteCount: 0,
      bodyComplete: false,
    });
    expect(result.requestFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'request_failed',
          message: 'The request failed before a response was received.',
          errorName: 'TypeError',
          errorMessage: 'controlled fetch rejection',
          errorCode: null,
        }),
      ])
    );
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('copies and concatenates every complete byte chunk without decoding', async () => {
    const first = new Uint8Array([0x00, 0xff, 0xc3]);
    const second = new Uint8Array([0xa9, 0x7f]);
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ done: false, value: first })
        .mockResolvedValueOnce({ done: false, value: second })
        .mockResolvedValueOnce({ done: true }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/final-bytes',
      status: 200,
      headers: { get: jest.fn(() => 'application/octet-stream') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies } = createHarness({ response });

    const result = await attemptLayer(dependencies);

    expect(result.bodyBytes).toEqual(
      new Uint8Array([0x00, 0xff, 0xc3, 0xa9, 0x7f])
    );
    expect(result).toMatchObject({
      receivedByteCount: 5,
      preservedByteCount: 5,
      bodyComplete: true,
      lastObservedStage: 'body_complete',
    });
    first.fill(0);
    second.fill(0);
    expect(result.bodyBytes).toEqual(
      new Uint8Array([0x00, 0xff, 0xc3, 0xa9, 0x7f])
    );
    expect(reader.read).toHaveBeenCalledTimes(3);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
  });

  it('distinguishes an empty complete response body from no response', async () => {
    const { dependencies, response, reader } = createHarness();

    const result = await attemptLayer(dependencies);

    expect(result).toMatchObject({
      responseUrl: response.url,
      httpStatus: response.status,
      bodyBytes: new Uint8Array(),
      receivedByteCount: 0,
      preservedByteCount: 0,
      bodyComplete: true,
      lastObservedStage: 'body_complete',
    });
    expect(reader.read).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['unsupported layer zero', 0, 30000],
    ['unsupported layer two', 2, 30000],
    ['string layer identity', '1', 30000],
    ['zero timeout', 1, 0],
    ['string timeout', 1, '30000'],
    ['fractional timeout', 1, 1.5],
    ['timeout above the accepted maximum', 1, 2147483648],
  ])(
    'rejects %s before fetch or timer creation',
    async (_description, requestedLayerId, timeoutMs) => {
      const { dependencies } = createHarness();

      await expect(
        requestCandidateLayer({ requestedLayerId, timeoutMs }, dependencies)
      ).rejects.toThrow();

      expect(dependencies.fetch).not.toHaveBeenCalled();
      expect(dependencies.setTimer).not.toHaveBeenCalled();
    }
  );

  it('retains available HTTP facts and clears the timer after a complete body read', async () => {
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/redirected-query',
      status: 503,
      headers: { get: jest.fn(() => 'application/json') },
      body: {
        getReader: jest.fn(() => ({
          read: jest.fn().mockResolvedValue({ done: true }),
          cancel: jest.fn().mockResolvedValue(undefined),
          releaseLock: jest.fn(),
        })),
      },
    };
    const { dependencies, timers } = createHarness({ response });

    const result = await attemptLayer(dependencies);

    expect(result).toMatchObject({
      responseUrl: response.url,
      httpStatus: 503,
      contentType: 'application/json',
      lastObservedStage: 'body_complete',
      bodyComplete: true,
      receivedByteCount: 0,
    });
    expect(result.requestFindings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
    expect(dependencies.clearTimer).toHaveBeenCalledTimes(1);
  });

  it('preserves an HTTP error finding and partial bytes when body reading fails', async () => {
    const partialBytes = new Uint8Array([0x7b, 0x22, 0xff]);
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ done: false, value: partialBytes })
        .mockRejectedValueOnce(
          Object.assign(new Error('controlled stream failure'), {
            code: 'E_STREAM_CONTROLLED',
          })
        ),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/error-with-body-failure',
      status: 503,
      headers: { get: jest.fn(() => 'application/json') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = createHarness({ response });

    const result = await attemptLayer(dependencies);

    expect(result).toMatchObject({
      responseUrl: response.url,
      httpStatus: 503,
      contentType: 'application/json',
      bodyBytes: partialBytes,
      receivedByteCount: partialBytes.byteLength,
      preservedByteCount: partialBytes.byteLength,
      bodyComplete: false,
      lastObservedStage: 'headers_received',
    });
    expect(result.requestFindings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(result.bodyFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'body_read_failed',
          phase: 'body',
          message: 'The response body could not be read completely.',
          errorName: 'Error',
          errorMessage: 'controlled stream failure',
          errorCode: 'E_STREAM_CONTROLLED',
        }),
      ])
    );
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('records timeout before headers only when fetch rejects with this attempt’s abort reason', async () => {
    let markFetchStarted;
    const fetchStarted = new Promise((resolve) => {
      markFetchStarted = resolve;
    });
    const fetch = jest.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          markFetchStarted();
          signal.addEventListener('abort', () => reject(signal.reason), {
            once: true,
          });
        })
    );
    const { dependencies, timers, controllers } = createHarness({ fetch });

    const attempt = attemptLayer(dependencies, 8, 4500);
    await fetchStarted;
    expect(dependencies.clearTimer).not.toHaveBeenCalled();

    timers[0].callback();
    const result = await attempt;

    expect(controllers[0].abortSpy).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      lastObservedStage: 'no_response',
      responseUrl: null,
      httpStatus: null,
      contentType: null,
      bodyBytes: null,
      receivedByteCount: 0,
      bodyComplete: false,
    });
    expect(result.requestFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'timeout', phase: 'request' }),
      ])
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('does not infer timeout from an unrelated AbortError after timer expiry', async () => {
    let markFetchStarted;
    const fetchStarted = new Promise((resolve) => {
      markFetchStarted = resolve;
    });
    const unrelatedAbortError = Object.assign(new Error('unrelated abort'), {
      name: 'AbortError',
      code: 'E_UNRELATED_ABORT',
    });
    const fetch = jest.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          markFetchStarted();
          signal.addEventListener('abort', () => reject(unrelatedAbortError), {
            once: true,
          });
        })
    );
    const { dependencies, timers } = createHarness({ fetch });

    const attempt = attemptLayer(dependencies);
    await fetchStarted;
    timers[0].callback();
    const result = await attempt;

    expect(result.requestFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'request_failed',
          phase: 'request',
          message: 'The request failed before a response was received.',
          errorName: 'AbortError',
          errorMessage: 'unrelated abort',
          errorCode: 'E_UNRELATED_ABORT',
        }),
      ])
    );
    expect(result.requestFindings).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'timeout' })])
    );
  });

  it('retains late response facts and releases its reader after timer expiry', async () => {
    let resolveFetch;
    let markFetchStarted;
    const fetchStarted = new Promise((resolve) => {
      markFetchStarted = resolve;
    });
    const reader = {
      read: jest.fn(),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/late-headers',
      status: 503,
      headers: { get: jest.fn(() => 'application/json') },
      body: { getReader: jest.fn(() => reader) },
    };
    const fetch = jest.fn(() => {
      markFetchStarted();
      return new Promise((resolve) => {
        resolveFetch = resolve;
      });
    });
    const { dependencies, timers } = createHarness({ fetch });

    const attempt = attemptLayer(dependencies);
    await fetchStarted;
    timers[0].callback();
    resolveFetch(response);
    const result = await attempt;

    expect(result).toMatchObject({
      responseUrl: response.url,
      httpStatus: 503,
      contentType: 'application/json',
      lastObservedStage: 'headers_received',
      bodyBytes: new Uint8Array(),
      bodyComplete: false,
      captureStatus: 'interrupted',
    });
    expect(result.requestFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'http_error' }),
        expect.objectContaining({ code: 'timeout', phase: 'request' }),
      ])
    );
    expect(reader.read).not.toHaveBeenCalled();
    expect(reader.cancel).toHaveBeenCalledTimes(1);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('retains a chunk delivered after timeout and stops further body reads', async () => {
    let resolveRead;
    let markReadStarted;
    const readStarted = new Promise((resolve) => {
      markReadStarted = resolve;
    });
    const lateChunk = new Uint8Array([0x10, 0x20, 0x30]);
    const reader = {
      read: jest.fn(() => {
        markReadStarted();
        return new Promise((resolve) => {
          resolveRead = resolve;
        });
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/late-chunk',
      status: 200,
      headers: { get: jest.fn(() => 'application/octet-stream') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = createHarness({ response });

    const attempt = attemptLayer(dependencies);
    await readStarted;
    timers[0].callback();
    resolveRead({ done: false, value: lateChunk });
    const result = await attempt;

    expect(result.bodyBytes).toEqual(lateChunk);
    expect(result).toMatchObject({
      receivedByteCount: lateChunk.byteLength,
      preservedByteCount: lateChunk.byteLength,
      bodyComplete: false,
      captureStatus: 'interrupted',
      lastObservedStage: 'headers_received',
    });
    expect(result.bodyFindings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'timeout' })])
    );
    expect(reader.read).toHaveBeenCalledTimes(1);
    expect(reader.cancel).toHaveBeenCalledTimes(1);
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it('preserves body completion when a pending read resolves done after timer expiry', async () => {
    let resolveRead;
    let markReadStarted;
    const readStarted = new Promise((resolve) => {
      markReadStarted = resolve;
    });
    const reader = {
      read: jest.fn(() => {
        markReadStarted();
        return new Promise((resolve) => {
          resolveRead = resolve;
        });
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/completion-after-timer',
      status: 200,
      headers: { get: jest.fn(() => 'application/octet-stream') },
      body: { getReader: jest.fn(() => reader) },
    };
    const { dependencies, timers } = createHarness({ response });

    const attempt = attemptLayer(dependencies);
    await readStarted;
    timers[0].callback();
    resolveRead({ done: true });
    const result = await attempt;

    expect(result).toMatchObject({
      bodyBytes: new Uint8Array(),
      receivedByteCount: 0,
      preservedByteCount: 0,
      bodyComplete: true,
      captureStatus: 'complete',
      lastObservedStage: 'body_complete',
    });
    expect(result.bodyFindings).toEqual([]);
    expect(reader.cancel).not.toHaveBeenCalled();
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
  });

  it.each([
    ['exactly at the threshold', 16 * 1024 * 1024, 0],
    ['across the threshold', 16 * 1024 * 1024 + 11, 11],
  ])(
    'stops body reading %s and preserves the full crossing chunk',
    async (_description, chunkSize, expectedOvershoot) => {
      const chunk = new Uint8Array(chunkSize).fill(0xa5);
      const reader = {
        read: jest.fn().mockResolvedValue({ done: false, value: chunk }),
        cancel: jest.fn().mockResolvedValue(undefined),
        releaseLock: jest.fn(),
      };
      const response = {
        url: 'https://geoservicios.sernanp.gob.pe/threshold-response',
        status: 200,
        headers: { get: jest.fn(() => 'application/json') },
        body: { getReader: jest.fn(() => reader) },
      };
      const { dependencies, timers } = createHarness({ response });

      const result = await attemptLayer(dependencies);

      expect(result.bodyBytes.byteLength).toBe(chunk.byteLength);
      expect(
        result.bodyBytes.every((byte, index) => byte === chunk[index])
      ).toBe(true);
      expect(result).toMatchObject({
        responseByteThreshold: 16 * 1024 * 1024,
        responseThresholdOvershootByteCount: expectedOvershoot,
        byteThresholdScope: 'response',
        captureStatus: 'threshold_stopped',
        receivedByteCount: chunkSize,
        preservedByteCount: chunkSize,
        bodyComplete: false,
        lastObservedStage: 'headers_received',
      });
      expect(result.bodyFindings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'response_byte_threshold_reached' }),
        ])
      );
      expect(reader.read).toHaveBeenCalledTimes(1);
      expect(reader.cancel).toHaveBeenCalledTimes(1);
      expect(reader.releaseLock).toHaveBeenCalledTimes(1);
      expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
    }
  );

  it('keeps the independent timeout active through a pending body read and cleans up after abort', async () => {
    let markReadStarted;
    const readStarted = new Promise((resolve) => {
      markReadStarted = resolve;
    });
    const reader = {
      read: jest.fn(() => {
        markReadStarted();
        return new Promise((_resolve, reject) => {
          const requestSignal = fetch.mock.calls[0][1].signal;
          requestSignal.addEventListener(
            'abort',
            () => reject(requestSignal.reason),
            { once: true }
          );
        });
      }),
      cancel: jest.fn().mockResolvedValue(undefined),
      releaseLock: jest.fn(),
    };
    const response = {
      url: 'https://geoservicios.sernanp.gob.pe/response',
      status: 200,
      headers: { get: jest.fn(() => 'application/json') },
      body: { getReader: jest.fn(() => reader) },
    };
    const fetch = jest.fn(async () => response);
    const { dependencies, timers, controllers } = createHarness({
      fetch,
      response,
    });

    const attempt = attemptLayer(dependencies, 1, 4500);
    await readStarted;

    expect(dependencies.setTimer).toHaveBeenCalledTimes(1);
    expect(timers[0].delayMs).toBe(4500);
    expect(dependencies.clearTimer).not.toHaveBeenCalled();

    timers[0].callback();
    const result = await attempt;

    expect(controllers[0].abortSpy).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      responseUrl: response.url,
      httpStatus: response.status,
      contentType: 'application/json',
      lastObservedStage: 'headers_received',
      bodyComplete: false,
    });
    expect(result.bodyFindings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'timeout' })])
    );
    expect(reader.releaseLock).toHaveBeenCalledTimes(1);
    expect(dependencies.clearTimer).toHaveBeenCalledWith(timers[0]);
    expect(dependencies.clearTimer).toHaveBeenCalledTimes(1);

    timers[0].callback();
    expect(controllers[0].abortSpy).toHaveBeenCalledTimes(1);
  });
});
