import { requestLayer } from '../sernanp-request.js';

const urls = {
  1: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson',
  8: 'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson',
};

const makeDependencies = (overrides = {}) => {
  const calls = [];
  const response = {
    url: 'https://example.test/final',
    status: 200,
    headers: {
      get: jest.fn(() => 'application/json; charset=utf-8'),
    },
    body: { getReader: jest.fn() },
  };
  const dependencies = {
    fetch: jest.fn(async (...args) => {
      calls.push(args);
      return response;
    }),
    now: jest.fn(() => '2026-10-26T12:00:00.000Z'),
    monotonicNow: jest.fn().mockReturnValueOnce(10).mockReturnValueOnce(16),
    setTimer: jest.fn(),
    clearTimer: jest.fn(),
    createAbortController: jest.fn(() => ({ signal: { controlled: true } })),
    ...overrides,
  };
  return { dependencies, response, calls };
};

describe('requestLayer', () => {
  it.each([1, 8])('uses the exact approved URL for layer %s', async (id) => {
    const { dependencies } = makeDependencies();

    const result = await requestLayer(
      { requestedLayerId: id, timeoutMs: 1200 },
      dependencies
    );

    expect(dependencies.fetch).toHaveBeenCalledTimes(1);
    expect(dependencies.fetch).toHaveBeenCalledWith(urls[id], {
      method: 'GET',
      signal: { controlled: true },
    });
    expect(result.requestedUrl).toBe(urls[id]);
    expect(result.requestedLayerId).toBe(id);
  });

  it('returns available response headers and leaves the body unread', async () => {
    const { dependencies, response } = makeDependencies();

    const result = await requestLayer(
      { requestedLayerId: 1, timeoutMs: 5000 },
      dependencies
    );

    expect(result).toMatchObject({
      consultedAt: '2026-10-26T12:00:00.000Z',
      timeoutMs: 5000,
      elapsedMs: 6,
      lastObservedStage: 'headers_received',
      responseUrl: 'https://example.test/final',
      httpStatus: 200,
      contentType: 'application/json; charset=utf-8',
      bodyComplete: false,
      receivedByteCount: 0,
      findings: [],
      response,
    });
    expect(result.bodyBytes).toEqual(new Uint8Array());
    expect(response.body.getReader).not.toHaveBeenCalled();
    expect(dependencies.setTimer).not.toHaveBeenCalled();
  });

  it('records a non-success HTTP status without consuming its body', async () => {
    const { dependencies, response } = makeDependencies();
    response.status = 503;

    const result = await requestLayer(
      { requestedLayerId: 8, timeoutMs: 50 },
      dependencies
    );

    expect(result.httpStatus).toBe(503);
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'http_error',
        phase: 'request',
        errorName: null,
        errorMessage: null,
        errorCode: null,
      }),
    ]);
    expect(dependencies.fetch).toHaveBeenCalledTimes(1);
  });

  it('returns a pre-response source failure with unavailable facts null', async () => {
    const originalError = Object.assign(new TypeError('fetch failed'), {
      code: 'ECONNRESET',
    });
    const { dependencies } = makeDependencies({
      fetch: jest.fn().mockRejectedValue(originalError),
    });

    const result = await requestLayer(
      { requestedLayerId: 1, timeoutMs: 100 },
      dependencies
    );

    expect(result).toMatchObject({
      requestedLayerId: 1,
      requestedUrl: urls[1],
      consultedAt: '2026-10-26T12:00:00.000Z',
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
    expect(dependencies.fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported layers and invalid timeout configuration before HTTP', async () => {
    const { dependencies } = makeDependencies();

    await expect(
      requestLayer({ requestedLayerId: 2, timeoutMs: 100 }, dependencies)
    ).rejects.toThrow('requestedLayerId must be 1 or 8.');
    await expect(
      requestLayer({ requestedLayerId: 1, timeoutMs: 0 }, dependencies)
    ).rejects.toThrow('timeoutMs must be an integer');
    expect(dependencies.fetch).not.toHaveBeenCalled();
  });
});
