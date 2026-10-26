import { TextEncoder } from 'node:util';
import { interpretLayerResponse } from '../sernanp-metadata.js';

const encode = (value) => new TextEncoder().encode(value);

describe('interpretLayerResponse decoding and parsing', () => {
  it('parses complete UTF-8 JSON containing Spanish and non-ASCII text', () => {
    const bodyBytes = encode('{"name":"Área de protección – Perú"}');

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: true });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('success');
    expect(result.parsedValue).toEqual({ name: 'Área de protección – Perú' });
    expect(result.findings).toEqual([]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect(result.originalBodyBytes).not.toBe(bodyBytes);
  });

  it('reports invalid UTF-8 without attempting JSON parsing', () => {
    const bodyBytes = new Uint8Array([
      0x7b, 0x22, 0x6e, 0x22, 0x3a, 0xff, 0x7d,
    ]);

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: true });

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

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: true });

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

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: true });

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

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: true });

    expect(result.decodingStatus).toBe('success');
    expect(result.jsonParsingStatus).toBe('failed');
    expect(result.originalBodyBytes).toEqual(bodyBytes);
    expect(result.findings[0].code).toBe('json_parse_failed');
  });

  it('does not decode or parse incomplete body bytes', () => {
    const bodyBytes = new Uint8Array([0x7b, 0x22, 0x6e, 0x22, 0x3a, 0xe2]);

    const result = interpretLayerResponse({ bodyBytes, bodyComplete: false });

    expect(result.decodingStatus).toBe('not_run');
    expect(result.jsonParsingStatus).toBe('not_run');
    expect(result.parsedValue).toBeNull();
    expect(result.findings).toEqual([]);
    expect(result.originalBodyBytes).toEqual(bodyBytes);
  });
});
