import { runOfflineCheck } from './offline-check.js';

// Top-level await for ESM module execution
const result = await runOfflineCheck('  LandTrust  ', async (input) => ({
  synthetic: true,
  value: input,
}));

if (result.synthetic !== true || result.value !== 'LandTrust') {
  throw new Error('Offline verification failed');
}

console.log('Synthetic offline verification passed.');
