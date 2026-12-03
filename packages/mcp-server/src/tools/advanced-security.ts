import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// ── Runtime Security (eBPF) ──────────────────────────────────────────────────

export const runtimeSecurityTools: Tool[] = [
  {
    name: 'get_runtime_security_stats',
    description: 'Get 7-day runtime security alert summary statistics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_runtime_security_alerts',
    description: 'List runtime security alerts (container escape, namespace escape, kernel module loads, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'acknowledge_runtime_alert',
    description: 'Acknowledge a runtime security alert.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Alert ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_runtime_security_profile',
    description: 'Get behavioral baseline profile for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'list_runtime_security_rules',
    description: 'List built-in and custom Falco-compatible runtime security rules.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_runtime_security_rule',
    description: 'Create a custom Falco-compatible runtime security rule.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Rule name.' },
        condition: { type: 'string', description: 'Falco-compatible condition expression.' },
        output: { type: 'string', description: 'Alert output template.' },
        priority: { type: 'string', description: 'Priority (emergency, alert, critical, error, warning, notice, info, debug).' },
      },
      required: ['name', 'condition', 'priority'],
    },
  },
  {
    name: 'update_runtime_security_policy',
    description: 'Update enforcement policy for a service (block, alert, or learn mode).',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        mode: { type: 'string', enum: ['block', 'alert', 'learn'], description: 'Enforcement mode.' },
      },
      required: ['serviceId', 'mode'],
    },
  },
];

// ── FIPS 140-2 ───────────────────────────────────────────────────────────────

export const fipsTools: Tool[] = [
  {
    name: 'get_fips_status',
    description: 'Get FIPS 140-2 compliance status and score for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'set_fips_mode',
    description: 'Enable/disable FIPS mode (strict, audit, or off).',
    inputSchema: {
      type: 'object',
      properties: { mode: { type: 'string', enum: ['strict', 'audit', 'off'], description: 'FIPS mode.' } },
      required: ['mode'],
    },
  },
  {
    name: 'run_fips_audit',
    description: 'Run full FIPS compliance audit across all 14 controls.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'validate_fips_algorithm',
    description: 'Validate a specific algorithm against FIPS 140-2 requirements.',
    inputSchema: {
      type: 'object',
      properties: { algorithm: { type: 'string', description: 'Algorithm name (e.g. AES-256-GCM, SHA-256).' } },
      required: ['algorithm'],
    },
  },
];

// ── BYOK / KMS ───────────────────────────────────────────────────────────────

