import type { HandlerMap, RequiredArgsMap } from './types.js';

const q = (key: unknown) => encodeURIComponent(String(key));

export const handlers: HandlerMap = {
  list_storage_providers: ({ api }) => api.get('/storage/providers'),
  get_storage_usage: ({ api }) => api.get('/storage/usage'),
  list_storage_connections: ({ api }) => api.get('/storage/connections'),
  create_storage_connection: ({ api }, args) =>
    api.post('/storage/connections', {
      provider: args.provider,
      mode: args.mode,
      displayName: args.displayName,
      credentials: args.credentials,
      config: args.config,
    }),
  delete_storage_connection: ({ api }, args) => api.delete(`/storage/connections/${args.connectionId}`),
  list_storage_buckets: ({ api }) => api.get('/storage/buckets'),
  create_storage_bucket: ({ api }, args) =>
    api.post('/storage/buckets', {
      name: args.name,
      connectionId: args.connectionId,
      providerBucket: args.providerBucket,
      replicaConnectionIds: args.replicaConnectionIds,
      ipfsPinConnectionId: args.ipfsPinConnectionId,
      coldConnectionId: args.coldConnectionId,
      coldAfterDays: args.coldAfterDays,
    }),
  delete_storage_bucket: ({ api }, args) =>
    api.delete(`/storage/buckets/${args.bucketId}${args.force ? '?force=true' : ''}`),
  list_storage_objects: ({ api }, args) =>
    api.get(`/storage/buckets/${args.bucketId}/objects`, { prefix: args.prefix, cursor: args.cursor, limit: args.limit }),
  start_storage_upload: ({ api }, args) =>
    api.post(`/storage/buckets/${args.bucketId}/uploads`, { key: args.key, contentType: args.contentType, sizeBytes: args.sizeBytes }),
  get_storage_upload_part_urls: ({ api }, args) =>
    api.post(`/storage/buckets/${args.bucketId}/uploads/${args.uploadId}/parts`, { partNumbers: args.partNumbers }),
  complete_storage_upload: ({ api }, args) =>
    api.post(`/storage/buckets/${args.bucketId}/uploads/${args.uploadId}/complete`, { parts: args.parts }),
  abort_storage_upload: ({ api }, args) =>
    api.delete(`/storage/buckets/${args.bucketId}/uploads/${args.uploadId}`),
  put_storage_object: ({ api }, args) =>
    api.post(`/storage/buckets/${args.bucketId}/objects`, { key: args.key, data: args.data, contentType: args.contentType }),
  get_storage_download_url: ({ api }, args) =>
    api.get(`/storage/buckets/${args.bucketId}/objects/download?key=${q(args.key)}`),
  delete_storage_object: ({ api }, args) =>
    api.delete(`/storage/buckets/${args.bucketId}/objects?key=${q(args.key)}`),
};

export const requiredArgs: RequiredArgsMap = {
  list_storage_providers: [],
  get_storage_usage: [],
  list_storage_connections: [],
  create_storage_connection: ['provider'],
  delete_storage_connection: ['connectionId'],
  list_storage_buckets: [],
  create_storage_bucket: ['name', 'connectionId'],
  delete_storage_bucket: ['bucketId'],
  list_storage_objects: ['bucketId'],
  start_storage_upload: ['bucketId', 'key', 'sizeBytes'],
  get_storage_upload_part_urls: ['bucketId', 'uploadId', 'partNumbers'],
  complete_storage_upload: ['bucketId', 'uploadId', 'parts'],
  abort_storage_upload: ['bucketId', 'uploadId'],
  put_storage_object: ['bucketId', 'key', 'data'],
  get_storage_download_url: ['bucketId', 'key'],
  delete_storage_object: ['bucketId', 'key'],
};
