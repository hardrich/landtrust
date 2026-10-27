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

const MAX_RUNTIME_ERROR_CAUSE_DEPTH = 3;

const captureRuntimeError = (error, depth = 0) => {
  if (error === null || error === undefined) {
    return null;
  }

  const name = typeof error.name === 'string' ? error.name : null;
  const message =
    typeof error.message === 'string'
      ? error.message
      : typeof error === 'string'
        ? error
        : null;
  const code =
    typeof error.code === 'string' || typeof error.code === 'number'
      ? error.code
      : null;
  const hasCause = error.cause !== null && error.cause !== undefined;

  if (name === null && message === null && code === null && !hasCause) {
    return null;
  }

  const summary = { name, message, code, cause: null };
  if (hasCause) {
    summary.cause =
      depth >= MAX_RUNTIME_ERROR_CAUSE_DEPTH
        ? { truncated: true }
        : captureRuntimeError(error.cause, depth + 1);
  }
  return summary;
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

const concatenateChunks = (chunks, byteCount) => {
  const bodyBytes = new Uint8Array(byteCount);
  let offset = 0;

  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return bodyBytes;
};

const cancelResponseBody = async (response, reason) => {
  const reader = response.body?.getReader();
  if (!reader) {
    return;
  }

  try {
    await reader.cancel(reason);
  } catch {
    // Abort already ended the attempt; cleanup failure is not a source finding.
  } finally {
    reader.releaseLock();
  }
};

const isTimeoutCause = (error, timeoutCause) =>
  error === timeoutCause || error?.cause === timeoutCause;

/** Make one bounded GET attempt and preserve the response body bytes. */
export async function requestLayer(options, dependencies = {}) {
  validateOptions(options);
  const { requestedLayerId, timeoutMs } = options;
  const deps = { ...defaultDependencies, ...dependencies };
  const requestedUrl = APPROVED_URLS.get(requestedLayerId);
  const consultedAt = deps.now();
  const startedAt = deps.monotonicNow();
  const controller = deps.createAbortController();
  const timeoutCause = { kind: 'application-timeout' };
  let timerExpired = false;
  let timeoutPhase = null;
  let attemptActive = true;
  let timer;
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
    runtimeError: null,
  };

  try {
    timer = deps.setTimer(() => {
      if (!attemptActive || timerExpired) {
        return;
      }
      // Record the stage at expiry; late settlements are still observed below.
      timerExpired = true;
      timeoutPhase =
        result.lastObservedStage === 'no_response' ? 'request' : 'body';
      controller.abort(timeoutCause);
    }, timeoutMs);

    let response;
    try {
      response = await deps.fetch(requestedUrl, {
        method: 'GET',
        signal: controller.signal,
      });
    } catch (error) {
      result.runtimeError = captureRuntimeError(error);
      const timeoutCausedFailure =
        timerExpired && isTimeoutCause(error, timeoutCause);
      result.findings.push(
        makeFinding(
          timeoutCausedFailure ? 'timeout' : 'request_failed',
          'request',
          timeoutCausedFailure
            ? 'The configured timeout expired before a response was received.'
            : 'The HTTP request failed before a response was received.',
          timeoutCausedFailure ? null : error
        )
      );
      return result;
    }

    result.lastObservedStage = 'headers_received';
    result.responseUrl = response.url || null;
    result.httpStatus = response.status;
    result.contentType = response.headers?.get('content-type') ?? null;
    result.bodyBytes = new Uint8Array();
    if (response.status < 200 || response.status > 299) {
      result.findings.push(
        makeFinding(
          'http_error',
          'request',
          `The HTTP response status ${response.status} is outside the successful range.`
        )
      );
    }
    if (timerExpired) {
      // Preserve late headers, but cancel the body because the request timed out
      // before the response was observed by this attempt.
      result.findings.push(
        makeFinding(
          'timeout',
          timeoutPhase,
          'The configured timeout expired before the response was observed.'
        )
      );
      await cancelResponseBody(response, timeoutCause);
      return result;
    }

    const chunks = [];
    let byteCount = 0;
    let reader;
    try {
      reader = response.body?.getReader();
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (timerExpired) {
            if (done) {
              // A successful end-of-stream shows that abort did not interrupt
              // body reading, so the timer alone is not a timeout finding.
              result.bodyComplete = true;
              result.lastObservedStage = 'body_complete';
              break;
            }
            if (value instanceof Uint8Array) {
              const retainedChunk = new Uint8Array(value);
              chunks.push(retainedChunk);
              byteCount += retainedChunk.byteLength;
            }
            result.findings.push(
              makeFinding(
                'timeout',
                'body',
                'The configured timeout expired while reading the response body.'
              )
            );
            await reader.cancel(timeoutCause).catch(() => {});
            break;
          }
          if (done) {
            result.bodyComplete = true;
            result.lastObservedStage = 'body_complete';
            break;
          }

          if (!(value instanceof Uint8Array)) {
            throw new TypeError(
              'Response body chunks must be Uint8Array values.'
            );
          }
          const retainedChunk = new Uint8Array(value);
          chunks.push(retainedChunk);
          byteCount += retainedChunk.byteLength;
        }
      } else {
        result.bodyComplete = true;
        result.lastObservedStage = 'body_complete';
      }
    } catch (error) {
      result.runtimeError = captureRuntimeError(error);
      const timeoutCausedFailure =
        timerExpired && isTimeoutCause(error, timeoutCause);
      result.findings.push(
        makeFinding(
          timeoutCausedFailure ? 'timeout' : 'body_read_failed',
          'body',
          timeoutCausedFailure
            ? 'The configured timeout expired while reading the response body.'
            : 'The response body could not be read completely.',
          timeoutCausedFailure ? null : error
        )
      );
    } finally {
      result.bodyBytes = concatenateChunks(chunks, byteCount);
      result.receivedByteCount = byteCount;
      if (reader) {
        reader.releaseLock();
      }
    }
    return result;
  } finally {
    attemptActive = false;
    if (timer !== undefined) {
      deps.clearTimer(timer);
    }
    result.elapsedMs = Math.max(0, deps.monotonicNow() - startedAt);
  }
}
