import { TextEncoder } from 'node:util';
import { interpretCandidateResponse } from '../sernanp-query-interpretation.js';

const encoder = new TextEncoder();

const encodeJson = (value) => encoder.encode(JSON.stringify(value));

const makeRequestOutcome = (bodyBytes, overrides = {}) => ({
  requestedLayerId: 1,
  requestedUrl:
    'https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1/query',
  requestParameters: { where: '1=1', outFields: 'objectid,anp_nomb' },
  consultedAt: '2026-10-28T12:00:00.000Z',
  timeoutMs: 30000,
  elapsedMs: 12,
  lastObservedStage: 'body_complete',
  responseUrl: 'https://geoservicios.sernanp.gob.pe/observed-query',
  httpStatus: 200,
  contentType: 'application/json',
  bodyBytes,
  receivedByteCount: bodyBytes?.byteLength ?? 0,
  preservedByteCount: bodyBytes?.byteLength ?? 0,
  responseByteThreshold: 16 * 1024 * 1024,
  byteThresholdScope: 'not_reached',
  responseThresholdOvershootByteCount: 0,
  bodyComplete: true,
  captureStatus: 'complete',
  requestFindings: [],
  bodyFindings: [],
  ...overrides,
});

const feature = ({
  attributes = { objectid: 17, anp_nomb: 'Area de prueba' },
  geometry = { rings: [] },
} = {}) => ({
  attributes,
  geometry,
});

const oneFeatureResponse = (properties = {}) => ({
  features: [feature()],
  ...properties,
});

const interpretJson = (value, requestOverrides = {}) =>
  interpretCandidateResponse(
    makeRequestOutcome(encodeJson(value), requestOverrides)
  );

