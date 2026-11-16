import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {
  // ── Connection management ───────────────────────────────────────────────
  list_supabase_connections: ({ api }) => api.get('/supabase/connections'),
  create_supabase_connection: ({ api }, args) =>
    api.post('/supabase/connections', {
      projectUrl: args.projectUrl,
      anonKey: args.anonKey,
      serviceRoleKey: args.serviceRoleKey,
      accessToken: args.accessToken,
      displayName: args.displayName,
    }),
  delete_supabase_connection: ({ api }, args) =>
    api.delete(`/supabase/connections/${args.connectionId}`),
  inject_supabase_env_vars: ({ api }, args) =>
    api.post(`/supabase/connections/${args.connectionId}/inject-env`),

  // ── Projects & Schema ───────────────────────────────────────────────────
  list_supabase_projects: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects`),
  get_supabase_database_schema: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/database/schema`),
  list_supabase_tables: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/database/tables`),
  get_supabase_table_columns: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/database/columns/${args.tableName}`),
  get_supabase_relationships: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/database/relationships`),
  execute_supabase_sql: ({ api }, args) =>
    api.post(`/supabase/${args.providerId}/projects/${args.projectRef}/database/migrate`, { sql: args.sql }),

  // ── Edge Functions ──────────────────────────────────────────────────────
  list_supabase_functions: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/functions`),
  get_supabase_function: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/functions/${args.slug}`),
  create_supabase_function: ({ api }, args) =>
    api.post(`/supabase/${args.providerId}/projects/${args.projectRef}/functions`, {
      slug: args.slug,
      name: args.name,
      verify_jwt: args.verify_jwt ?? true,
    }),
  update_supabase_function: ({ api }, args) =>
    api.patch(`/supabase/${args.providerId}/projects/${args.projectRef}/functions/${args.slug}`, {
      name: args.name,
      verify_jwt: args.verify_jwt,
    }),
  delete_supabase_function: ({ api }, args) =>
    api.delete(`/supabase/${args.providerId}/projects/${args.projectRef}/functions/${args.slug}`),

  // ── Storage & Auth ──────────────────────────────────────────────────────
  list_supabase_buckets: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/storage/buckets`),
  create_supabase_bucket: ({ api }, args) =>
    api.post(`/supabase/${args.providerId}/projects/${args.projectRef}/storage/buckets`, {
      name: args.name,
      public: args.public ?? false,
    }),
  list_supabase_auth_users: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/auth/users`),
  get_supabase_usage: ({ api }, args) =>
    api.get(`/supabase/${args.providerId}/projects/${args.projectRef}/usage`),
};

export const requiredArgs: RequiredArgsMap = {
  list_supabase_connections: [],
  create_supabase_connection: ['projectUrl', 'anonKey', 'displayName'],
  delete_supabase_connection: ['connectionId'],
  inject_supabase_env_vars: ['connectionId'],
  list_supabase_projects: ['providerId'],
  get_supabase_database_schema: ['providerId', 'projectRef'],
  list_supabase_tables: ['providerId', 'projectRef'],
  get_supabase_table_columns: ['providerId', 'projectRef', 'tableName'],
  get_supabase_relationships: ['providerId', 'projectRef'],
  execute_supabase_sql: ['providerId', 'projectRef', 'sql'],
  list_supabase_functions: ['providerId', 'projectRef'],
  get_supabase_function: ['providerId', 'projectRef', 'slug'],
  create_supabase_function: ['providerId', 'projectRef', 'slug', 'name'],
  update_supabase_function: ['providerId', 'projectRef', 'slug'],
  delete_supabase_function: ['providerId', 'projectRef', 'slug'],
  list_supabase_buckets: ['providerId', 'projectRef'],
  create_supabase_bucket: ['providerId', 'projectRef', 'name'],
  list_supabase_auth_users: ['providerId', 'projectRef'],
  get_supabase_usage: ['providerId', 'projectRef'],
};
