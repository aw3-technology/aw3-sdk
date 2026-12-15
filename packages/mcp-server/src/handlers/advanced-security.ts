import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {

  // ── Runtime Security (eBPF) ────────────────────────────────────────────

  get_runtime_security_stats: ({ api }) =>
    api.get('/runtime-security/stats'),

  list_runtime_security_alerts: ({ api }) =>
    api.get('/runtime-security/alerts'),

  acknowledge_runtime_alert: ({ api }, a) =>
    api.post(`/runtime-security/alerts/${a.id}/acknowledge`),

  get_runtime_security_profile: ({ api }, a) =>
    api.get(`/runtime-security/profiles/${a.serviceId}`),

  list_runtime_security_rules: ({ api }) =>
    api.get('/runtime-security/rules'),

  create_runtime_security_rule: ({ api }, a) =>
    api.post('/runtime-security/rules', {
      name: a.name, condition: a.condition, output: a.output, priority: a.priority,
    }),

  update_runtime_security_policy: ({ api }, a) =>
    api.put(`/runtime-security/policies/${a.serviceId}`, { mode: a.mode }),

  // ── FIPS 140-2 ─────────────────────────────────────────────────────────

  get_fips_status: ({ api }) =>
    api.get('/fips/status'),

  set_fips_mode: ({ api }, a) =>
    api.put('/fips/mode', { mode: a.mode }),

  run_fips_audit: ({ api }) =>
    api.get('/fips/audit'),

  validate_fips_algorithm: ({ api }, a) =>
    api.post('/fips/validate', { algorithm: a.algorithm }),

  // ── BYOK / KMS ─────────────────────────────────────────────────────────

  get_byok_config: ({ api }) =>
    api.get('/byok/config'),

  configure_byok: ({ api }, a) =>
    api.post('/byok/config', { provider: a.provider, keyId: a.keyId, region: a.region }),

  remove_byok_config: ({ api }) =>
    api.delete('/byok/config'),

  test_byok_connectivity: ({ api }) =>
    api.post('/byok/test'),

  rotate_byok_key: ({ api }) =>
    api.post('/byok/rotate'),

  list_byok_key_versions: ({ api }) =>
    api.get('/byok/keys'),

  get_byok_audit_log: ({ api }) =>
    api.get('/byok/audit'),

  // ── Cosign / SigStore ──────────────────────────────────────────────────

  cosign_sign: ({ api }, a) =>
    api.post('/cosign/sign', { imageDigest: a.imageDigest }),

  cosign_verify: ({ api }, a) =>
    api.post('/cosign/verify', { imageDigest: a.imageDigest }),

  list_cosign_signatures: ({ api }, a) =>
    api.get(`/cosign/signatures/${a.imageDigest}`),

  get_cosign_policy: ({ api }) =>
    api.get('/cosign/policy'),

  set_cosign_policy: ({ api }, a) =>
    api.put('/cosign/policy', {
      requireSignature: a.requireSignature, requireKeyless: a.requireKeyless,
      requireRekor: a.requireRekor, blockOnViolation: a.blockOnViolation,
    }),

  get_cosign_dashboard: ({ api }) =>
    api.get('/cosign/dashboard'),

  // ── Threat Detection ───────────────────────────────────────────────────

  list_threat_incidents: ({ api }) =>
    api.get('/threat-detection/threats'),

  get_threat_incident: ({ api }, a) =>
    api.get(`/threat-detection/threats/${a.id}`),

  resolve_threat_incident: ({ api }, a) =>
    api.patch(`/threat-detection/threats/${a.id}/resolve`),

  quarantine_service: ({ api }, a) =>
    api.post(`/threat-detection/quarantine/${a.serviceId}`),

  get_threat_detection_config: ({ api }, a) =>
    api.get(`/threat-detection/config/${a.serviceId}`),

  update_threat_detection_config: ({ api }, a) =>
    api.put(`/threat-detection/config/${a.serviceId}`, {
      enabled: a.enabled, autoQuarantine: a.autoQuarantine,
    }),

  // ── WAF ────────────────────────────────────────────────────────────────

  list_waf_rules: ({ api }) =>
    api.get('/waf/rules'),

  create_waf_rule: ({ api }, a) =>
    // The API stores the action as ruleType and the match as a JSON condition (required).
    api.post('/waf/rules', { name: a.name, ruleType: a.action, condition: { type: a.type, ...(a.pattern ? { pattern: a.pattern } : {}) } }),

  delete_waf_rule: ({ api }, a) =>
    api.delete(`/waf/rules/${a.id}`),

  get_waf_stats: ({ api }) =>
    api.get('/waf/stats'),

  list_waf_events: ({ api }) =>
    api.get('/waf/events'),

  get_waf_rate_limits: ({ api }) =>
    api.get('/waf/rate-limits'),

  get_intrusion_events_summary: ({ api }) =>
    api.get('/waf/intrusion-events/summary'),

  // ── Zero Trust ─────────────────────────────────────────────────────────

  list_zero_trust_identities: ({ api }) =>
    api.get('/zero-trust/identities'),

  register_zero_trust_identity: ({ api }, a) =>
    api.post('/zero-trust/identities', { serviceId: a.serviceId, name: a.name }),

  list_zero_trust_policies: ({ api }) =>
    api.get('/zero-trust/policies'),

  create_zero_trust_policy: ({ api }, a) =>
    api.post('/zero-trust/policies', {
      sourceService: a.sourceService, targetService: a.targetService, action: a.action,
    }),

  delete_zero_trust_policy: ({ api }, a) =>
    api.delete(`/zero-trust/policies/${a.id}`),

  get_mtls_config: ({ api }, a) =>
    api.get(`/zero-trust/mtls-config/${a.serviceId}`),

  // ── Supply Chain (SLSA) ────────────────────────────────────────────────

  get_supply_chain_provenance: ({ api }, a) =>
    api.get(`/supply-chain/provenance/${a.imageDigest}`),

  verify_supply_chain: ({ api }, a) =>
    api.post(`/supply-chain/verify/${a.imageDigest}`),

  get_sbom: ({ api }, a) =>
    api.get(`/supply-chain/sbom/${a.serviceId}`),

  generate_sbom: ({ api }, a) =>
    api.post(`/supply-chain/sbom/generate/${a.serviceId}`),

  get_supply_chain_stats: ({ api }) =>
    api.get('/supply-chain/stats'),
};

