import { runOfflineCheck } from '../offline-check.js';

describe('runOfflineCheck', () => {
  test('returns the same object from dependency when input is a nonempty string', async () => {
    const expectedResult = { synthetic: true, value: 'LandTrust' };
    const mockDependency = jest.fn().mockResolvedValue(expectedResult);
    const result = await runOfflineCheck('  LandTrust  ', mockDependency);

    expect(result).toBe(expectedResult);
    expect(mockDependency).toHaveBeenCalledTimes(1);
    expect(mockDependency).toHaveBeenCalledWith('LandTrust');
  });

  test.each([undefined, null, 123, '', '   '])(
    'rejects with TypeError for invalid input %j',
    async (input) => {
      const mockDependency = jest.fn();

      const promise = runOfflineCheck(input, mockDependency);
      await expect(promise).rejects.toBeInstanceOf(TypeError);
      await expect(promise).rejects.toHaveProperty(
        'message',
        'input must be a nonempty string'
      );

      expect(mockDependency).not.toHaveBeenCalled();
    }
  );

  test.each([undefined, null, 123, {}])(
    'rejects with TypeError when dependency is not a function',
    async (dependency) => {
      const promise = runOfflineCheck('test', dependency);
      await expect(promise).rejects.toBeInstanceOf(TypeError);
      await expect(promise).rejects.toHaveProperty(
        'message',
        'dependency must be a function'
      );
    }
  );

  test('rejects with input error before dependency error', async () => {
    const promise = runOfflineCheck('', undefined);
    await expect(promise).rejects.toBeInstanceOf(TypeError);
    await expect(promise).rejects.toHaveProperty(
      'message',
      'input must be a nonempty string'
    );
  });

  test('propagates rejection from dependency', async () => {
    const originalError = new Error('Something went wrong');
    const mockDependency = jest.fn().mockRejectedValue(originalError);

    await expect(runOfflineCheck('  LandTrust  ', mockDependency)).rejects.toBe(
      originalError
    );

    expect(mockDependency).toHaveBeenCalledTimes(1);
    expect(mockDependency).toHaveBeenCalledWith('LandTrust');
  });
});
