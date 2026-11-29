export interface Secret {
  id: string;
  environmentId: string;
  key: string;
  /** Always redacted ('***') by the API. */
  value?: string;
  description?: string | null;
  syncedProviders?: string[];
  lastRotatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSecretOptions {
  /** Uppercase letters, digits and underscores; must not start with a digit. */
  key: string;
  value: string;
  description?: string;
  rotationIntervalDays?: number;
}
