import { runOfflineCheck } from '../offline-check.js';

describe('runOfflineCheck', () => {
  const originalConsoleLog = console.log;

  beforeEach(() => {
    console.log = originalConsoleLog;
  });

  afterEach(() => {
    console.log = originalConsoleLog;
  });

  test('returns the same object from dependency when input is a nonempty string', () => {
    const mockDependency = jest.fn().mockResolvedValue({
      synthetic: true,
      value: 'LandTrust',
    });

    return runOfflineCheck('  LandTrust  ', mockDependency)
      .then((result) => {
        expect(result).toBe(mockDependency.mock.calls[0][0]);
        expect(mockDependency.mock.calls.length).toBe(1);
        expect(mockDependency.mock.calls[0][0]).toBe('LandTrust');
      });
  });

  test.each([undefined, null, 123, '', '   '])(
    'rejects with TypeError for invalid input %j',
    (input) => {
      const mockDependency = jest.fn();

      return expect(runOfflineCheck(input, mockDependency))
        .rejects.toThrow('input must be a nonempty string');

      expect(mockDependency.mock.calls.length).toBe(0);
    }
  );

  test.each([undefined, null, 123, {}])(
    'rejects with TypeError when dependency is not a function',
    (dependency) => {
      expect(runOfflineCheck('test', dependency))
        .rejects.toThrow('dependency must be a function');
    }
  );

  test('rejects with input error before dependency error', () => {
    const mockDependency = jest.fn().mockResolvedValue({ synthetic: true });

    return expect(runOfflineCheck('', mockDependency))
      .rejects.toThrow('input must be a nonempty string');
  });

  test('propagates rejection from dependency', async () => {
    const originalError = new Error('Something went wrong');
    const mockDependency = jest.fn()
      .mockRejectedValue(originalError);

    await expect(runOfflineCheck('test', mockDependency))
      .rejects.toBe(originalError);

    expect(mockDependency.mock.calls.length).toBe(1);
    expect(mockDependency.mock.calls[0][0]).toBe('test');
  });
});
