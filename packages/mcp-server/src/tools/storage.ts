import type { Tool } from '@modelcontextprotocol/sdk/types.js';

const bucketId = { type: 'string', description: 'Bucket ID (from list_storage_buckets)' };
const key = { type: 'string', description: 'Object key, e.g. "images/logo.png"' };

export const objectStorageTools: Tool[] = [
  {
    name: 'list_storage_providers',
    description: 'List object-storage backends (Cloudflare R2, Backblaze B2, Filebase IPFS, Pinata, Wasabi, Storj, S3, DigitalOcean Spaces, MinIO) with list prices per GB-month, and whether AW3-managed storage (billed from compute credits) is available for each.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_storage_usage',
    description: 'Storage footprint and monthly cost per connection, with the cost of the same data on Amazon S3 for comparison.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_storage_connections',
    description: 'List the organization\'s storage connections (AW3-managed or its own provider accounts). Secrets are never returned.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_storage_connection',
    description: 'Connect a storage backend. mode "aw3_managed" uses AW3\'s own R2/B2/Filebase/Pinata account and bills per GB-month from compute credits (no keys needed). mode "customer_owned" stores the org\'s own keys (verified first) and the provider bills the org directly.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['r2', 'b2', 'filebase', 'pinata', 'wasabi', 'storj', 's3', 'do-spaces', 'minio'] },
        mode: { type: 'string', enum: ['aw3_managed', 'customer_owned'], description: 'Default customer_owned' },
        displayName: { type: 'string' },
        credentials: { type: 'object', description: 'customer_owned only. S3-compatible: { accessKeyId, secretAccessKey }. Pinata: { jwt }.' },
        config: { type: 'object', description: 'customer_owned only. { accountId } for R2, { region } for B2/Wasabi/Spaces/S3, { endpoint } for MinIO, optional { gatewayUrl } for Filebase/Pinata.' },
      },
      required: ['provider'],
    },
  },
  {
    name: 'delete_storage_connection',
    description: 'Remove a storage connection that no bucket uses.',
    inputSchema: { type: 'object', properties: { connectionId: { type: 'string' } }, required: ['connectionId'] },
  },
  {
    name: 'list_storage_buckets',
    description: 'List object-storage buckets with size, object count and replication / IPFS / tiering policy.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_storage_bucket',
    description: 'Create a bucket on a storage connection. Optionally replicate every object to other connections, pin every object to IPFS through a Pinata connection, and move objects not downloaded for coldAfterDays to a cheaper cold connection (e.g. R2 → B2).',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Lowercase letters, digits and hyphens, 3–63 chars' },
        connectionId: { type: 'string', description: 'Connection that holds the objects' },
        providerBucket: { type: 'string', description: 'customer_owned only: attach to an existing bucket with this name' },
        replicaConnectionIds: { type: 'array', items: { type: 'string' } },
        ipfsPinConnectionId: { type: 'string', description: 'Pinata connection to pin every object to IPFS' },
        coldConnectionId: { type: 'string' },
        coldAfterDays: { type: 'number' },
      },
      required: ['name', 'connectionId'],
    },
  },
  {
    name: 'delete_storage_bucket',
    description: 'Delete a bucket. With force=true its objects are deleted from every provider first; this cannot be undone.',
    inputSchema: { type: 'object', properties: { bucketId, force: { type: 'boolean' } }, required: ['bucketId'] },
  },
  {
    name: 'list_storage_objects',
    description: 'List objects in a bucket, with IPFS CIDs and gateway URLs where pinned.',
    inputSchema: {
      type: 'object',
      properties: { bucketId, prefix: { type: 'string' }, cursor: { type: 'string' }, limit: { type: 'number' } },
      required: ['bucketId'],
    },
  },
  {
    name: 'start_storage_upload',
    description: 'Start an upload of up to 5 TB straight to the provider. Returns uploadId, partSize, partCount and presigned URLs for the first parts. PUT bytes [(n-1)*partSize, n*partSize) to part n\'s URL and keep each response\'s ETag header, then call complete_storage_upload. URLs stop working once the upload completes or is aborted.',
    inputSchema: {
      type: 'object',
      properties: { bucketId, key, sizeBytes: { type: 'number', description: 'Exact file size in bytes' }, contentType: { type: 'string' } },
      required: ['bucketId', 'key', 'sizeBytes'],
    },
  },
  {
    name: 'get_storage_upload_part_urls',
    description: 'Presigned URLs for more parts of an upload started with start_storage_upload (up to 100 per call).',
    inputSchema: {
      type: 'object',
      properties: { bucketId, uploadId: { type: 'string' }, partNumbers: { type: 'array', items: { type: 'number' } } },
      required: ['bucketId', 'uploadId', 'partNumbers'],
    },
  },
  {
    name: 'complete_storage_upload',
    description: 'Assemble an upload from its parts and record the object (starts replication / IPFS pinning).',
    inputSchema: {
      type: 'object',
      properties: {
        bucketId,
        uploadId: { type: 'string' },
        parts: { type: 'array', items: { type: 'object', properties: { partNumber: { type: 'number' }, etag: { type: 'string' } }, required: ['partNumber', 'etag'] } },
      },
      required: ['bucketId', 'uploadId', 'parts'],
    },
  },
  {
    name: 'abort_storage_upload',
    description: 'Abort an unfinished upload and discard its parts.',
    inputSchema: { type: 'object', properties: { bucketId, uploadId: { type: 'string' } }, required: ['bucketId', 'uploadId'] },
  },
  {
    name: 'put_storage_object',
    description: 'Upload a small file (a few MB) through the API as base64. Use start_storage_upload for anything larger.',
    inputSchema: {
      type: 'object',
      properties: { bucketId, key, data: { type: 'string', description: 'Base64-encoded file contents' }, contentType: { type: 'string' } },
      required: ['bucketId', 'key', 'data'],
    },
  },
  {
    name: 'get_storage_download_url',
    description: 'Get a short-lived presigned download URL for an object (works for hot and cold tiers), plus its IPFS gateway URL if pinned. On AW3-managed storage each link is billed as one download.',
    inputSchema: { type: 'object', properties: { bucketId, key }, required: ['bucketId', 'key'] },
  },
  {
    name: 'delete_storage_object',
    description: 'Delete an object from its bucket, every replica and IPFS pin.',
    inputSchema: { type: 'object', properties: { bucketId, key }, required: ['bucketId', 'key'] },
  },
];
