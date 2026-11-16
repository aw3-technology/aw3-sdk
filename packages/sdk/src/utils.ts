export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * #69: AbortSignal.timeout() is only available in Node 17.3+. This polyfill
 * falls back to an AbortController + setTimeout so callers on Node 16 still
 * get timeout behaviour without a TypeError.
 */
export function createTimeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  const ac = new AbortController();
  setTimeout(() => ac.abort(new DOMException('TimeoutError', 'TimeoutError')), ms);
  return ac.signal;
}
