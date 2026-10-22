/**
 * Native ESM module for offline verification testing.
 * Synthetic development-environment logic for T010.
 */

export async function runOfflineCheck(input, dependency) {
  // Validate input is a nonempty string after trimming
  if (typeof input !== 'string' || input.trim() === '') {
    throw new TypeError('input must be a nonempty string');
  }

  // Validate dependency is a function
  if (typeof dependency !== 'function') {
    throw new TypeError('dependency must be a function');
  }

  // Validate input before calling dependency
  const trimmedInput = input.trim();

  // Call dependency and await its result
  return dependency(trimmedInput);
}
