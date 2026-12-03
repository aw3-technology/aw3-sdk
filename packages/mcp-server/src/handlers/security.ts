import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Compliance & Security ─────────────────────────────────────────────────

export const handlers: HandlerMap = {

  get_compliance_score: ({ api }) =>
    api.get('/compliance-dashboard'),

  list_compliance_frameworks: ({ api }) =>
    api.get('/compliance-dashboard/frameworks'),

  list_audit_logs: ({ api }, a) =>
    api.get('/audit-logs', {
      action: a.action,
      actorId: a.actorId,
      resourceType: a.resourceType,
      from: a.from,
      to: a.to,
      limit: a.limit,
    }),

  list_vulnerabilities: ({ api }, a) =>
    api.get('/vulnerabilities/alerts', { severity: a.severity }),

  get_security_posture: ({ api }) =>
    api.get('/vulnerabilities/summary'),

  list_security_policies: ({ api }) =>
    api.get('/security/network-policies'),

  run_security_scan: ({ api }, a) =>
    api.post('/dast/scans', { targetUrl: a.targetUrl, environment: a.environment }),

  // ── SOC2 & Control Drift ──────────────────────────────────────────────────

  get_soc2_controls: ({ api }) =>
    api.get('/soc2/controls'),

  get_soc2_report: ({ api }) =>
    api.get('/soc2/report'),

  scan_control_drift: ({ api }) =>
    api.post('/control-drift/drift/scan'),

  get_control_drift_alerts: ({ api }) =>
    api.get('/control-drift/alerts'),

  // ── Secrets ───────────────────────────────────────────────────────────────

  list_secrets: ({ sdk }, a) =>
    sdk.secrets.list(a.environmentId as string),

  set_secret: ({ api }, a) =>
    api.post('/secrets', {
      environmentId: a.environmentId,
      key: a.key,
      value: a.value,
    }),

  delete_secret: ({ api }, a) =>
    api.delete(`/secrets/${a.environmentId}/${a.key}`),

  rotate_secret: ({ api }, a) =>
    api.post(`/secrets/rotations/${a.rotationId}/rotate-now`),
};

export const requiredArgs: RequiredArgsMap = {
  // Compliance
  run_security_scan: ['targetUrl'],
  // Secrets
  list_secrets: ['environmentId'],
  set_secret: ['environmentId', 'key', 'value'],
  delete_secret: ['environmentId', 'key'],
  rotate_secret: ['rotationId'],
};
