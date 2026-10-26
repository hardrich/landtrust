import { TextDecoder } from 'node:util';

const makeFinding = (code, phase, message, error = null) => ({
  code,
  phase,
  message,
  errorName: error?.name ?? null,
  errorMessage: error?.message ?? null,
  errorCode: error?.code ?? null,
  sourceDetails: null,
});

/**
 * Decode and parse a complete response body without changing the retained bytes.
 * Metadata recognition and extraction are handled by later interpretation steps.
 */
export function interpretLayerResponse({ bodyBytes, bodyComplete }) {
  if (!(bodyBytes instanceof Uint8Array)) {
    throw new TypeError('bodyBytes must be a Uint8Array.');
  }

  const originalBodyBytes = new Uint8Array(bodyBytes);
  const result = {
    originalBodyBytes,
    decodingStatus: 'not_run',
    jsonParsingStatus: 'not_run',
    parsedValue: null,
    findings: [],
  };

  if (!bodyComplete) {
    return result;
  }

  let decodedText;
  try {
    const interpretationBytes = new Uint8Array(originalBodyBytes);
    decodedText = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: false,
    }).decode(interpretationBytes);
    result.decodingStatus = 'success';
  } catch (error) {
    result.decodingStatus = 'failed';
    result.findings.push(
      makeFinding(
        'decoding_failed',
        'decoding',
        'The complete response body could not be decoded as UTF-8.',
        error
      )
    );
    return result;
  }

  try {
    result.parsedValue = JSON.parse(decodedText);
    result.jsonParsingStatus = 'success';
  } catch (error) {
    result.jsonParsingStatus = 'failed';
    result.findings.push(
      makeFinding(
        'json_parse_failed',
        'json',
        'The decoded response body could not be parsed as JSON.',
        error
      )
    );
  }

  return result;
}
