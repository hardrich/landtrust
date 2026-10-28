import { URL, URLSearchParams } from 'node:url';

const APPROVED_ENDPOINTS = new Map([
  [
    1,
    'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1/query',
  ],
  [
    8,
    'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8/query',
  ],
]);

const CANDIDATE_PARAMETERS = [
  ['where', '1=1'],
  ['outFields', 'objectid,anp_nomb'],
  ['returnGeometry', 'true'],
  ['returnIdsOnly', 'false'],
  ['returnCountOnly', 'false'],
  ['orderByFields', 'objectid ASC'],
  ['resultRecordCount', '1'],
  ['f', 'json'],
];

const RESPONSE_BYTE_THRESHOLD = 16 * 1024 * 1024;

const defaultDependencies = {
  fetch: (...args) => globalThis.fetch(...args),
  now: () => new Date().toISOString(),
  monotonicNow: () => globalThis.performance.now(),
  setTimer: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimer: (timer) => globalThis.clearTimeout(timer),
  createAbortController: () => new globalThis.AbortController(),
};

const validateOptions = ({ requestedLayerId, timeoutMs }) => {
  if (!APPROVED_ENDPOINTS.has(requestedLayerId)) {
    throw new RangeError('requestedLayerId must be 1 or 8.');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
    throw new RangeError(
      'timeoutMs must be an integer from 1 through 2147483647.'
    );
  }
};

const concatenateChunks = (chunks, byteCount) => {
  const bytes = new Uint8Array(byteCount);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
};

const addFinding = (findings, phase, code, message, error = null) => {
  findings.push({
    phase,
    code,
    message,
    errorName: error?.name ?? null,
    errorMessage: error?.message ?? null,
    errorCode: error?.code ?? null,
  });
};

const recordResponseThreshold = (result, byteCount) => {
  result.byteThresholdScope = 'response';
  result.responseThresholdOvershootByteCount = Math.max(
    0,
    byteCount - RESPONSE_BYTE_THRESHOLD
  );
  result.captureStatus = 'threshold_stopped';
  addFinding(
    result.bodyFindings,
    'body',
    'response_byte_threshold_reached',
    'The response byte threshold was reached; all delivered complete chunks were retained and further reading was cancelled.'
  );
};

const isAttemptTimeout = (error, timeoutReason) =>
  error === timeoutReason || error?.cause === timeoutReason;

const cancelReader = async (reader, reason) => {
  try {
    await reader.cancel(reason);
  } catch {
    // The request outcome is already established; cleanup must not replace it.
  }
};

/**
 * Make one approved candidate-acquisition GET and retain delivered response
 * bytes. This boundary does not interpret or persist the response.
 */