export const byokTools: Tool[] = [
  {
    name: 'get_byok_config',
    description: 'Get BYOK (Bring Your Own Key) status for the org. BYOK is not available yet; the platform-managed key is used.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'configure_byok',
    description: 'Not available yet: returns 501. Customer-managed keys (aws-kms, azure-kv, gcp-kms) are not supported; data uses the platform-managed key.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['aws-kms', 'azure-kv', 'gcp-kms'], description: 'KMS provider.' },
        keyId: { type: 'string', description: 'KMS key ID or ARN.' },
        region: { type: 'string', description: 'KMS region.' },
      },
      required: ['provider', 'keyId'],
    },
  },
  {
    name: 'remove_byok_config',
    description: 'Remove BYOK configuration and revert to platform-managed keys.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'test_byok_connectivity',
    description: 'Test connectivity to the configured KMS provider.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'rotate_byok_key',
    description: 'Trigger key rotation for the configured BYOK provider.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_byok_key_versions',
    description: 'List BYOK key versions and their states.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_byok_audit_log',
    description: 'Get BYOK key usage audit log.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Cosign / SigStore ────────────────────────────────────────────────────────

export const cosignTools: Tool[] = [
  {
    name: 'cosign_sign',
    description: 'Sign a container image artifact using keyless Cosign/SigStore.',
    inputSchema: {
      type: 'object',
      properties: {
        imageDigest: { type: 'string', description: 'Image digest to sign.' },
      },
      required: ['imageDigest'],
    },
  },
  {
    name: 'cosign_verify',
    description: 'Verify a Cosign signature for a container image.',
    inputSchema: {
      type: 'object',
      properties: {
        imageDigest: { type: 'string', description: 'Image digest to verify.' },
      },
      required: ['imageDigest'],
    },
  },
  {
    name: 'list_cosign_signatures',
    description: 'List Cosign signatures for an image digest.',
    inputSchema: {
      type: 'object',
      properties: { imageDigest: { type: 'string', description: 'Image digest.' } },
      required: ['imageDigest'],
    },
  },
  {
    name: 'get_cosign_policy',
    description: 'Get the org Cosign verification policy.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'set_cosign_policy',
    description: 'Update the org Cosign verification policy (requireSignature, requireKeyless, requireRekor).',
    inputSchema: {
      type: 'object',
      properties: {
        requireSignature: { type: 'boolean', description: 'Require all images to be signed.' },
        requireKeyless: { type: 'boolean', description: 'Require keyless (Fulcio OIDC) signatures.' },
        requireRekor: { type: 'boolean', description: 'Require Rekor transparency log entry.' },
        blockOnViolation: { type: 'boolean', description: 'Block deployments that violate policy.' },
      },
      required: [],
    },
  },
  {
    name: 'get_cosign_dashboard',
    description: 'Get Cosign signing posture summary across all images.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Threat Detection ─────────────────────────────────────────────────────────

export const threatDetectionTools: Tool[] = [
  {
    name: 'list_threat_incidents',
    description: 'List all threat detection incidents.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_threat_incident',
    description: 'Get details of a specific threat incident.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Threat incident ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'resolve_threat_incident',
    description: 'Mark a threat incident as resolved.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Threat incident ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'quarantine_service',
    description: 'Manually quarantine a service due to a security threat.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID to quarantine.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_threat_detection_config',
    description: 'Get threat detection configuration for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'update_threat_detection_config',
    description: 'Update threat detection configuration for a service.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        enabled: { type: 'boolean', description: 'Enable/disable detection.' },
        autoQuarantine: { type: 'boolean', description: 'Auto-quarantine on critical threats.' },
      },
      required: ['serviceId'],
    },
  },
];

// ── WAF ──────────────────────────────────────────────────────────────────────

export const wafTools: Tool[] = [
  {
    name: 'list_waf_rules',
    description: 'List WAF rules.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_waf_rule',
    description: 'Create a WAF rule (rate limit, IP block, geo block, custom pattern).',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Rule name.' },
        type: { type: 'string', description: 'Rule type.' },
        action: { type: 'string', enum: ['block', 'allow', 'challenge', 'log'], description: 'Action on match.' },
        pattern: { type: 'string', description: 'Match pattern or expression.' },
      },
      required: ['name', 'type', 'action'],
    },
  },
  {
    name: 'delete_waf_rule',
    description: 'Delete a WAF rule.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Rule ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_waf_stats',
    description: 'Get WAF statistics (24-hour summary of blocked/allowed/challenged requests).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_waf_events',
    description: 'List recent WAF events (blocked requests, challenges, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_waf_rate_limits',
    description: 'Get rate limit configuration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_intrusion_events_summary',
    description: 'Get 7-day intrusion detection event summary.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Zero Trust ───────────────────────────────────────────────────────────────

export const zeroTrustTools: Tool[] = [
  {
    name: 'list_zero_trust_identities',
    description: 'List registered service identities for zero-trust authentication.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'register_zero_trust_identity',
    description: 'Register a new service identity for zero-trust mTLS.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        name: { type: 'string', description: 'Identity name.' },
      },
      required: ['serviceId', 'name'],
    },
  },
  {
    name: 'list_zero_trust_policies',
    description: 'List service-to-service authorization policies.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_zero_trust_policy',
    description: 'Create or update a service-to-service authorization policy.',
    inputSchema: {
      type: 'object',
      properties: {
        sourceService: { type: 'string', description: 'Source service ID.' },
        targetService: { type: 'string', description: 'Target service ID.' },
        action: { type: 'string', enum: ['allow', 'deny'], description: 'Policy action.' },
      },
      required: ['sourceService', 'targetService', 'action'],
    },
  },
  {
    name: 'delete_zero_trust_policy',
    description: 'Delete a service-to-service authorization policy.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Policy ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_mtls_config',
    description: 'Get mTLS certificate configuration for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
];

// ── Supply Chain (SLSA) ──────────────────────────────────────────────────────

export const supplyChainTools: Tool[] = [
  {
    name: 'get_supply_chain_provenance',
    description: 'Get SLSA Level 3 build provenance for an image digest.',
    inputSchema: {
      type: 'object',
      properties: { imageDigest: { type: 'string', description: 'Image digest.' } },
      required: ['imageDigest'],
    },
  },
  {
    name: 'verify_supply_chain',
    description: 'Verify provenance signature for an image digest.',
    inputSchema: {
      type: 'object',
      properties: { imageDigest: { type: 'string', description: 'Image digest.' } },
      required: ['imageDigest'],
    },
  },
  {
    name: 'get_sbom',
    description: 'Get the latest SBOM (Software Bill of Materials) for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'generate_sbom',
    description: 'Generate or refresh the SBOM for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_supply_chain_stats',
    description: 'Get supply chain attestation statistics for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
