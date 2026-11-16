import type { AW3Client } from '@aw3/sdk';
import type { AW3Api } from '../api.js';

export type Args = Record<string, unknown>;
export type Ctx = { sdk: AW3Client; api: AW3Api };
export type ToolHandler = (ctx: Ctx, args: Args) => Promise<unknown>;
export type HandlerMap = Record<string, ToolHandler>;
export type RequiredArgsMap = Record<string, string[]>;
