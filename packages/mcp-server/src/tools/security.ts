import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const secretTools: Tool[] = [
  {
    name: 'list_secrets',
    description: 'List secret keys for an environment. Values are NEVER returned — only key names and metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Environment ID.' },
      },
      required: ['environmentId'],
    },
  },
  {
    name: 'set_secret',
    description: 'Create or update a secret in an environment. The value is encrypted at rest.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Environment ID.' },
        key: { type: 'string', description: 'Secret key name.' },
        value: { type: 'string', description: 'Secret value (will be encrypted).' },
      },
      required: ['environmentId', 'key', 'value'],
    },
  },
  {
    name: 'delete_secret',
    description: 'Delete a secret from an environment.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Environment ID.' },
        key: { type: 'string', description: 'Secret key name.' },
      },
      required: ['environmentId', 'key'],
    },
  },
  {
    name: 'rotate_secret',
    description: 'Trigger rotation of a secret (for secrets configured with auto-rotation).',
    inputSchema: {
      type: 'object',
      properties: {
        secretId: { type: 'string', description: 'Secret rotation config ID.' },
      },
      required: ['secretId'],
    },
  },
];

export const complianceTools: Tool[] = [
  {
    name: 'get_compliance_score',
    description: 'Get the overall compliance score and per-framework breakdown (SOC2, HIPAA, PCI-DSS, ISO 27001, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_compliance_frameworks',
    description: 'List enabled compliance frameworks with control counts and pass/fail status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_audit_logs',
    description: 'Search the immutable audit log. Every API action is recorded with actor, action, resource, and timestamp.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Filter by action type (e.g. "deployment.create", "secret.update").' },
        actorId: { type: 'string', description: 'Filter by actor/user ID.' },
        resourceType: { type: 'string', description: 'Filter by resource type (e.g. "service", "deployment", "secret").' },
        from: { type: 'string', description: 'ISO 8601 start date.' },
        to: { type: 'string', description: 'ISO 8601 end date.' },
        limit: { type: 'number', description: 'Max results (default 50).' },
      },
      required: [],
    },
  },
  {
    name: 'list_vulnerabilities',
    description: 'List known vulnerabilities (CVEs) across services and container images with severity.',
    inputSchema: {
      type: 'object',
      properties: {
        severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'], description: 'Filter by severity.' },
        serviceId: { type: 'string', description: 'Filter by service.' },
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
  {
    name: 'get_security_posture',
    description: 'Get the security posture summary: threat detection stats, vulnerability counts, policy compliance, and runtime security alerts.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_security_policies',
    description: 'List active security policies (IP allowlists, zero-trust rules, WAF rules, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'run_security_scan',
    description: 'Trigger an on-demand security scan (DAST, container image scan, or supply chain scan) for a service.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID to scan.' },
        scanType: { type: 'string', enum: ['dast', 'container', 'supply-chain', 'full'], description: 'Type of scan to run.' },
      },
      required: ['serviceId'],
    },
  },
];

export const accessTools: Tool[] = [
  {
    name: 'list_access_requests',
    description: 'List access requests with status (pending, approved, rejected, revoked).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'revoked', 'all'], description: 'Filter by status.' },
      },
      required: [],
    },
  },
  {
    name: 'create_access_request',
    description: 'Request access to a resource (environment, service, project) with justification.',
    inputSchema: {
      type: 'object',
      properties: {
        resourceType: { type: 'string', enum: ['environment', 'service', 'project'], description: 'Resource type.' },
        resourceId: { type: 'string', description: 'Resource ID.' },
        role: { type: 'string', description: 'Requested role (e.g. "viewer", "editor", "admin").' },
        justification: { type: 'string', description: 'Reason for access request.' },
        durationHours: { type: 'number', description: 'Requested access duration in hours (optional, for time-limited access).' },
      },
      required: ['resourceType', 'resourceId', 'justification'],
    },
  },
  {
    name: 'approve_access_request',
    description: 'Approve a pending access request.',
    inputSchema: {
      type: 'object',
      properties: {
        requestId: { type: 'string', description: 'Access request ID.' },
      },
      required: ['requestId'],
    },
  },
  {
    name: 'reject_access_request',
    description: 'Reject a pending access request with a reason.',
    inputSchema: {
      type: 'object',
      properties: {
        requestId: { type: 'string', description: 'Access request ID.' },
        reason: { type: 'string', description: 'Rejection reason (optional).' },
      },
      required: ['requestId'],
    },
  },
];

export const soc2Tools: Tool[] = [
  {
    name: 'get_soc2_controls',
    description: 'Get SOC2 control status: Trust Service Criteria with pass/fail and evidence links.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_soc2_report',
    description: 'Generate a SOC2 readiness report with compliance gaps and remediation steps.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'scan_control_drift',
    description: 'Scan for control drift: detect when security/compliance controls have deviated from their baselines.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_control_drift_alerts',
    description: 'Get active control drift alerts that need remediation.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
