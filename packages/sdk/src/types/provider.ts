export type CloudProvider =
  | 'vercel'
  | 'aws'
  | 'gcp'
  | 'azure'
  | 'cloudflare'
  | 'railway'
  | 'digitalocean'
  | 'kubernetes'
  | 'flyio';

export type ProviderStatus = 'active' | 'inactive' | 'error' | 'pending';

export interface ProviderAccount {
  id: string;
  orgId: string;
  provider: CloudProvider;
  displayName: string;
  status: ProviderStatus;
  scopes?: string[];
  tags?: Record<string, string>;
  lastVerifiedAt?: string;
  createdAt: string;
}

export interface CreateProviderOptions {
  provider: CloudProvider;
  displayName: string;
  credentials: string;
  scopes?: string[];
  tags?: Record<string, string>;
}

export interface ProviderTarget {
  id: string;
  serviceId: string;
  providerAccountId: string;
  region: string;
  weight: number;
  isActive: boolean;
  createdAt: string;
}