export async function requestCandidateLayer(
  { requestedLayerId, timeoutMs },
  dependencies = {}
) {
  validateOptions({ requestedLayerId, timeoutMs });

  const deps = { ...defaultDependencies, ...dependencies };
  const endpoint = APPROVED_ENDPOINTS.get(requestedLayerId);
  const url = new URL(endpoint);
  url.search = new URLSearchParams(CANDIDATE_PARAMETERS).toString();
  const requestedUrl = url.toString();
  const consultedAt = deps.now();
  const startedAt = deps.monotonicNow();
  const controller = deps.createAbortController();
  const timeoutReason = { kind: 'application-timeout' };
  let attemptActive = true;
  let timerExpired = false;
  let timer;

  const result = {
    requestedLayerId,
    requestedUrl,
    requestParameters: Object.fromEntries(CANDIDATE_PARAMETERS),
    consultedAt,
    timeoutMs,
    elapsedMs: 0,
    lastObservedStage: 'no_response',
    responseUrl: null,
    httpStatus: null,
    contentType: null,
    bodyBytes: null,
    receivedByteCount: 0,
    preservedByteCount: 0,
    responseByteThreshold: null,
    byteThresholdScope: 'not_run',
    responseThresholdOvershootByteCount: 0,
    bodyComplete: false,
    captureStatus: 'not_received',
    requestFindings: [],
    bodyFindings: [],
  };

  try {
    timer = deps.setTimer(() => {
      if (!attemptActive || timerExpired) return;
      timerExpired = true;
      controller.abort(timeoutReason);
    }, timeoutMs);

    let response;
    try {
      response = await deps.fetch(requestedUrl, {
        method: 'GET',
        signal: controller.signal,
      });
    } catch (error) {
      if (isAttemptTimeout(error, timeoutReason)) {
        addFinding(
          result.requestFindings,
          'request',
          'timeout',
          'The configured timeout cancelled the request before a response was received.'
        );
      } else {
        addFinding(
          result.requestFindings,
          'request',
          'request_failed',
          'The request failed before a response was received.',
          error
        );
      }
      return result;
    }

    result.lastObservedStage = 'headers_received';
    result.responseUrl = response.url || null;
    result.httpStatus = response.status ?? null;
    result.contentType = response.headers?.get('content-type') ?? null;
    result.bodyBytes = new Uint8Array();
    result.responseByteThreshold = RESPONSE_BYTE_THRESHOLD;
    result.byteThresholdScope = 'not_reached';
    result.captureStatus = 'interrupted';

    if (
      Number.isInteger(result.httpStatus) &&
      (result.httpStatus < 200 || result.httpStatus > 299)
    ) {
      addFinding(
        result.requestFindings,
        'request',
        'http_error',
        `The observed HTTP status ${result.httpStatus} is outside 200 through 299.`
      );
    }

    if (timerExpired) {
      addFinding(
        result.requestFindings,
        'request',
        'timeout',
        'The application timer expired before fetch returned; the late response facts were retained and body reading was cancelled.'
      );
      const lateReader = response.body?.getReader();
      if (lateReader) {
        await cancelReader(lateReader, timeoutReason);
        lateReader.releaseLock();
      }
      return result;
    }

    const chunks = [];
    let byteCount = 0;
    let reader;
    try {
      reader = response.body?.getReader();
      if (!reader) {
        result.bodyComplete = true;
        result.lastObservedStage = 'body_complete';
        result.captureStatus = 'complete';
        return result;
      }

      while (true) {
        let readResult;
        try {
          readResult = await reader.read();
        } catch (error) {
          if (isAttemptTimeout(error, timeoutReason)) {
            addFinding(
              result.bodyFindings,
              'body',
              'timeout',
              'The configured timeout cancelled response-body reading.'
            );
          } else {
            addFinding(
              result.bodyFindings,
              'body',
              'body_read_failed',
              'The response body could not be read completely.',
              error
            );
          }
          await cancelReader(reader, timerExpired ? timeoutReason : error);
          break;
        }

        if (readResult.done) {
          result.bodyComplete = true;
          result.lastObservedStage = 'body_complete';
          result.captureStatus = 'complete';
          break;
        }

        if (!(readResult.value instanceof Uint8Array)) {
          const error = new TypeError(
            'Response body chunks must be Uint8Array values.'
          );
          addFinding(
            result.bodyFindings,
            'body',
            'body_read_failed',
            'The response body returned a non-byte chunk.',
            error
          );
          await cancelReader(reader, error);
          break;
        }

        const chunk = new Uint8Array(readResult.value);
        chunks.push(chunk);
        byteCount += chunk.byteLength;

        if (timerExpired) {
          addFinding(
            result.bodyFindings,
            'body',
            'timeout',
            'The application timer expired while a body read was pending; the delivered chunk was retained and further reading was cancelled.'
          );
          if (byteCount >= RESPONSE_BYTE_THRESHOLD) {
            recordResponseThreshold(result, byteCount);
          }
          await cancelReader(reader, timeoutReason);
          break;
        }

        if (byteCount >= RESPONSE_BYTE_THRESHOLD) {
          recordResponseThreshold(result, byteCount);
          await cancelReader(reader, { kind: 'response-byte-threshold' });
          break;
        }
      }
    } catch (error) {
      addFinding(
        result.bodyFindings,
        'body',
        'body_read_failed',
        'The response body could not be read completely.',
        error
      );
      if (reader) await cancelReader(reader, { kind: 'body-read-failed' });
    } finally {
      result.bodyBytes = concatenateChunks(chunks, byteCount);
      result.receivedByteCount = byteCount;
      result.preservedByteCount = byteCount;
      if (reader) reader.releaseLock();
    }

    return result;
  } finally {
    attemptActive = false;
    if (timer !== undefined) deps.clearTimer(timer);
    result.elapsedMs = Math.max(0, deps.monotonicNow() - startedAt);
  }
}
