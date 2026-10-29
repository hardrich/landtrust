import { TextDecoder } from 'node:util';

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const memberKind = (value, present = true) => {
  if (!present) return 'missing';
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value;
};

const makeFinding = (
  code,
  message,
  details = {},
  phase = 'interpretation'
) => ({
  phase,
  code,
  message,
  ...details,
});

const notRunResult = (acquisitionOutcome, candidateObservationStatus) => ({
  decodingStatus: 'not_run',
  jsonParsingStatus: 'not_run',
  responseShapeStatus: 'not_run',
  candidateObservationStatus,
  acquisitionOutcome,
  candidateSetTransferState: {
    propertyPresent: false,
    state: 'not_run',
    rawValue: null,
  },
  returnedFeatureCount: null,
  candidateObjectId: null,
  candidateIdentityStatus: 'not_run',
  anpNombValue: null,
  requestedAttributePresence: null,
  featureStructuralObservations: null,
  acquisitionFindings: [],
});

const requestFailureOutcome = (requestFindings) => {
  if (requestFindings.some(({ code }) => code === 'timeout')) return 'timeout';
  if (requestFindings.some(({ code }) => code === 'request_failed')) {
    return 'request_failed';
  }
  return 'not_run';
};

const incompleteOutcome = (requestFindings, bodyFindings) => {
  if (
    requestFindings.some(({ code }) => code === 'timeout') ||
    bodyFindings.some(({ code }) => code === 'timeout')
  ) {
    return 'timeout';
  }
  if (
    bodyFindings.some(({ code }) => code === 'response_byte_threshold_reached')
  ) {
    return 'response_byte_threshold_reached';
  }
  if (bodyFindings.some(({ code }) => code === 'body_read_failed')) {
    return 'body_read_failed';
  }
  if (requestFindings.some(({ code }) => code === 'request_failed')) {
    return 'request_failed';
  }
  return 'not_run';
};

const observeGeometry = (feature, featureIndex) => {
  const featureIsObject = isObject(feature);
  const geometryPresent = featureIsObject && hasOwn(feature, 'geometry');
  const geometry = geometryPresent ? feature.geometry : undefined;
  const geometryIsObject = isObject(geometry);
  const spatialReferencePresence =
    geometryIsObject && hasOwn(geometry, 'spatialReference');
  const ringsPresent = geometryIsObject && hasOwn(geometry, 'rings');
  const rings = ringsPresent ? geometry.rings : undefined;
  const ringsAreArray = Array.isArray(rings);

  let ringCount = null;
  let coordinatePositionCount = null;
  let positionDimensions = null;
  let extent = null;

  if (ringsAreArray) {
    ringCount = rings.length;
    coordinatePositionCount = 0;
    const dimensions = new Set();
    let everyPositionIsFinitePair = true;
    let minimumX = Infinity;
    let minimumY = Infinity;
    let maximumX = -Infinity;
    let maximumY = -Infinity;

    for (const ring of rings) {
      if (!Array.isArray(ring)) {
        everyPositionIsFinitePair = false;
        continue;
      }

      for (const position of ring) {
        if (!Array.isArray(position)) {
          everyPositionIsFinitePair = false;
          continue;
        }

        coordinatePositionCount += 1;
        dimensions.add(position.length);
        if (
          position.length !== 2 ||
          !Number.isFinite(position[0]) ||
          !Number.isFinite(position[1])
        ) {
          everyPositionIsFinitePair = false;
          continue;
        }

        minimumX = Math.min(minimumX, position[0]);
        minimumY = Math.min(minimumY, position[1]);
        maximumX = Math.max(maximumX, position[0]);
        maximumY = Math.max(maximumY, position[1]);
      }
    }

    positionDimensions = [...dimensions].sort((left, right) => left - right);
    if (everyPositionIsFinitePair && coordinatePositionCount > 0) {
      extent = {
        xmin: minimumX,
        ymin: minimumY,
        xmax: maximumX,
        ymax: maximumY,
      };
    }
  }

  return {
    featureIndex,
    geometryMemberKind: memberKind(geometry, geometryPresent),
    spatialReferencePresence: Boolean(spatialReferencePresence),
    spatialReferenceValue: spatialReferencePresence
      ? geometry.spatialReference
      : null,
    ringsMemberKind: geometryIsObject
      ? memberKind(rings, ringsPresent)
      : 'not_applicable',
    ringCount,
    coordinatePositionCount,
    positionDimensions,
    extent,
  };
};

