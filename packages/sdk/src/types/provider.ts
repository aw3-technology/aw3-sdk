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

export type ProviderStatus = 'active' | 'inactive' | 'revoked' | 'error' | 'pending';

export interface ProviderAccount {
  id: string;
  orgId: string;
  provider: CloudProvider | string;
  accountType?: 'customer_owned' | 'aw3_managed';
  displayName: string;
  status: ProviderStatus;
  scopes?: string[];
  tags?: Record<string, string>;
  lastVerifiedAt?: string | null;
  createdAt: string;
}

export interface CreateProviderOptions {
  provider: CloudProvider | string;
  displayName: string;
  /** JSON-encoded credentials object; required unless accountType is 'aw3_managed'. */
  credentials?: string;
  accountType?: 'customer_owned' | 'aw3_managed';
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
