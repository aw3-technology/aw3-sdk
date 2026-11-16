import type { Org, Project, Environment, Service, HealthCheck, Domain, CreateDomainOptions, DomainVerification } from '../types/service.js';
import type { PaginatedResult } from '../types/common.js';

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
    return this.req<PaginatedResult<Org>>('GET', '/orgs', undefined, {
      cursor: options?.cursor,
      limit: options?.limit,
    });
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
    return this.req<PaginatedResult<Project>>('GET', '/projects', undefined, {
      orgId: options?.orgId,
      cursor: options?.cursor,
      limit: options?.limit,
    });
  }

  async getProject(projectId: string): Promise<Project> {
    return this.req<Project>('GET', `/projects/${projectId}`);
  }

  async createProject(options: {
    orgId: string;
    name: string;
    description?: string;
    repoUrl?: string;
    defaultBranch?: string;
  }): Promise<Project> {
    return this.req<Project>('POST', '/projects', options);
  }

  async deleteProject(projectId: string): Promise<void> {
    return this.req<void>('DELETE', `/projects/${projectId}`);
  }

  // ── Environments ─────────────────────────────────────────────────────────────

  async listEnvironments(projectId: string): Promise<PaginatedResult<Environment>> {
    return this.req<PaginatedResult<Environment>>('GET', '/environments', undefined, { projectId });
  }

  async getEnvironment(environmentId: string): Promise<Environment> {
    return this.req<Environment>('GET', `/environments/${environmentId}`);
  }

  // ── Services ─────────────────────────────────────────────────────────────────

  async list(environmentId?: string): Promise<PaginatedResult<Service>> {
    return this.req<PaginatedResult<Service>>('GET', '/services', undefined, { environmentId });
  }

  async get(id: string): Promise<Service> {
    return this.req<Service>('GET', `/services/${id}`);
  }

  // ── Health checks ────────────────────────────────────────────────────────────

  async listHealthChecks(serviceId: string, options?: {
    limit?: number;
    cursor?: string;
  }): Promise<PaginatedResult<HealthCheck>> {
    return this.req<PaginatedResult<HealthCheck>>('GET', '/health', undefined, {
      serviceId,
      limit: options?.limit,
      cursor: options?.cursor,
    });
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

  async checkDnsVerification(id: string): Promise<DomainVerification> {
    return this.req<DomainVerification>('GET', `/domains/${id}/dns-verification`);
  }

  async provisionSsl(id: string): Promise<{ status: string }> {
    return this.req<{ status: string }>('POST', `/domains/${id}/ssl/provision`);
  }

  async getExpiringDomains(): Promise<Domain[]> {
    const data = await this.req<Domain[] | { data: Domain[] }>('GET', '/domains/expiring');
    return Array.isArray(data) ? data : (data as any).data ?? [];
  }
}
