import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const aiTools: Tool[] = [
  {
    name: 'list_recommendations',
    description: 'List active AI-generated cost and performance recommendations.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID.' },
      },
      required: [],
    },
  },
  {
    name: 'generate_recommendations',
    description: 'Trigger the AI engine to analyze costs, performance, and patterns for fresh recommendations.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID.' },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'apply_recommendation',
    description: 'Apply a recommendation\'s suggested action (e.g. resize, migrate, optimize).',
    inputSchema: {
      type: 'object',
      properties: {
        recommendationId: { type: 'string', description: 'Recommendation ID.' },
      },
      required: ['recommendationId'],
    },
  },
  {
    name: 'run_root_cause_analysis',
    description: 'Run AI root cause analysis for a failing service or incident. Returns probable causes and remediation steps.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Affected service ID (optional if incidentId provided).' },
        incidentId: { type: 'string', description: 'Incident ID to analyze (optional if serviceId provided).' },
        symptoms: { type: 'string', description: 'Description of symptoms or error messages.' },
      },
      required: [],
    },
  },
  {
    name: 'natural_language_query',
    description:
      'Query your infrastructure using natural language. Examples: "which services have high error rates?", ' +
      '"show me the most expensive services this month", "are there any services not deployed in 30 days?".',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Natural language question about your infrastructure.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_ai_dashboard',
    description: 'Get the AI insights dashboard: auto-detected anomalies, predictive alerts, optimization opportunities.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const codeReviewTools: Tool[] = [
  {
    name: 'analyze_code',
    description: 'Run AI code review analysis on a deployment\'s changes: security, performance, and best practices.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Deployment ID to analyze.' },
        focus: { type: 'array', items: { type: 'string' }, description: 'Focus areas (e.g. ["security", "performance", "best-practices"]).' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_code_review_results',
    description: 'Get AI code review results for a deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Deployment ID.' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_self_healing_config',
    description: 'Get self-healing configuration for a service: auto-restart, auto-rollback, and remediation rules.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_self_healing_events',
    description: 'Get self-healing event history: automatic actions taken by the platform to maintain service health.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
];
