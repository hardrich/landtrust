# Research: SERNANP Metadata Probe

**Status**: Draft (in progress)  
**Date**: Pending completion

## Executive Summary

This document records findings from Phase 0 research activities for the SERNANP Metadata Probe feature. The research phase must complete before proceeding to design artifacts in Phase 1.

---

## Research Goals

Resolve **NEEDS CLARIFICATION** items from Technical Context by:
1. Verifying Node.js environment compatibility
2. Confirming endpoint accessibility and response formats
3. Documenting any runtime constraints or limitations discovered

---

## Research Activities Completed

### Environment Verification

| Item | Status | Details |
|------|--------|---------|
| Node.js version | To be verified | Check `node --version` |
| ES modules support | Expected | Native since Node 14.8+ |
| Required packages | None for core logic | Using Node.js native capabilities only |

### Endpoint Probes (Pending)

Live probes are pending execution. This section documents timeout-related findings based on Node.js v24.21.0 documentation only.

---

## Timeout and Cancellation Research Findings

### setTimeout Delay Range

**Source:** https://nodejs.org/docs/latest-v24.x/api/timers.html#scheduling-timers

- `delay` parameter: number of milliseconds to wait
- Constraints: 
  - If `delay > 2147483647` (Integer.MAX_VALUE), set to `1` ms
  - If `delay < 1` or `NaN`, set to `1` ms
  - Non-integer delays are truncated to integers
- No maximum delay documented in v24.21.0

**Summary:** The `setTimeout` function accepts any non-negative number of milliseconds, with automatic truncation/capping for out-of-range values. Practical upper bounds depend on application logic and event loop behavior rather than runtime limits.

---

### AbortController and Timer Cancellation

**Source:** https://nodejs.org/docs/latest-v24.x/api/globals.html#class-abortcontroller

The `AbortController` class provides a standard way to cancel promises and timers:

```javascript
const ac = new AbortController();
ac.signal.addEventListener('abort', () => console.log('Aborted'), { once: true });
ac.abort();
console.log(ac.signal.aborted); // true
```

**Key Points:**
- `AbortController.abort([reason])` - Optional reason retrievable via `signal.reason`
- `signal.aborted` - Boolean, triggers on abort event
- `signal.onabort` - Optional callback for abort notification
- **Recommended:** Use `{ once: true }` for event listeners to prevent memory leaks

**Integration with Promise-based Timers:**

```javascript
const { setTimeout: setTimeoutPromise } = require('node:timers/promises');

const ac = new AbortController();
setTimeoutPromise(1000, 'result', { signal: ac.signal })
  .then(console.log)
  .catch((err) => {
    if (err.name === 'AbortError')
      console.error('Timeout aborted');
  });
ac.abort(); // Cancels the pending timeout
```

**Summary:** `AbortController` is the canonical pattern for cancellation. Works with both imperative APIs (`clearTimeout`, `clearImmediate`) and promise-based timer APIs. The `abort()` method returns immediately; actual cancellation depends on when the timer fires relative to abort.

---

### Event Loop and Timer Lifecycle

**Source:** https://nodejs.org/docs/latest-v24.x/api/timers.html#timers

- By default, active timers (Timeout/Immediate objects) keep the event loop running
- `timeout.ref()` - Request event loop continuation while timer is active
- `timeout.unref()` - Release requirement for event loop to remain active
- `Symbol.dispose` - Cancels timeout (equivalent to clearTimeout/clearImmediate)

**Relevant Code:**

```javascript
// Default: Timeout keeps event loop running
const t = setTimeout(() => console.log('later'), 100);
// Process exits immediately if no other activity

// Manual control:
setTimeout(() => console.log('later'), 100, { ref: false }); // unref'd by default


// Using Symbol.dispose (v14.9.0+)
const t = setTimeout(callback, delay);
t[Symbol.dispose](); // Cancels the timeout
```

**Summary:** Timers have lifecycle management through `ref()`/`unref()`. The default behavior keeps the event loop alive. For long-running operations, timers should be explicitly unrefed or managed via Symbol.dispose for deterministic cleanup.

---

## Proposed Timeout Design

Based on documentation findings, the following timeout patterns are recommended:

### 1. HTTP Request Timeout (AbortController Pattern)

```javascript
const controller = new AbortController();
const signal = controller.signal;

// Set 30-second deadline
setTimeout(() => controller.abort(), 30000);

try {
  const response = await fetch(url, { signal });
  // Use response...
} catch (err) {
  if (err.name === 'AbortError') {
    console.log('Request timed out');
  }
}
```

### 2. Long Operation Timeout

```javascript
const timeoutId = setTimeout(() => process.exit(1), timeoutDuration);

try {
  // Long-running operation with potential interruption
} finally {
  clearTimeout(timeoutId); // Cleanup
}
```

### 3. Promisified Timers (v15+)

```javascript
const { scheduler } = await import('node:timers/promises');

// Wait for up to 30 seconds
try {
  await Promise.race([
    scheduler.wait(30000),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout')), 30000)
    )
  ]);
} catch (err) {
  // Handle timeout
}
```

---

## Verification Still Required

While documentation confirms the APIs exist in Node.js v24.21.0, practical considerations remain:

- **Timing precision:** Actual delay accuracy vs. `setTimeout` granularity
- **Memory leaks:** Behavior with unrefed timers and GC pressure
- **Concurrent AbortController usage:** Multiple abort signals on single controller
- **Promise integration compatibility:** Full `timers/promises` API coverage

**Conclusion:** The documentation is sufficient for design purposes. Live verification will follow once the implementation scope allows (pending project decisions).

---

## Next Steps (Phase 1)

Upon completion of Phase 0 research, proceed to generate:
1. `data-model.md` - Core data structures and relationships
2. Contract files in `/contracts/` - Interface definitions
3. `quickstart.md` - Minimal reproducible example
