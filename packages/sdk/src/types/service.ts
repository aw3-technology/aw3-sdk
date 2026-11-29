export type OrgPlan = 'free' | 'pro' | 'team' | 'enterprise';

export interface Org {
  id: string;
  name: string;
  slug: string;
  plan: OrgPlan;
  billingEmail?: string | null;
  customSubdomain?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  orgId: string;
  name: string;
  description?: string;
  repoUrl?: string;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
}

export interface Environment {
  id: string;
  projectId: string;
  name: string;
  isProduction: boolean;
  autoDeployBranch?: string;
  createdAt: string;
}

export interface Service {
  id: string;
  name: string;
  environmentId: string;
  runtimeProfile: string;
  buildCommand?: string;
  startCommand?: string;
  rootDirectory?: string;
  deployUrl?: string;
  /** Derived from the latest health check: healthy | degraded | unhealthy | unknown. */
  status?: string;
  createdAt: string;
  updatedAt: string;
}

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

export interface HealthCheck {
  id: string;
  serviceId: string;
  providerTargetId: string;
  status: HealthStatus;
  latencyMs?: number;
  statusCode?: number;
  checkedAt: string;
}

export type SslStatus = 'pending' | 'provisioning' | 'active' | 'expiring' | 'expired' | 'failed';

export interface Domain {
  id: string;
  serviceId: string;
  hostname: string;
  isWildcard?: boolean;
  sslStatus: SslStatus;
  certProvider?: string;
  certProvisionedAt?: string;
  /** Certificate expiry. */
  certExpiresAt?: string;
  /** Set once DNS ownership is verified; null while pending. */
  verifiedAt?: string | null;
  dnsVerificationRecord?: string;
  tlsMinVersion?: string;
  routingMode?: string;
  /** GET /domains/:id only. */
  daysUntilExpiry?: number | null;
  createdAt: string;
}

export interface CreateDomainOptions {
  hostname: string;
  serviceId: string;
  routingMode?: 'round-robin' | 'weighted' | 'geo' | 'failover';
  certProvider?: 'lets-encrypt' | 'acm' | 'custom';
  tlsMinVersion?: 'TLS1.2' | 'TLS1.3';
}

export interface DomainVerification {
  domain?: string;
  txtRecord: string;
  verified: boolean;
  steps?: Array<{ step: number; title: string; status: string; record?: string | null; description?: string }>;
}
