export type OrgPlan = 'free' | 'pro' | 'team' | 'enterprise';

export interface Org {
  id: string;
  name: string;
  slug: string;
  plan: OrgPlan;
  billingEmail?: string;
  customSubdomain?: string;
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

export type SslStatus = 'pending' | 'active' | 'expiring' | 'expired' | 'failed';

export interface Domain {
  id: string;
  orgId: string;
  hostname: string;
  sslStatus: SslStatus;
  isVerified: boolean;
  tlsMinVersion?: string;
  routingMode?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDomainOptions {
  hostname: string;
  serviceId: string;
}

export interface DomainVerification {
  txtRecord: string;
  verified: boolean;
}
