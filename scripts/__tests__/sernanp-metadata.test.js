import { TextEncoder } from 'node:util';
import { interpretLayerResponse } from '../sernanp-metadata.js';

const encode = (value) => new TextEncoder().encode(value);

describe('interpretLayerResponse decoding and parsing', () => {
  it('parses complete UTF-8 JSON containing Spanish and non-ASCII text', () => {
    const bodyBytes = encode(
      '{"id":1,"name":"Área de protección – Perú","type":"Feature Layer"}'
    );

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('success');
    expect(result.parsedValue).toEqual({
      id: 1,
      name: 'Área de protección – Perú',
      type: 'Feature Layer',
    });
    expect(result.findings).toEqual([]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect(result.originalBodyBytes).not.toBe(bodyBytes);
  });

  it('reports invalid UTF-8 without attempting JSON parsing', () => {
    const bodyBytes = new Uint8Array([
      0x7b, 0x22, 0x6e, 0x22, 0x3a, 0xff, 0x7d,
    ]);

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('failed');
    expect(result.jsonParsingStatus).toBe('not_run');
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'decoding_failed',
        phase: 'decoding',
        errorName: 'TypeError',
      }),
    ]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
  });

  it('omits an initial UTF-8 BOM only from decoded interpretation', () => {
    const jsonBytes = encode('{"name":"BOM test"}');
    const bodyBytes = new Uint8Array([0xef, 0xbb, 0xbf, ...jsonBytes]);

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('success');
    expect(result.parsedValue).toEqual({ name: 'BOM test' });
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect([...result.originalBodyBytes.slice(0, 3)]).toEqual([
      0xef, 0xbb, 0xbf,
    ]);
  });

  it('distinguishes valid UTF-8 containing malformed JSON', () => {
    const bodyBytes = encode('{"name":');

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('failed');
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'json_parse_failed',
        phase: 'json',
        errorName: 'SyntaxError',
      }),
    ]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
  });

  it('treats an empty complete body as decoded but invalid JSON', () => {
    const bodyBytes = new Uint8Array();

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('failed');
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect(result.findings[0].code).toBe('json_parse_failed');
  });

  it('does not decode or parse incomplete body bytes', () => {
    const bodyBytes = new Uint8Array([0x7b, 0x22, 0x6e, 0x22, 0x3a, 0xe2]);

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: false,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.decodingStatus).toBe('not_run');
    expect(result.jsonParsingStatus).toBe('not_run');
    expect(result.parsedValue).toBeNull();
    expect(result.findings).toEqual([]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
  });
});

