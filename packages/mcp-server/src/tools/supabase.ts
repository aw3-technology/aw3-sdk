import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const supabaseConnectionTools: Tool[] = [
  {
    name: 'list_supabase_connections',
    description: 'List all Supabase connections for the organization.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_supabase_connection',
    description: 'Create a new Supabase connection (BYO). Stores encrypted credentials and enables schema browsing and AI integration.',
    inputSchema: {
      type: 'object',
      properties: {
        projectUrl: { type: 'string', description: 'Supabase project URL (e.g. https://xxx.supabase.co)' },
        anonKey: { type: 'string', description: 'Supabase anon/public key' },
        serviceRoleKey: { type: 'string', description: 'Supabase service role key (optional, enables DB access)' },
        accessToken: { type: 'string', description: 'Supabase Management API token (optional, enables project/function management)' },
        displayName: { type: 'string', description: 'Display name for this connection' },
      },
      required: ['projectUrl', 'anonKey', 'displayName'],
    },
  },
  {
    name: 'delete_supabase_connection',
    description: 'Delete a Supabase connection by ID.',
    inputSchema: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: 'Connection ID to delete' },
      },
      required: ['connectionId'],
    },
  },
  {
    name: 'inject_supabase_env_vars',
    description: 'Inject SUPABASE_URL and SUPABASE_ANON_KEY environment variables into all project environments for a connection.',
    inputSchema: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: 'Supabase connection ID' },
      },
      required: ['connectionId'],
    },
  },
];

export const supabaseSchemaTools: Tool[] = [
  {
    name: 'list_supabase_projects',
    description: 'List all Supabase projects for a provider account.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
      },
      required: ['providerId'],
    },
  },
  {
    name: 'get_supabase_database_schema',
    description: 'Get the full database schema (tables, columns, types, foreign keys) from a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'list_supabase_tables',
    description: 'List database tables in the public schema of a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'get_supabase_table_columns',
    description: 'Get columns and their types for a specific table in a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        tableName: { type: 'string', description: 'Table name to inspect' },
      },
      required: ['providerId', 'projectRef', 'tableName'],
    },
  },
  {
    name: 'get_supabase_relationships',
    description: 'Get foreign key relationships across the public schema of a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'execute_supabase_sql',
    description: 'Execute a SQL query against a Supabase project database. Use for querying data or running migrations.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        sql: { type: 'string', description: 'SQL statement to execute' },
      },
      required: ['providerId', 'projectRef', 'sql'],
    },
  },
];

export const supabaseFunctionTools: Tool[] = [
  {
    name: 'list_supabase_functions',
    description: 'List edge functions for a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'get_supabase_function',
    description: 'Get details for a specific Supabase edge function.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        slug: { type: 'string', description: 'Edge function slug' },
      },
      required: ['providerId', 'projectRef', 'slug'],
    },
  },
  {
    name: 'create_supabase_function',
    description: 'Create a new Supabase edge function.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        slug: { type: 'string', description: 'Function slug (lowercase alphanumeric with dashes/underscores)' },
        name: { type: 'string', description: 'Display name' },
        verify_jwt: { type: 'boolean', description: 'Whether to verify JWT on invocations (default: true)' },
      },
      required: ['providerId', 'projectRef', 'slug', 'name'],
    },
  },
  {
    name: 'update_supabase_function',
    description: 'Update a Supabase edge function (name, JWT verification).',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        slug: { type: 'string', description: 'Edge function slug' },
        name: { type: 'string', description: 'New display name' },
        verify_jwt: { type: 'boolean', description: 'Whether to verify JWT' },
      },
      required: ['providerId', 'projectRef', 'slug'],
    },
  },
  {
    name: 'delete_supabase_function',
    description: 'Delete a Supabase edge function.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        slug: { type: 'string', description: 'Edge function slug' },
      },
      required: ['providerId', 'projectRef', 'slug'],
    },
  },
];

export const supabaseStorageTools: Tool[] = [
  {
    name: 'list_supabase_buckets',
    description: 'List storage buckets for a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'create_supabase_bucket',
    description: 'Create a new storage bucket in a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
        name: { type: 'string', description: 'Bucket name (1-63 chars)' },
        public: { type: 'boolean', description: 'Whether the bucket is publicly accessible (default: false)' },
      },
      required: ['providerId', 'projectRef', 'name'],
    },
  },
  {
    name: 'list_supabase_auth_users',
    description: 'List authentication users in a Supabase project.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
  {
    name: 'get_supabase_usage',
    description: 'Get usage metrics for a Supabase project (requires Pro plan).',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Supabase provider account ID' },
        projectRef: { type: 'string', description: 'Supabase project reference' },
      },
      required: ['providerId', 'projectRef'],
    },
  },
];
