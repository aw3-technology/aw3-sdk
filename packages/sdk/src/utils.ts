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

/**
 * Normalize an AW3 list response into a PaginatedResult. List routes return
 * `{ data, pagination: { hasMore, nextCursor } }`; a few return a bare array or
 * `{ data }` only.
 */
export function toPage<T>(raw: unknown): { data: T[]; hasMore: boolean; nextCursor?: string; total?: number } {
  if (Array.isArray(raw)) return { data: raw as T[], hasMore: false };
  const r = (raw ?? {}) as {
    data?: T[];
    hasMore?: boolean;
    nextCursor?: string;
    total?: number;
    pagination?: { hasMore?: boolean; nextCursor?: string };
  };
  return {
    data: Array.isArray(r.data) ? r.data : [],
    hasMore: r.pagination?.hasMore ?? r.hasMore ?? false,
    nextCursor: r.pagination?.nextCursor ?? r.nextCursor,
    total: r.total,
  };
}

/** Unwrap `{ data: T }` envelopes; pass through bare objects unchanged. */
export function unwrapData<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'data' in raw) {
    const inner = (raw as { data: unknown }).data;
    if (inner && typeof inner === 'object') return inner as T;
  }
  return raw as T;
}

/**
 * Collect every Deployment ID from a deploy, rollback, intent or traffic-strategy
 * response. These nest the IDs differently (`details[].result.deploymentId`,
 * `result.results[].detail...`, `deployment.details...`), so walk the object.
 */
export function getDeploymentIds(raw: unknown): string[] {
  const ids = new Set<string>();
  const walk = (v: unknown, depth: number): void => {
    if (!v || typeof v !== 'object' || depth > 8) return;
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
    const obj = v as Record<string, unknown>;
    // `{ deploymentId, targetId, result }` is AW3's per-target record; don't descend
    // into its provider `result`, which can carry the provider's own IDs.
    if (typeof obj.deploymentId === 'string') { ids.add(obj.deploymentId); return; }
    for (const val of Object.values(obj)) walk(val, depth + 1);
  };
  walk(raw, 0);
  return [...ids];
}
