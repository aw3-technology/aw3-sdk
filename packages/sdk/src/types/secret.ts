export interface Secret {
  id: string;
  environmentId: string;
  key: string;
  /** Value is never returned by the API — present only on create response */
  value?: string;
  syncedProviders?: string[];
  lastRotatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSecretOptions {
  key: string;
  value: string;
}