const observeTransferState = (parsedRoot) => {
  const propertyPresent =
    isObject(parsedRoot) && hasOwn(parsedRoot, 'exceededTransferLimit');
  if (!propertyPresent) {
    return { propertyPresent: false, state: 'absent', rawValue: null };
  }

  const rawValue = parsedRoot.exceededTransferLimit;
  return {
    propertyPresent: true,
    state: typeof rawValue === 'boolean' ? rawValue : 'invalid',
    rawValue,
  };
};

/** Interpret a fully captured candidate-acquisition request outcome. */
export function interpretCandidateResponse(requestOutcome) {
  const requestFindings = Array.isArray(requestOutcome?.requestFindings)
    ? requestOutcome.requestFindings
    : [];
  const bodyFindings = Array.isArray(requestOutcome?.bodyFindings)
    ? requestOutcome.bodyFindings
    : [];

  if (requestOutcome?.lastObservedStage === 'no_response') {
    const outcome = requestFailureOutcome(requestFindings);
    return notRunResult(
      outcome,
      outcome === 'not_run' ? 'not_run' : 'unavailable'
    );
  }

  const bodyIsComplete =
    requestOutcome?.bodyComplete === true &&
    requestOutcome?.captureStatus === 'complete' &&
    requestOutcome?.lastObservedStage === 'body_complete' &&
    requestOutcome.bodyBytes instanceof Uint8Array;

  if (!bodyIsComplete) {
    const hasNonSuccessHttpStatus =
      Number.isInteger(requestOutcome?.httpStatus) &&
      (requestOutcome.httpStatus < 200 || requestOutcome.httpStatus > 299);
    const outcome = hasNonSuccessHttpStatus
      ? 'http_error'
      : incompleteOutcome(requestFindings, bodyFindings);
    return notRunResult(
      outcome,
      outcome === 'not_run' ? 'not_run' : 'incomplete'
    );
  }

  if (!Number.isInteger(requestOutcome.httpStatus)) {
    throw new TypeError(
      'requestOutcome.httpStatus must be an integer for a complete response body.'
    );
  }

  const output = {
    decodingStatus: 'not_run',
    jsonParsingStatus: 'not_run',
    responseShapeStatus: 'not_run',
    candidateObservationStatus: 'not_run',
    acquisitionOutcome: 'not_run',
    candidateSetTransferState: {
      propertyPresent: false,
      state: 'not_run',
      rawValue: null,
    },
    returnedFeatureCount: null,
    candidateObjectId: null,
    candidateIdentityStatus: 'not_run',
    anpNombValue: null,
    requestedAttributePresence: null,
    featureStructuralObservations: null,
    acquisitionFindings: [],
  };

  let decodedText;
  try {
    decodedText = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: false,
    }).decode(requestOutcome.bodyBytes);
    output.decodingStatus = 'success';
  } catch {
    output.decodingStatus = 'failed';
    output.acquisitionFindings.push(
      makeFinding(
        'decoding_failed',
        'The complete response body is not valid UTF-8.'
      )
    );
    output.acquisitionOutcome =
      Number.isInteger(requestOutcome.httpStatus) &&
      (requestOutcome.httpStatus < 200 || requestOutcome.httpStatus > 299)
        ? 'http_error'
        : 'decoding_failed';
    output.candidateObservationStatus = 'not_run';
    return output;
  }

  let parsedRoot;
  try {
    parsedRoot = JSON.parse(decodedText);
    output.jsonParsingStatus = 'success';
  } catch {
    output.jsonParsingStatus = 'failed';
    output.acquisitionFindings.push(
      makeFinding(
        'json_parse_failed',
        'The decoded response body is not valid JSON.'
      )
    );
    output.acquisitionOutcome =
      Number.isInteger(requestOutcome.httpStatus) &&
      (requestOutcome.httpStatus < 200 || requestOutcome.httpStatus > 299)
        ? 'http_error'
        : 'json_parse_failed';
    output.candidateObservationStatus = 'not_run';
    return output;
  }

  const rootIsObject = isObject(parsedRoot);
  const hasRootError = rootIsObject && hasOwn(parsedRoot, 'error');
  output.candidateSetTransferState = observeTransferState(parsedRoot);
  const hasFeatures = rootIsObject && hasOwn(parsedRoot, 'features');
  const featuresAreArray = hasFeatures && Array.isArray(parsedRoot.features);
  const features = featuresAreArray ? parsedRoot.features : null;
  output.returnedFeatureCount = features ? features.length : null;
  output.featureStructuralObservations = features
    ? features.map(observeGeometry)
    : null;

  const hasNonSuccessHttpStatus =
    requestOutcome.httpStatus < 200 || requestOutcome.httpStatus > 299;

  let responseShapeValid = rootIsObject && featuresAreArray;
  if (features) {
    for (const feature of features) {
      if (!isObject(feature) || !hasOwn(feature, 'attributes')) {
        responseShapeValid = false;
        continue;
      }
      const attributes = feature.attributes;
      if (
        !isObject(attributes) ||
        !hasOwn(attributes, 'objectid') ||
        !hasOwn(attributes, 'anp_nomb')
      ) {
        responseShapeValid = false;
      }
    }
  }
  output.responseShapeStatus = responseShapeValid ? 'valid' : 'invalid';

  const transferState = output.candidateSetTransferState.state;
  if (output.candidateSetTransferState.propertyPresent) {
    if (transferState === true) {
      output.acquisitionFindings.push(
        makeFinding(
          'candidate_set_transfer_limited',
          'The candidate response reports a transfer-limited set.',
          { value: output.candidateSetTransferState.rawValue },
          'candidate'
        )
      );
    } else if (transferState === 'invalid') {
      output.acquisitionFindings.push(
        makeFinding(
          'transfer_limit_flag_invalid',
          'The candidate response transfer-limit flag is not a boolean.',
          { value: output.candidateSetTransferState.rawValue }
        )
      );
    }
  }

  if (hasRootError) {
    output.acquisitionFindings.push(
      makeFinding(
        'arcgis_error',
        'The response contains an own ArcGIS error property.',
        { value: parsedRoot.error }
      )
    );
  }
  if (!responseShapeValid) {
    output.acquisitionFindings.push(
      makeFinding(
        'unexpected_shape',
        'The response root, feature array, row, or requested attributes have an unexpected shape.'
      )
    );
  }
  if (features?.length > 1) {
    output.acquisitionFindings.push(
      makeFinding(
        'candidate_selection_contract_violated',
        'The response contains more than the requested single candidate feature.',
        { value: features.length },
        'candidate'
      )
    );
  }

  const singleFeature = features?.length === 1 ? features[0] : null;
  const attributes = isObject(singleFeature?.attributes)
    ? singleFeature.attributes
    : null;
  if (singleFeature && attributes) {
    const hasObjectId = hasOwn(attributes, 'objectid');
    const hasAnpNomb = hasOwn(attributes, 'anp_nomb');
    output.requestedAttributePresence = {
      objectid: hasObjectId,
      anp_nomb: hasAnpNomb,
    };
    output.candidateIdentityStatus = hasObjectId ? 'present' : 'missing';
    if (hasObjectId) {
      const objectId = attributes.objectid;
      output.candidateObjectId =
        typeof objectId === 'number' &&
        Number.isInteger(objectId) &&
        !Number.isSafeInteger(objectId)
          ? null
          : objectId;
    }
    output.anpNombValue = hasAnpNomb ? attributes.anp_nomb : null;
  }

  if (features?.length > 1) {
    output.candidateObservationStatus = 'multiple_features';
  } else if (features?.length === 1) {
    output.candidateObservationStatus = 'one_feature_observed';
  } else if (
    features?.length === 0 &&
    (hasRootError || hasNonSuccessHttpStatus)
  ) {
    output.candidateObservationStatus = 'unavailable';
  } else if (
    features?.length === 0 &&
    (transferState === true || transferState === 'invalid')
  ) {
    output.candidateObservationStatus = 'incomplete';
  } else if (features?.length === 0 && rootIsObject) {
    output.candidateObservationStatus = 'empty';
  }

  if (hasNonSuccessHttpStatus) {
    output.acquisitionOutcome = 'http_error';
  } else if (hasRootError) {
    output.acquisitionOutcome = 'arcgis_error';
  } else if (!responseShapeValid) {
    output.acquisitionOutcome = 'unexpected_shape';
  } else if (features.length > 1) {
    output.acquisitionOutcome = 'candidate_selection_contract_violated';
  } else if (
    features.length === 0 &&
    (transferState === true || transferState === 'invalid')
  ) {
    output.acquisitionOutcome = 'candidate_set_incomplete';
  } else if (features.length === 0) {
    output.acquisitionOutcome = 'empty';
  } else {
    const geometry = singleFeature.geometry;
    if (isObject(geometry)) {
      output.acquisitionOutcome = 'candidate_observed';
    } else {
      output.acquisitionOutcome = 'geometry_not_structurally_observable';
    }
  }

  return output;
}
