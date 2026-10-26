const APPROVED_URLS = new Map([
  [
    1,
    'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson',
  ],
  [
    8,
    'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson',
  ],
]);

const defaultDependencies = {
  fetch: (...args) => globalThis.fetch(...args),
  now: () => new Date().toISOString(),
  monotonicNow: () => globalThis.performance.now(),
  setTimer: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimer: (timer) => globalThis.clearTimeout(timer),
  createAbortController: () => new globalThis.AbortController(),
};

const makeFinding = (code, phase, message, error = null) => ({
  code,
  phase,
  message,
  errorName: error?.name ?? null,
  errorMessage: error?.message ?? null,
  errorCode: error?.code ?? null,
  sourceDetails: null,
});

const validateOptions = ({ requestedLayerId, timeoutMs }) => {
  if (!APPROVED_URLS.has(requestedLayerId)) {
    throw new RangeError('requestedLayerId must be 1 or 8.');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
    throw new RangeError(
      'timeoutMs must be an integer from 1 through 2147483647.'
    );
  }
};

/**
 * Make one GET attempt for an approved layer and return observed request facts.
 * T008 stops when headers arrive; the body remains unread and incomplete for
 * T009 to consume. Timer and cancellation dependencies are exposed here for
 * that extension, but T008 does not yet enforce a timeout.
 */
export async function requestLayer(options, dependencies = {}) {
  validateOptions(options);
  const { requestedLayerId, timeoutMs } = options;
  const deps = { ...defaultDependencies, ...dependencies };
  const requestedUrl = APPROVED_URLS.get(requestedLayerId);
  const consultedAt = deps.now();
  const startedAt = deps.monotonicNow();
  const controller = deps.createAbortController();
  const result = {
    requestedLayerId,
    requestedUrl,
    consultedAt,
    timeoutMs,
    elapsedMs: 0,
    lastObservedStage: 'no_response',
    responseUrl: null,
    httpStatus: null,
    contentType: null,
    bodyBytes: null,
    bodyComplete: false,
    receivedByteCount: 0,
    findings: [],
  };

  let response;
  try {
    response = await deps.fetch(requestedUrl, {
      method: 'GET',
      signal: controller.signal,
    });
  } catch (error) {
    result.findings.push(
      makeFinding(
        'request_failed',
        'request',
        'The HTTP request failed before a response was received.',
        error
      )
    );
    result.elapsedMs = Math.max(0, deps.monotonicNow() - startedAt);
    return result;
  }

  result.lastObservedStage = 'headers_received';
  result.responseUrl = response.url || null;
  result.httpStatus = response.status;
  result.contentType = response.headers?.get('content-type') ?? null;
  result.bodyBytes = new Uint8Array();
  result.receivedByteCount = 0;
  if (response.status < 200 || response.status > 299) {
    result.findings.push(
      makeFinding(
        'http_error',
        'request',
        `The HTTP response status ${response.status} is outside the successful range.`
      )
    );
  }
  result.elapsedMs = Math.max(0, deps.monotonicNow() - startedAt);
  result.response = response;
  return result;
}