export const requiredArgs: RequiredArgsMap = {
  // Runtime Security
  acknowledge_runtime_alert: ['id'],
  get_runtime_security_profile: ['serviceId'],
  create_runtime_security_rule: ['name', 'condition', 'priority'],
  update_runtime_security_policy: ['serviceId', 'mode'],
  // FIPS
  set_fips_mode: ['mode'],
  validate_fips_algorithm: ['algorithm'],
  // BYOK
  configure_byok: ['provider', 'keyId'],
  // Cosign
  cosign_sign: ['imageDigest'],
  cosign_verify: ['imageDigest'],
  list_cosign_signatures: ['imageDigest'],
  // Threat Detection
  get_threat_incident: ['id'],
  resolve_threat_incident: ['id'],
  quarantine_service: ['serviceId'],
  get_threat_detection_config: ['serviceId'],
  update_threat_detection_config: ['serviceId'],
  // WAF
  create_waf_rule: ['name', 'type', 'action'],
  delete_waf_rule: ['id'],
  // Zero Trust
  register_zero_trust_identity: ['serviceId', 'name'],
  create_zero_trust_policy: ['sourceService', 'targetService', 'action'],
  delete_zero_trust_policy: ['id'],
  get_mtls_config: ['serviceId'],
  // Supply Chain
  get_supply_chain_provenance: ['imageDigest'],
  verify_supply_chain: ['imageDigest'],
  get_sbom: ['serviceId'],
  generate_sbom: ['serviceId'],
};