describe('interpretLayerResponse metadata recognition', () => {
  const interpretJson = (value, options = {}) =>
    interpretLayerResponse({
      bodyBytes: encode(JSON.stringify(value)),
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
      ...options,
    });

  it.each([1, 8])(
    'recognizes valid metadata for requested layer %s',
    (layerId) => {
      const result = interpretJson(
        { id: layerId, name: ' Layer name ', type: 'Feature Layer' },
        { requestedLayerId: layerId }
      );

      expect(result.metadataValidation).toEqual({
        status: 'valid',
        reasons: [],
      });
      expect(result.findings).toEqual([]);
      expect(result.parsedValue.name).toBe(' Layer name ');
    }
  );

  it('evaluates all applicable failures in catalog order', () => {
    const result = interpretJson(
      { error: null, id: '1', name: ' \t ', type: 'feature layer' },
      { httpStatus: 503 }
    );

    expect(result.metadataValidation).toEqual({
      status: 'invalid',
      reasons: [
        'http_status_not_successful',
        'arcgis_error_present',
        'layer_id_invalid',
        'layer_name_invalid',
        'layer_type_invalid',
      ],
    });
    expect(result.findings.map(({ code }) => code)).toEqual([
      'arcgis_error',
      'metadata_invalid',
    ]);
    expect(result.findings[0].sourceDetails).toBeNull();
  });

  it('retains the value of an own error property when it is false', () => {
    const result = interpretJson({
      error: false,
      id: 1,
      name: 'Layer',
      type: 'Feature Layer',
    });

    expect(result.metadataValidation.reasons).toEqual(['arcgis_error_present']);
    expect(result.findings.map(({ code }) => code)).toEqual([
      'arcgis_error',
      'metadata_invalid',
    ]);
    expect(result.findings[0].sourceDetails).toBe(false);
  });

  it('distinguishes an invalid identifier from a valid but mismatching identifier', () => {
    const invalidId = interpretJson({
      id: 1.5,
      name: 'Layer',
      type: 'Feature Layer',
    });
    const mismatchingId = interpretJson({
      id: 8,
      name: 'Layer',
      type: 'Feature Layer',
    });

    expect(invalidId.metadataValidation.reasons).toEqual(['layer_id_invalid']);
    expect(mismatchingId.metadataValidation.reasons).toEqual([
      'layer_id_mismatch',
    ]);
  });

  it.each([
    [{ id: 1, type: 'Feature Layer' }, ['layer_name_invalid']],
    [{ id: 1, name: ' \n ', type: 'Feature Layer' }, ['layer_name_invalid']],
    [{ id: 1, name: 42, type: 'Feature Layer' }, ['layer_name_invalid']],
    [{ id: 1, name: 'Layer', type: 'feature layer' }, ['layer_type_invalid']],
    [{ id: 1, name: 'Layer' }, ['layer_type_invalid']],
  ])('rejects invalid name/type properties %#', (value, reasons) => {
    expect(interpretJson(value).metadataValidation.reasons).toEqual(reasons);
  });

  it.each([null, [], 'metadata', 12, false])(
    'rejects a non-object JSON root %# without property checks',
    (root) => {
      const result = interpretJson(root, { httpStatus: 503 });

      expect(result.metadataValidation).toEqual({
        status: 'invalid',
        reasons: ['http_status_not_successful', 'root_not_object'],
      });
      expect(result.metadata).toBeNull();
      expect(result.findings.map(({ code }) => code)).toEqual([
        'metadata_invalid',
      ]);
    }
  );

  it('recognizes only properties serialized as own JSON properties', () => {
    const inherited = Object.create({
      error: null,
      id: 1,
      name: 'Layer',
      type: 'Feature Layer',
    });
    // JSON.stringify omits inherited properties, so this checks the parsed empty object.
    const result = interpretLayerResponse({
      bodyBytes: encode(JSON.stringify(inherited)),
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.metadataValidation.reasons).toEqual([
      'layer_id_invalid',
      'layer_name_invalid',
      'layer_type_invalid',
    ]);
    expect(result.findings.map(({ code }) => code)).toEqual([
      'metadata_invalid',
    ]);
  });

  it('extracts all 14 metadata mappings without transforming source values', () => {
    const source = {
      id: 8,
      name: '  Layer name  ',
      type: 'Feature Layer',
      geometryType: 'esriGeometryPolygon',
      spatialReference: { wkid: 4326 },
      sourceSpatialReference: { latestWkid: 4326 },
      extent: { xmin: 1, spatialReference: { wkid: 9999 } },
      fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }],
      capabilities: 'Query,Extract',
      maxRecordCount: '500',
      supportedQueryFormats: 'JSON, geoJSON',
      advancedQueryCapabilities: { supportsPagination: 'yes' },
      description: 'Original description',
      copyrightText: 'Original attribution',
    };
    const bodyBytes = encode(JSON.stringify(source));

    const result = interpretLayerResponse({
      bodyBytes,
      bodyComplete: true,
      httpStatus: 200,
      requestedLayerId: 1,
    });

    expect(result.metadata).toEqual({
      layerId: 8,
      layerName: '  Layer name  ',
      layerType: 'Feature Layer',
      geometryType: 'esriGeometryPolygon',
      spatialReference: { wkid: 4326 },
      sourceSpatialReference: { latestWkid: 4326 },
      extent: { xmin: 1, spatialReference: { wkid: 9999 } },
      fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }],
      capabilities: 'Query,Extract',
      maxRecordCount: '500',
      supportedQueryFormats: 'JSON, geoJSON',
      supportsPagination: 'yes',
      description: 'Original description',
      copyrightText: 'Original attribution',
    });
    expect(result.metadataValidation).toEqual({
      status: 'invalid',
      reasons: ['layer_id_mismatch'],
    });
    expect(result.parsedValue).toEqual(source);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect(result.originalBodyBytes).not.toBe(bodyBytes);
  });

  it('returns null for missing and explicitly null mapped properties', () => {
    const result = interpretJson({
      id: 1,
      name: 'Layer',
      type: 'Feature Layer',
      geometryType: null,
      advancedQueryCapabilities: null,
    });

    expect(result.metadata).toEqual({
      layerId: 1,
      layerName: 'Layer',
      layerType: 'Feature Layer',
      geometryType: null,
      spatialReference: null,
      sourceSpatialReference: null,
      extent: null,
      fields: null,
      capabilities: null,
      maxRecordCount: null,
      supportedQueryFormats: null,
      supportsPagination: null,
      description: null,
      copyrightText: null,
    });
    expect(result.metadataValidation.status).toBe('valid');
  });

  it.each([null, [], 'not an object'])(
    'does not traverse nested pagination path through %p',
    (advancedQueryCapabilities) => {
      const result = interpretJson({
        id: 1,
        name: 'Layer',
        type: 'Feature Layer',
        advancedQueryCapabilities,
      });

      expect(result.metadata.supportsPagination).toBeNull();
    }
  );

  it('extracts observed properties from wrong-layer and ArcGIS error objects without validating them', () => {
    const wrongLayer = interpretJson({
      id: 8,
      name: 'Different layer',
      type: 'Feature Layer',
      geometryType: 'esriGeometryPoint',
    });
    const arcgisError = interpretJson({
      error: { code: 403, message: 'Access denied' },
      id: 1,
      name: 'Error payload',
      type: 'Feature Layer',
    });

    expect(wrongLayer.metadata.layerId).toBe(8);
    expect(wrongLayer.metadata.geometryType).toBe('esriGeometryPoint');
    expect(wrongLayer.metadataValidation).toEqual({
      status: 'invalid',
      reasons: ['layer_id_mismatch'],
    });

    expect(arcgisError.metadata.layerName).toBe('Error payload');
    expect(arcgisError.metadataValidation).toEqual({
      status: 'invalid',
      reasons: ['arcgis_error_present'],
    });
    expect(arcgisError.findings.map(({ code }) => code)).toEqual([
      'arcgis_error',
      'metadata_invalid',
    ]);
  });

  it('keeps HTTP validation separate while request findings are combined externally', () => {
    const result = interpretJson(
      { id: 1, name: 'Layer', type: 'Feature Layer' },
      { httpStatus: 503 }
    );
    const requestFindings = [
      {
        code: 'http_error',
        phase: 'request',
        message: 'HTTP failure recorded by the request module.',
      },
    ];
    const combinedFindings = [...requestFindings, ...result.findings];

    expect(result.metadataValidation).toEqual({
      status: 'invalid',
      reasons: ['http_status_not_successful'],
    });
    expect(result.findings.map(({ code }) => code)).toEqual([
      'metadata_invalid',
    ]);
    expect(combinedFindings.map(({ code }) => code)).toEqual([
      'http_error',
      'metadata_invalid',
    ]);
    expect(
      combinedFindings.filter(({ code }) => code === 'http_error')
    ).toHaveLength(1);
  });

  it('returns not_run without bytes or findings when no HTTP response exists', () => {
    const result = interpretLayerResponse({
      bodyBytes: null,
      bodyComplete: false,
      httpStatus: null,
      requestedLayerId: 1,
    });

    expect(result).toMatchObject({
      originalBodyBytes: null,
      decodingStatus: 'not_run',
      jsonParsingStatus: 'not_run',
      metadataValidation: { status: 'not_run', reasons: [] },
      metadata: null,
      parsedValue: null,
      findings: [],
    });
  });

  it.each([
    [
      'incomplete',
      encode('{"id":1,"name":"Layer","type":"Feature Layer"}'),
      false,
    ],
    ['undecodable', new Uint8Array([0xff]), true],
    ['unparseable', encode('{'), true],
  ])(
    'leaves metadata validation not_run for %s bodies',
    (_label, bodyBytes, bodyComplete) => {
      const result = interpretLayerResponse({
        bodyBytes,
        bodyComplete,
        httpStatus: 200,
        requestedLayerId: 1,
      });

      expect(result.metadataValidation).toEqual({
        status: 'not_run',
        reasons: [],
      });
      expect(result.metadata).toBeNull();
      expect(result.findings).not.toContainEqual(
        expect.objectContaining({ code: 'metadata_invalid' })
      );
    }
  );
});
