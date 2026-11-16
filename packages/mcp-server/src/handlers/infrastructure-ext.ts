import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {

  // ── Virtual Machines ───────────────────────────────────────────────────

  list_vms: ({ api }) =>
    api.get('/vms'),

  get_vm: ({ api }, a) =>
    api.get(`/vms/${a.id}`),

  spawn_vm: ({ api }, a) =>
    api.post('/vms', { name: a.name, provider: a.provider, region: a.region, size: a.size, image: a.image }),

  start_vm: ({ api }, a) =>
    api.post(`/vms/${a.id}/start`),

  stop_vm: ({ api }, a) =>
    api.post(`/vms/${a.id}/stop`),

  restart_vm: ({ api }, a) =>
    api.post(`/vms/${a.id}/restart`),

  terminate_vm: ({ api }, a) =>
    api.delete(`/vms/${a.id}`),

  // ── Disaster Recovery ──────────────────────────────────────────────────

  get_dr_config: ({ api }) =>
    api.get('/dr/config'),

  update_dr_config: ({ api }, a) =>
    api.put('/dr/config', { primaryRegion: a.primaryRegion, failoverRegion: a.failoverRegion, autoFailover: a.autoFailover }),

  list_dr_backups: ({ api }) =>
    api.get('/dr/backups'),

  create_dr_backup: ({ api }, a) =>
    api.post('/dr/backups', { serviceId: a.serviceId, schedule: a.schedule, retentionDays: a.retentionDays }),

  trigger_dr_backup: ({ api }, a) =>
    api.post(`/dr/backups/${a.id}/run`),

  list_dr_backup_runs: ({ api }) =>
    api.get('/dr/backup-runs'),

  list_dr_drills: ({ api }) =>
    api.get('/dr/drills'),

  create_dr_drill: ({ api }, a) =>
    api.post('/dr/drills', { name: a.name, type: a.type }),

  get_dr_runbook: ({ api }) =>
    api.get('/dr/runbook'),

  get_service_rto_rpo: ({ api }) =>
    api.get('/dr/service-rto-rpo'),

  set_service_rto_rpo: ({ api }, a) =>
    api.put(`/dr/service-rto-rpo/${a.serviceId}`, { rtoMinutes: a.rtoMinutes, rpoMinutes: a.rpoMinutes }),

  // ── Carbon Awareness ───────────────────────────────────────────────────

  get_carbon_intensity: ({ api }) =>
    api.get('/carbon/intensity'),

  get_service_carbon_score: ({ api }, a) =>
    api.get(`/carbon/score/${a.serviceId}`),

  optimize_carbon: ({ api }, a) =>
    api.post(`/carbon/optimize/${a.serviceId}`),

  get_carbon_live_status: ({ api }) =>
    api.get('/carbon/intensity/live-status'),

  get_carbon_history: ({ api }) =>
    api.get('/carbon/history'),

  // ── Egress ─────────────────────────────────────────────────────────────

  get_egress_recommendations: ({ api }) =>
    api.get('/egress/recommendations'),

  apply_egress_recommendation: ({ api }, a) =>
    api.post(`/egress/apply-recommendation/${a.id}`),

  get_egress_config: ({ api }) =>
    api.get('/egress/config'),

  update_egress_config: ({ api }, a) =>
    api.put('/egress/config', { enabled: a.enabled, threshold: a.threshold }),

  // ── Custom Dashboards ──────────────────────────────────────────────────

  list_custom_dashboards: ({ api }) =>
    api.get('/custom-dashboards'),

  get_custom_dashboard: ({ api }, a) =>
    api.get(`/custom-dashboards/${a.id}`),

  create_custom_dashboard: ({ api }, a) =>
    api.post('/custom-dashboards', { name: a.name, widgets: a.widgets }),

  delete_custom_dashboard: ({ api }, a) =>
    api.delete(`/custom-dashboards/${a.id}`),

  get_custom_dashboard_data: ({ api }, a) =>
    api.get(`/custom-dashboards/${a.id}/data`),

  // ── Runbooks ───────────────────────────────────────────────────────────

  list_runbooks: ({ api }, a) =>
    api.get('/runbooks', { serviceId: a.serviceId, category: a.category }),

  get_runbook: ({ api }, a) =>
    api.get(`/runbooks/${a.id}`),

  create_runbook: ({ api }, a) =>
    api.post('/runbooks', { name: a.name, description: a.description, steps: a.steps, serviceId: a.serviceId }),

  execute_runbook: ({ api }, a) =>
    api.post(`/runbooks/${a.id}/execute`),

  delete_runbook: ({ api }, a) =>
    api.delete(`/runbooks/${a.id}`),

  // ── Event Bus ──────────────────────────────────────────────────────────

  list_event_bus_topics: ({ api }) =>
    api.get('/event-bus/topics'),

  create_event_bus_topic: ({ api }, a) =>
    api.post('/event-bus/topics', { name: a.name }),

  delete_event_bus_topic: ({ api }, a) =>
    api.delete(`/event-bus/topics/${a.name}`),

  publish_event: ({ api }, a) =>
    api.post(`/event-bus/topics/${a.topic}/messages`, { payload: a.payload }),

  get_consumer_group_lag: ({ api }, a) =>
    api.get(`/event-bus/consumer-groups/${a.name}/lag`),

  // ── Teams Integration ──────────────────────────────────────────────────

  get_teams_status: ({ api }) =>
    api.get('/integrations/teams'),

  connect_teams: ({ api }, a) =>
    api.post('/integrations/teams/connect', { webhookUrl: a.webhookUrl }),

  disconnect_teams: ({ api }) =>
    api.delete('/integrations/teams'),

  test_teams_notification: ({ api }) =>
    api.post('/integrations/teams/test'),
};

export const requiredArgs: RequiredArgsMap = {
  // VMs
  get_vm: ['id'],
  spawn_vm: ['name', 'provider'],
  start_vm: ['id'],
  stop_vm: ['id'],
  restart_vm: ['id'],
  terminate_vm: ['id'],
  // DR
  create_dr_backup: ['serviceId', 'schedule'],
  trigger_dr_backup: ['id'],
  create_dr_drill: ['name', 'type'],
  set_service_rto_rpo: ['serviceId'],
  // Carbon
  get_service_carbon_score: ['serviceId'],
  optimize_carbon: ['serviceId'],
  // Egress
  apply_egress_recommendation: ['id'],
  // Custom Dashboards
  get_custom_dashboard: ['id'],
  create_custom_dashboard: ['name'],
  delete_custom_dashboard: ['id'],
  get_custom_dashboard_data: ['id'],
  // Runbooks
  get_runbook: ['id'],
  create_runbook: ['name', 'steps'],
  execute_runbook: ['id'],
  delete_runbook: ['id'],
  // Event Bus
  create_event_bus_topic: ['name'],
  delete_event_bus_topic: ['name'],
  publish_event: ['topic', 'payload'],
  get_consumer_group_lag: ['name'],
  // Teams
  connect_teams: ['webhookUrl'],
};
