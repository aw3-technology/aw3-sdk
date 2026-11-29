import type { Org, Project, Environment, Service, HealthCheck, Domain, CreateDomainOptions, DomainVerification } from '../types/service.js';
import type { PaginatedResult } from '../types/common.js';
import { toPage, unwrapData } from '../utils.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class ServiceResource {
  constructor(private readonly req: RequestFn) {}

  // ── Orgs ────────────────────────────────────────────────────────────────────

  async listOrgs(options?: { cursor?: string; limit?: number }): Promise<PaginatedResult<Org>> {
    return toPage<Org>(await this.req<unknown>('GET', '/orgs', undefined, {
      cursor: options?.cursor,
      limit: options?.limit,
    }));
  }

  async getOrg(orgId: string): Promise<Org> {
    return this.req<Org>('GET', `/orgs/${orgId}`);
  }

  // ── Projects ─────────────────────────────────────────────────────────────────

  async listProjects(options?: {
    orgId?: string;
    cursor?: string;
    limit?: number;
  }): Promise<PaginatedResult<Project>> {
    // Projects are always scoped to the caller's org; `orgId` is ignored by the API.
    return toPage<Project>(await this.req<unknown>('GET', '/projects', undefined, {
      cursor: options?.cursor,
      limit: options?.limit,
    }));
  }

  async getProject(projectId: string): Promise<Project> {
    return this.req<Project>('GET', `/projects/${projectId}`);
  }

  async createProject(options: {
    /** Ignored by the API: projects are created in the token's org. */
    orgId?: string;
    name: string;
    description?: string;
    repoUrl?: string;
    defaultBranch?: string;
  }): Promise<Project> {
    const { orgId: _orgId, ...body } = options;
    return this.req<Project>('POST', '/projects', body);
  }

  async deleteProject(projectId: string): Promise<void> {
    return this.req<void>('DELETE', `/projects/${projectId}`);
  }

  // ── Environments ─────────────────────────────────────────────────────────────

  async listEnvironments(projectId: string): Promise<PaginatedResult<Environment>> {
    return toPage<Environment>(await this.req<unknown>('GET', '/environments', undefined, { projectId }));
  }

  async getEnvironment(environmentId: string): Promise<Environment> {
    return unwrapData<Environment>(await this.req<unknown>('GET', `/environments/${environmentId}`));
  }

  // ── Services ─────────────────────────────────────────────────────────────────

  async list(environmentId?: string): Promise<PaginatedResult<Service>> {
    return toPage<Service>(await this.req<unknown>('GET', '/services', undefined, { environmentId }));
  }

  async get(id: string): Promise<Service> {
    // GET /services/:id answers `{ data: service }`.
    return unwrapData<Service>(await this.req<unknown>('GET', `/services/${id}`));
  }

  // ── Health checks ────────────────────────────────────────────────────────────

  async listHealthChecks(serviceId: string, options?: {
    limit?: number;
    cursor?: string;
  }): Promise<PaginatedResult<HealthCheck>> {
    // GET /health supports serviceId + limit (no cursor pagination).
    return toPage<HealthCheck>(await this.req<unknown>('GET', '/health', undefined, {
      serviceId,
      limit: options?.limit,
    }));
  }

  // ── Domains ──────────────────────────────────────────────────────────────────

  async listDomains(): Promise<Domain[]> {
    const data = await this.req<Domain[] | { data: Domain[] }>('GET', '/domains');
    return Array.isArray(data) ? data : (data as any).data ?? [];
  }

  async getDomain(id: string): Promise<Domain> {
    return this.req<Domain>('GET', `/domains/${id}`);
  }

  async createDomain(options: CreateDomainOptions): Promise<Domain> {
    return this.req<Domain>('POST', '/domains', options);
  }

  async deleteDomain(id: string): Promise<void> {
    await this.req<void>('DELETE', `/domains/${id}`);
  }

  /**
   * DNS verification status for a domain. Wraps GET /domains/:id/dns-verification,
   * which returns step-by-step setup instructions; `verified` and `txtRecord` are
   * derived from those steps.
   */
  async checkDnsVerification(id: string): Promise<DomainVerification> {
    const raw = await this.req<{
      domain: string;
      isWildcard: boolean;
      steps: Array<{ step: number; title: string; status: string; record?: string | null; description?: string }>;
    }>('GET', `/domains/${id}/dns-verification`);
    const steps = raw?.steps ?? [];
    const txtStep = steps.find((st) => st.step === 1);
    const verifyStep = steps.find((st) => st.step === 3);
    return {
      domain: raw?.domain,
      verified: verifyStep?.status === 'complete',
      txtRecord: txtStep?.record ?? '',
      steps,
    };
  }

  /** Start SSL provisioning. The certificate is issued after DNS verification. */
  async provisionSsl(id: string, options?: { certProvider?: 'lets-encrypt' | 'acm' | 'custom' }): Promise<{
    status: string;
    message?: string;
    dnsVerificationRecord?: string;
    domain?: Domain;
  }> {
    const raw = await this.req<{ message?: string; dnsVerificationRecord?: string; domain?: Domain }>(
      'POST', `/domains/${id}/ssl/provision`, options ?? {},
    );
    return { ...raw, status: raw?.domain?.sslStatus ?? 'pending' };
  }

  async getExpiringDomains(): Promise<Domain[]> {
    const data = await this.req<Domain[] | { data: Domain[] }>('GET', '/domains/expiring');
    return Array.isArray(data) ? data : (data as any).data ?? [];
  }
}
