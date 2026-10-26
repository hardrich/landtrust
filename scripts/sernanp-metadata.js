import { TextDecoder } from 'node:util';

const makeFinding = (
  code,
  phase,
  message,
  error = null,
  sourceDetails = null
) => ({
  code,
  phase,
  message,
  errorName: error?.name ?? null,
  errorMessage: error?.message ?? null,
  errorCode: error?.code ?? null,
  sourceDetails,
});

const METADATA_PATHS = {
  layerId: ['id'],
  layerName: ['name'],
  layerType: ['type'],
  geometryType: ['geometryType'],
  spatialReference: ['spatialReference'],
  sourceSpatialReference: ['sourceSpatialReference'],
  extent: ['extent'],
  fields: ['fields'],
  capabilities: ['capabilities'],
  maxRecordCount: ['maxRecordCount'],
  supportedQueryFormats: ['supportedQueryFormats'],
  supportsPagination: ['advancedQueryCapabilities', 'supportsPagination'],
  description: ['description'],
  copyrightText: ['copyrightText'],
};

const readOwnPath = (source, path) => {
  let value = source;

  for (const property of path) {
    if (
      value === null ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !Object.hasOwn(value, property)
    ) {
      return null;
    }

    value = value[property];
  }

  return value;
};

const extractMetadata = (source) =>
  Object.fromEntries(
    Object.entries(METADATA_PATHS).map(([target, path]) => [
      target,
      readOwnPath(source, path),
    ])
  );

/**
 * Decode and parse a complete response body without changing the retained bytes.
 * Metadata recognition and extraction are handled by later interpretation steps.
 */
export function interpretLayerResponse({
  bodyBytes,
  bodyComplete,
  httpStatus = null,
  requestedLayerId,
}) {
  if (bodyBytes !== null && !(bodyBytes instanceof Uint8Array)) {
    throw new TypeError('bodyBytes must be a Uint8Array or null.');
  }
  if (bodyBytes === null && bodyComplete) {
    throw new TypeError('A complete response body must be a Uint8Array.');
  }
  if (bodyComplete && httpStatus === null) {
    throw new TypeError(
      'A complete response body requires an observed HTTP status.'
    );
  }

  const originalBodyBytes =
    bodyBytes === null ? null : new Uint8Array(bodyBytes);
  const result = {
    originalBodyBytes,
    decodingStatus: 'not_run',
    jsonParsingStatus: 'not_run',
    metadataValidation: { status: 'not_run', reasons: [] },
    metadata: null,
    parsedValue: null,
    findings: [],
  };

  const httpStatusIsSuccessful =
    typeof httpStatus === 'number' && httpStatus >= 200 && httpStatus <= 299;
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
    return result;
  }

  const root = result.parsedValue;
  const rootIsObject =
    root !== null && typeof root === 'object' && !Array.isArray(root);
  if (rootIsObject) {
    result.metadata = extractMetadata(root);
  }

  const reasons = [];
  if (!httpStatusIsSuccessful) {
    reasons.push('http_status_not_successful');
  }

  if (!rootIsObject) {
    reasons.push('root_not_object');
  } else {
    if (Object.hasOwn(root, 'error')) {
      reasons.push('arcgis_error_present');
      result.findings.push(
        makeFinding(
          'arcgis_error',
          'metadata',
          'The parsed response contains an ArcGIS error property.',
          null,
          root.error
        )
      );
    }

    if (!Object.hasOwn(root, 'id') || !Number.isInteger(root.id)) {
      reasons.push('layer_id_invalid');
    } else if (root.id !== requestedLayerId) {
      reasons.push('layer_id_mismatch');
    }

    if (
      !Object.hasOwn(root, 'name') ||
      typeof root.name !== 'string' ||
      root.name.trim().length === 0
    ) {
      reasons.push('layer_name_invalid');
    }

    if (!Object.hasOwn(root, 'type') || root.type !== 'Feature Layer') {
      reasons.push('layer_type_invalid');
    }
  }

  result.metadataValidation = {
    status: reasons.length === 0 ? 'valid' : 'invalid',
    reasons,
  };

  if (reasons.length > 0) {
    result.findings.push(
      makeFinding(
        'metadata_invalid',
        'metadata',
        'The parsed response does not satisfy the requested layer metadata recognition rules.'
      )
    );
  }

  return result;
}