describe('interpretCandidateResponse', () => {
  it.each([
    ['absent', {}, { propertyPresent: false, state: 'absent', rawValue: null }],
    [
      'false',
      { exceededTransferLimit: false },
      { propertyPresent: true, state: false, rawValue: false },
    ],
    [
      'true',
      { exceededTransferLimit: true },
      { propertyPresent: true, state: true, rawValue: true },
    ],
    [
      'invalid',
      { exceededTransferLimit: 'true' },
      { propertyPresent: true, state: 'invalid', rawValue: 'true' },
    ],
  ])(
    'preserves a complete one-feature observation with transfer flag %s',
    (description, transferProperties, expectedState) => {
      const result = interpretJson(oneFeatureResponse(transferProperties));

      expect(result).toMatchObject({
        decodingStatus: 'success',
        jsonParsingStatus: 'success',
        responseShapeStatus: 'valid',
        candidateObservationStatus: 'one_feature_observed',
        acquisitionOutcome: 'candidate_observed',
        candidateSetTransferState: expectedState,
        returnedFeatureCount: 1,
        candidateObjectId: 17,
        candidateIdentityStatus: 'present',
        anpNombValue: 'Area de prueba',
        requestedAttributePresence: { objectid: true, anp_nomb: true },
      });
      if (description === 'invalid') {
        expect(result.acquisitionFindings).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              code: 'transfer_limit_flag_invalid',
              value: 'true',
            }),
          ])
        );
      }
      if (description === 'true') {
        expect(result.acquisitionFindings).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              phase: 'candidate',
              code: 'candidate_set_transfer_limited',
              value: true,
            }),
          ])
        );
      }
    }
  );

  it('distinguishes a valid empty result from zero rows with true transfer state', () => {
    const empty = interpretJson({ features: [] });
    const limited = interpretJson({
      features: [],
      exceededTransferLimit: true,
    });

    expect(empty).toMatchObject({
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'empty',
      acquisitionOutcome: 'empty',
      returnedFeatureCount: 0,
      featureStructuralObservations: [],
      requestedAttributePresence: null,
      candidateSetTransferState: {
        propertyPresent: false,
        state: 'absent',
        rawValue: null,
      },
    });
    expect(limited).toMatchObject({
      candidateObservationStatus: 'incomplete',
      acquisitionOutcome: 'candidate_set_incomplete',
      returnedFeatureCount: 0,
      requestedAttributePresence: null,
      candidateSetTransferState: {
        propertyPresent: true,
        state: true,
        rawValue: true,
      },
    });
    expect(limited.candidateObservationStatus).not.toBe('empty');
  });

  it('classifies zero rows with an invalid transfer state as incomplete', () => {
    const result = interpretJson({ features: [], exceededTransferLimit: 1 });

    expect(result).toMatchObject({
      candidateObservationStatus: 'incomplete',
      acquisitionOutcome: 'candidate_set_incomplete',
      candidateSetTransferState: {
        propertyPresent: true,
        state: 'invalid',
        rawValue: 1,
      },
    });
  });

  it('preserves multiple feature observations without selecting a candidate', () => {
    const result = interpretJson({
      features: [
        feature(),
        feature({ attributes: { objectid: 18, anp_nomb: null } }),
      ],
    });

    expect(result).toMatchObject({
      returnedFeatureCount: 2,
      candidateObservationStatus: 'multiple_features',
      acquisitionOutcome: 'candidate_selection_contract_violated',
      candidateObjectId: null,
      requestedAttributePresence: null,
      featureStructuralObservations: [
        expect.objectContaining({ featureIndex: 0 }),
        expect.objectContaining({ featureIndex: 1 }),
      ],
    });
  });

  it('observes parseable structure after an HTTP failure without creating another http_error', () => {
    const requestFinding = {
      phase: 'request',
      code: 'http_error',
      message: 'HTTP status was unsuccessful.',
    };
    const input = makeRequestOutcome(encodeJson(oneFeatureResponse()), {
      httpStatus: 503,
      requestFindings: [requestFinding],
    });

    const result = interpretCandidateResponse(input);

    expect(result).toMatchObject({
      decodingStatus: 'success',
      jsonParsingStatus: 'success',
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'one_feature_observed',
      acquisitionOutcome: 'http_error',
      returnedFeatureCount: 1,
    });
    expect(result.acquisitionFindings).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(input.requestFindings).toEqual([requestFinding]);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['non-integer', '200'],
  ])(
    'rejects a complete-body input with %s HTTP status as invalid local input',
    (_label, httpStatus) => {
      const input = makeRequestOutcome(encodeJson(oneFeatureResponse()), {
        httpStatus,
      });

      expect(() => interpretCandidateResponse(input)).toThrow(
        'requestOutcome.httpStatus must be an integer for a complete response body.'
      );
      expect(input.requestFindings).toEqual([]);
    }
  );

  it('keeps the multiple-feature finding when HTTP status has primary precedence', () => {
    const requestFinding = {
      phase: 'request',
      code: 'http_error',
      message: 'HTTP status was unsuccessful.',
    };
    const input = makeRequestOutcome(
      encodeJson({ features: [feature(), feature()] }),
      { httpStatus: 503, requestFindings: [requestFinding] }
    );

    const result = interpretCandidateResponse(input);

    expect(result).toMatchObject({
      acquisitionOutcome: 'http_error',
      candidateObservationStatus: 'multiple_features',
      returnedFeatureCount: 2,
    });
    expect(result.acquisitionFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'candidate_selection_contract_violated',
          value: 2,
        }),
      ])
    );
    expect(result.acquisitionFindings).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(input.requestFindings).toEqual([requestFinding]);
  });

  it('keeps the multiple-feature finding when an ArcGIS error has primary precedence', () => {
    const result = interpretJson({
      error: { code: 403, message: 'Synthetic ArcGIS error.' },
      features: [feature(), feature()],
    });

    expect(result).toMatchObject({
      acquisitionOutcome: 'arcgis_error',
      candidateObservationStatus: 'multiple_features',
      returnedFeatureCount: 2,
    });
    expect(result.acquisitionFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'arcgis_error' }),
        expect.objectContaining({
          code: 'candidate_selection_contract_violated',
          value: 2,
        }),
      ])
    );
  });

  it('HTTP error with zero features is unavailable, not empty', () => {
    const requestFinding = {
      phase: 'request',
      code: 'http_error',
      message: 'HTTP status was unsuccessful.',
    };
    const input = makeRequestOutcome(encodeJson({ features: [] }), {
      httpStatus: 503,
      requestFindings: [requestFinding],
    });
    const result = interpretCandidateResponse(input);

    expect(result).toMatchObject({
      returnedFeatureCount: 0,
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'unavailable',
      acquisitionOutcome: 'http_error',
      featureStructuralObservations: [],
    });
    expect(result.candidateObservationStatus).not.toBe('empty');
    expect(result.acquisitionFindings).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(input.requestFindings).toEqual([requestFinding]);
  });

  it('ArcGIS error with zero features is unavailable, not empty', () => {
    const result = interpretJson({
      error: { code: 403, message: 'Synthetic ArcGIS error.' },
      features: [],
    });

    expect(result).toMatchObject({
      returnedFeatureCount: 0,
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'unavailable',
      acquisitionOutcome: 'arcgis_error',
      featureStructuralObservations: [],
    });
    expect(result.candidateObservationStatus).not.toBe('empty');
  });

  it('strictly rejects invalid UTF-8 and keeps parsing and shape not run', () => {
    const originalBytes = new Uint8Array([
      0x7b, 0x22, 0xff, 0x22, 0x3a, 0x31, 0x7d,
    ]);
    const before = new Uint8Array(originalBytes);
    const result = interpretCandidateResponse(
      makeRequestOutcome(originalBytes)
    );

    expect(result).toMatchObject({
      decodingStatus: 'failed',
      jsonParsingStatus: 'not_run',
      responseShapeStatus: 'not_run',
      acquisitionOutcome: 'decoding_failed',
    });
    expect(result.acquisitionFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'decoding_failed' }),
      ])
    );
    expect(originalBytes).toEqual(before);
  });

  it('decodes a leading UTF-8 BOM before parsing JSON', () => {
    const jsonBytes = encodeJson(oneFeatureResponse());
    const withBom = new Uint8Array(jsonBytes.byteLength + 3);
    withBom.set([0xef, 0xbb, 0xbf]);
    withBom.set(jsonBytes, 3);

    const result = interpretCandidateResponse(makeRequestOutcome(withBom));

    expect(result).toMatchObject({
      decodingStatus: 'success',
      jsonParsingStatus: 'success',
      responseShapeStatus: 'valid',
      acquisitionOutcome: 'candidate_observed',
    });
  });

  it('distinguishes malformed JSON from a complete empty body', () => {
    const malformed = interpretCandidateResponse(
      makeRequestOutcome(encoder.encode('{"features":'))
    );
    const emptyBody = interpretCandidateResponse(
      makeRequestOutcome(new Uint8Array())
    );

    for (const result of [malformed, emptyBody]) {
      expect(result).toMatchObject({
        decodingStatus: 'success',
        jsonParsingStatus: 'failed',
        responseShapeStatus: 'not_run',
        acquisitionOutcome: 'json_parse_failed',
      });
    }
  });

  it.each([
    ['array root', []],
    ['null root', null],
    ['scalar root', 3],
    ['missing features', {}],
    ['non-array features', { features: {} }],
    ['non-object row', { features: [null] }],
    ['array row', { features: [[]] }],
    ['missing attributes', { features: [{ geometry: { rings: [] } }] }],
    ['array attributes', { features: [{ attributes: [], geometry: {} }] }],
    ['null attributes', { features: [{ attributes: null, geometry: {} }] }],
    ['scalar attributes', { features: [{ attributes: 7, geometry: {} }] }],
  ])('reports unexpected response shape for %s', (_description, value) => {
    const result = interpretJson(value);

    expect(result).toMatchObject({
      jsonParsingStatus: 'success',
      responseShapeStatus: 'invalid',
      acquisitionOutcome: 'unexpected_shape',
      requestedAttributePresence: null,
    });
    expect(result.acquisitionFindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'unexpected_shape' }),
      ])
    );
  });

  it.each([false, null])(
    'preserves an own root error property with value %s',
    (errorValue) => {
      const result = interpretJson({ error: errorValue });

      expect(result.acquisitionOutcome).toBe('arcgis_error');
      expect(result.acquisitionFindings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'arcgis_error', value: errorValue }),
        ])
      );
    }
  );

  it('distinguishes missing requested attribute keys from explicit null values', () => {
    const missingAnpNomb = interpretJson({
      features: [{ attributes: { objectid: 17 }, geometry: null }],
    });
    const explicitNull = interpretJson({
      features: [
        { attributes: { objectid: null, anp_nomb: null }, geometry: null },
      ],
    });
    const missingObjectId = interpretJson({
      features: [{ attributes: { anp_nomb: 'Area' }, geometry: null }],
    });
    const explicitNullObjectId = interpretJson({
      features: [
        { attributes: { objectid: null, anp_nomb: 'Area' }, geometry: null },
      ],
    });

    expect(missingAnpNomb).toMatchObject({
      requestedAttributePresence: { objectid: true, anp_nomb: false },
      candidateObjectId: 17,
      anpNombValue: null,
      candidateIdentityStatus: 'present',
      acquisitionOutcome: 'unexpected_shape',
    });
    expect(explicitNull).toMatchObject({
      requestedAttributePresence: { objectid: true, anp_nomb: true },
      candidateObjectId: null,
      anpNombValue: null,
      candidateIdentityStatus: 'present',
    });
    expect(missingObjectId).toMatchObject({
      requestedAttributePresence: { objectid: false, anp_nomb: true },
      candidateObjectId: null,
      candidateIdentityStatus: 'missing',
      acquisitionOutcome: 'unexpected_shape',
    });
    expect(explicitNullObjectId).toMatchObject({
      requestedAttributePresence: { objectid: true, anp_nomb: true },
      candidateObjectId: null,
      candidateIdentityStatus: 'present',
    });
  });

  it('does not expose a rounded parsed number as the exact unsafe source objectid', () => {
    const sourceJson =
      '{"features":[{"attributes":{"objectid":9007199254740993,"anp_nomb":"Area"},"geometry":{"rings":[]}}]}';
    const originalBytes = encoder.encode(sourceJson);
    const before = new Uint8Array(originalBytes);

    const result = interpretCandidateResponse(
      makeRequestOutcome(originalBytes)
    );

    expect(result).toMatchObject({
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'one_feature_observed',
      acquisitionOutcome: 'candidate_observed',
      requestedAttributePresence: { objectid: true, anp_nomb: true },
      candidateIdentityStatus: 'present',
      candidateObjectId: null,
    });
    expect(result.candidateObjectId).not.toBe(9007199254740992);
    expect(originalBytes).toEqual(before);
  });

  it('preserves original source values and types without normalization', () => {
    const result = interpretJson({
      features: [feature({ attributes: { objectid: '0017', anp_nomb: 42 } })],
    });

    expect(result).toMatchObject({
      responseShapeStatus: 'valid',
      candidateObservationStatus: 'one_feature_observed',
      acquisitionOutcome: 'candidate_observed',
      candidateObjectId: '0017',
      candidateIdentityStatus: 'present',
      anpNombValue: 42,
      requestedAttributePresence: { objectid: true, anp_nomb: true },
    });
    expect(typeof result.candidateObjectId).toBe('string');
    expect(typeof result.anpNombValue).toBe('number');
  });

  it.each([
    [
      'no response',
      null,
      {
        lastObservedStage: 'no_response',
        responseUrl: null,
        httpStatus: null,
        contentType: null,
        bodyComplete: false,
        captureStatus: 'not_received',
      },
    ],
    [
      'incomplete body',
      new Uint8Array([0x7b]),
      { bodyComplete: false, captureStatus: 'interrupted' },
    ],
    [
      'threshold-stopped body',
      new Uint8Array([0x7b]),
      { bodyComplete: false, captureStatus: 'threshold_stopped' },
    ],
  ])('does not interpret %s', (_description, bodyBytes, overrides) => {
    const result = interpretCandidateResponse(
      makeRequestOutcome(bodyBytes, overrides)
    );

    expect(result).toMatchObject({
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
      featureStructuralObservations: null,
      requestedAttributePresence: null,
    });
    expect(result.acquisitionFindings).toEqual([]);
  });

  it('reports both requested keys absent for an observed empty attributes object', () => {
    const result = interpretJson({
      features: [{ attributes: {}, geometry: { rings: [] } }],
    });

    expect(result).toMatchObject({
      responseShapeStatus: 'invalid',
      requestedAttributePresence: { objectid: false, anp_nomb: false },
      candidateIdentityStatus: 'missing',
    });
  });

  it.each([
    [
      'request failure before headers',
      {
        bodyBytes: null,
        receivedByteCount: 0,
        preservedByteCount: 0,
        bodyComplete: false,
        captureStatus: 'not_received',
        lastObservedStage: 'no_response',
        responseUrl: null,
        httpStatus: null,
        contentType: null,
        requestFindings: [
          {
            phase: 'request',
            code: 'request_failed',
            message: 'Synthetic failure.',
          },
        ],
      },
      'request_failed',
      'unavailable',
    ],
    [
      'timeout before headers',
      {
        bodyBytes: null,
        receivedByteCount: 0,
        preservedByteCount: 0,
        bodyComplete: false,
        captureStatus: 'not_received',
        lastObservedStage: 'no_response',
        responseUrl: null,
        httpStatus: null,
        contentType: null,
        requestFindings: [
          { phase: 'request', code: 'timeout', message: 'Synthetic timeout.' },
        ],
      },
      'timeout',
      'unavailable',
    ],
    [
      'response threshold after headers',
      {
        bodyBytes: new Uint8Array([0x7b]),
        receivedByteCount: 1,
        preservedByteCount: 1,
        bodyComplete: false,
        captureStatus: 'threshold_stopped',
        lastObservedStage: 'headers_received',
        byteThresholdScope: 'response',
        bodyFindings: [
          {
            phase: 'body',
            code: 'response_byte_threshold_reached',
            message: 'Synthetic response threshold.',
          },
        ],
      },
      'response_byte_threshold_reached',
      'incomplete',
    ],
  ])(
    'keeps %s as the primary acquisition outcome without interpreting bytes',
    (_label, requestOutcome, expectedOutcome, observationStatus) => {
      const requestFindings = requestOutcome.requestFindings ?? [];
      const bodyFindings = requestOutcome.bodyFindings ?? [];
      const input = makeRequestOutcome(
        requestOutcome.bodyBytes,
        requestOutcome
      );

      const result = interpretCandidateResponse(input);

      expect(result).toMatchObject({
        decodingStatus: 'not_run',
        jsonParsingStatus: 'not_run',
        responseShapeStatus: 'not_run',
        candidateObservationStatus: observationStatus,
        acquisitionOutcome: expectedOutcome,
        candidateSetTransferState: {
          propertyPresent: false,
          state: 'not_run',
          rawValue: null,
        },
        featureStructuralObservations: null,
      });
      expect(result.acquisitionFindings).toEqual([]);
      expect(input.requestFindings).toEqual(requestFindings);
      expect(input.bodyFindings).toEqual(bodyFindings);
    }
  );

  it('leaves the original complete response bytes unchanged', () => {
    const bytes = encodeJson(oneFeatureResponse());
    const before = new Uint8Array(bytes);

    interpretCandidateResponse(makeRequestOutcome(bytes));

    expect(bytes).toEqual(before);
  });

  it('reports descriptive geometry structure and finite coordinate extent only', () => {
    const geometry = {
      spatialReference: { wkid: 4326, latestWkid: 4326 },
      rings: [
        [
          [10, -4],
          [12, -4],
          [12, 3],
          [10, -4],
        ],
      ],
    };
    const result = interpretJson({
      features: [feature({ geometry })],
    });
    const observation = result.featureStructuralObservations[0];

    expect(observation).toMatchObject({
      featureIndex: 0,
      geometryMemberKind: 'object',
      spatialReferencePresence: true,
      spatialReferenceValue: geometry.spatialReference,
      ringsMemberKind: 'array',
      ringCount: 1,
      coordinatePositionCount: 4,
      positionDimensions: [2],
      extent: { xmin: 10, ymin: -4, xmax: 12, ymax: 3 },
    });
    expect(observation).not.toHaveProperty('ringRoles');
    expect(observation).not.toHaveProperty('components');
    expect(observation).not.toHaveProperty('topologyValid');
  });

  it.each([
    ['missing geometry', undefined, 'missing'],
    ['null geometry', null, 'null'],
    ['array geometry', [], 'array'],
    ['string geometry', 'rings', 'string'],
  ])(
    'describes %s without claiming geometry eligibility',
    (_label, geometry, kind) => {
      const row = { attributes: { objectid: 17, anp_nomb: 'x' } };
      if (geometry !== undefined) row.geometry = geometry;
      const result = interpretJson({ features: [row] });

      expect(result.featureStructuralObservations[0]).toMatchObject({
        geometryMemberKind: kind,
      });
      expect(result.featureStructuralObservations[0].extent).toBeNull();
      expect(result.acquisitionOutcome).toBe(
        'geometry_not_structurally_observable'
      );
    }
  );

  it.each([
    ['missing rings', {}, 'missing'],
    ['null rings', { rings: null }, 'null'],
    ['non-array rings', { rings: 'not-rings' }, 'string'],
  ])(
    'describes %s without inferring topology',
    (_label, geometry, ringsKind) => {
      const result = interpretJson({ features: [feature({ geometry })] });
      const observation = result.featureStructuralObservations[0];

      expect(observation).toMatchObject({
        geometryMemberKind: 'object',
        ringsMemberKind: ringsKind,
        ringCount: null,
        coordinatePositionCount: null,
        extent: null,
      });
      expect(observation).not.toHaveProperty('topologyValid');
    }
  );

  it('counts safely observable positions but does not fabricate extent for malformed coordinates', () => {
    const result = interpretJson({
      features: [
        feature({
          geometry: {
            spatialReference: 'source CRS declaration',
            rings: [
              [
                [1, 2],
                ['not-finite-coordinate', 3],
              ],
            ],
          },
        }),
      ],
    });
    const observation = result.featureStructuralObservations[0];

    expect(observation).toMatchObject({
      spatialReferencePresence: true,
      spatialReferenceValue: 'source CRS declaration',
      ringsMemberKind: 'array',
      ringCount: 1,
      coordinatePositionCount: 2,
      positionDimensions: [2],
      extent: null,
    });
    expect(observation).not.toHaveProperty('ringRoles');
    expect(observation).not.toHaveProperty('components');
    expect(observation).not.toHaveProperty('topologyValid');
  });

  it('retains mixed coordinate dimensions and leaves extent unavailable', () => {
    const result = interpretJson({
      features: [
        feature({
          geometry: {
            rings: [
              [
                [1, 2],
                [3, 4, 5],
                [6, 7],
              ],
            ],
          },
        }),
      ],
    });
    const observation = result.featureStructuralObservations[0];

    expect(observation).toMatchObject({
      coordinatePositionCount: 3,
      positionDimensions: [2, 3],
      extent: null,
    });
  });

  it('does not recreate request-owned HTTP findings during interpretation', () => {
    const requestFinding = {
      phase: 'request',
      code: 'http_error',
      status: 503,
    };
    const input = makeRequestOutcome(encodeJson({ features: [] }), {
      httpStatus: 503,
      requestFindings: [requestFinding],
    });

    const result = interpretCandidateResponse(input);

    expect(result.acquisitionFindings).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'http_error' })])
    );
    expect(input.requestFindings).toEqual([requestFinding]);
  });
});
