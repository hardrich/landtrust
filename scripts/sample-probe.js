import { runOfflineCheck } from './offline-check.js';

// Top-level await for ESM module execution
await runOfflineCheck('  LandTrust  ', async (input) => ({
  synthetic: true,
  value: input,
}));
