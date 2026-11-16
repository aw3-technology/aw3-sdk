import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// ── Virtual Machines ─────────────────────────────────────────────────────────

export const vmTools: Tool[] = [
  {
    name: 'list_vms',
    description: 'List virtual machines for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_vm',
    description: 'Get VM details.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'VM ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'spawn_vm',
    description: 'Create and spawn a new virtual machine.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'VM name.' },
        provider: { type: 'string', description: 'Cloud provider.' },
        region: { type: 'string', description: 'Region.' },
        size: { type: 'string', description: 'Instance size/type.' },
        image: { type: 'string', description: 'OS image.' },
      },
      required: ['name', 'provider'],
    },
  },
  {
    name: 'start_vm',
    description: 'Power on a VM.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'VM ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'stop_vm',
    description: 'Power off a VM.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'VM ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'restart_vm',
    description: 'Reboot a VM.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'VM ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'terminate_vm',
    description: 'Terminate and delete a VM.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'VM ID.' } },
      required: ['id'],
    },
  },
];

// ── Disaster Recovery ────────────────────────────────────────────────────────

export const disasterRecoveryTools: Tool[] = [
  {
    name: 'get_dr_config',
    description: 'Get disaster recovery configuration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'update_dr_config',
    description: 'Update disaster recovery configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        primaryRegion: { type: 'string', description: 'Primary region.' },
        failoverRegion: { type: 'string', description: 'Failover region.' },
        autoFailover: { type: 'boolean', description: 'Enable automatic failover.' },
      },
      required: [],
    },
  },
  {
    name: 'list_dr_backups',
    description: 'List backup configurations.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_dr_backup',
    description: 'Create a backup configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        schedule: { type: 'string', description: 'Cron schedule.' },
        retentionDays: { type: 'number', description: 'Retention in days.' },
      },
      required: ['serviceId', 'schedule'],
    },
  },
  {
    name: 'trigger_dr_backup',
    description: 'Trigger a manual backup run.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Backup config ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'list_dr_backup_runs',
    description: 'List backup run history.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_dr_drills',
    description: 'List disaster recovery drills.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_dr_drill',
    description: 'Create a disaster recovery drill to test failover.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Drill name.' },
        type: { type: 'string', description: 'Drill type (full-failover, partial, tabletop).' },
      },
      required: ['name', 'type'],
    },
  },
  {
    name: 'get_dr_runbook',
    description: 'Generate a disaster recovery runbook.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_service_rto_rpo',
    description: 'List service RTO/RPO configurations.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'set_service_rto_rpo',
    description: 'Set RTO/RPO targets for a service.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        rtoMinutes: { type: 'number', description: 'Recovery Time Objective in minutes.' },
        rpoMinutes: { type: 'number', description: 'Recovery Point Objective in minutes.' },
      },
      required: ['serviceId'],
    },
  },
];

// ── Carbon Awareness ─────────────────────────────────────────────────────────

export const carbonTools: Tool[] = [
  {
    name: 'get_carbon_intensity',
    description: 'Get carbon intensity (gCO2/kWh) for all regions.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_service_carbon_score',
    description: 'Get carbon score for a specific service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'optimize_carbon',
    description: 'Re-route a service to a greener region based on carbon intensity.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_carbon_live_status',
    description: 'Get live vs static carbon data status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_carbon_history',
    description: 'Get recent carbon optimization events.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Egress ───────────────────────────────────────────────────────────────────

export const egressTools: Tool[] = [
  {
    name: 'get_egress_recommendations',
    description: 'Get filtered egress optimization recommendations with high savings potential.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'apply_egress_recommendation',
    description: 'Apply an egress cost optimization recommendation.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Recommendation ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_egress_config',
    description: 'Get egress optimization configuration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'update_egress_config',
    description: 'Update egress optimization configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', description: 'Enable egress optimization.' },
        threshold: { type: 'number', description: 'Minimum monthly savings threshold ($).' },
      },
      required: [],
    },
  },
];

// ── Custom Dashboards ────────────────────────────────────────────────────────

export const customDashboardTools: Tool[] = [
  {
    name: 'list_custom_dashboards',
    description: 'List custom dashboards for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_custom_dashboard',
    description: 'Get a custom dashboard with full widget layout.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Dashboard ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_custom_dashboard',
    description: 'Create a custom dashboard.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Dashboard name.' },
        widgets: { type: 'array', items: { type: 'object' }, description: 'Widget layout configuration.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'delete_custom_dashboard',
    description: 'Delete a custom dashboard.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Dashboard ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_custom_dashboard_data',
    description: 'Fetch live data for all widgets on a dashboard.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Dashboard ID.' } },
      required: ['id'],
    },
  },
];

// ── Runbooks ─────────────────────────────────────────────────────────────────

export const runbookTools: Tool[] = [
  {
    name: 'list_runbooks',
    description: 'List org runbooks with optional filters.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID.' },
        category: { type: 'string', description: 'Filter by category.' },
      },
      required: [],
    },
  },
  {
    name: 'get_runbook',
    description: 'Get a runbook with recent executions.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Runbook ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_runbook',
    description: 'Create a runbook with steps and automation triggers.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Runbook name.' },
        description: { type: 'string', description: 'Runbook description.' },
        steps: { type: 'array', items: { type: 'object' }, description: 'Steps with instructions and commands.' },
        serviceId: { type: 'string', description: 'Associated service ID.' },
      },
      required: ['name', 'steps'],
    },
  },
  {
    name: 'execute_runbook',
    description: 'Start a runbook execution.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Runbook ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'delete_runbook',
    description: 'Delete a runbook.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Runbook ID.' } },
      required: ['id'],
    },
  },
];

// ── Event Bus ────────────────────────────────────────────────────────────────

export const eventBusTools: Tool[] = [
  {
    name: 'list_event_bus_topics',
    description: 'List event bus topics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_event_bus_topic',
    description: 'Create an event bus topic.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'Topic name.' } },
      required: ['name'],
    },
  },
  {
    name: 'delete_event_bus_topic',
    description: 'Delete an event bus topic.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'Topic name.' } },
      required: ['name'],
    },
  },
  {
    name: 'publish_event',
    description: 'Publish a message to an event bus topic.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Topic name.' },
        payload: { type: 'object', description: 'Message payload.' },
      },
      required: ['topic', 'payload'],
    },
  },
  {
    name: 'get_consumer_group_lag',
    description: 'Get consumer group message lag.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'Consumer group name.' } },
      required: ['name'],
    },
  },
];

// ── Teams Integration ────────────────────────────────────────────────────────

export const teamsIntegrationTools: Tool[] = [
  {
    name: 'get_teams_status',
    description: 'Get Microsoft Teams integration status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'connect_teams',
    description: 'Connect Microsoft Teams via incoming webhook URL.',
    inputSchema: {
      type: 'object',
      properties: { webhookUrl: { type: 'string', description: 'Teams incoming webhook URL.' } },
      required: ['webhookUrl'],
    },
  },
  {
    name: 'disconnect_teams',
    description: 'Disconnect Microsoft Teams integration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'test_teams_notification',
    description: 'Send a test notification to Teams.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
