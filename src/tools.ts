import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RelayClient } from './client.js';

const refsSchema = z
  .object({
    branch: z.string().optional(),
    commit: z.string().optional(),
  })
  .passthrough()
  .optional();

const metricsSchema = z
  .object({
    duration_ms: z.number().nonnegative().optional(),
    model: z.string().optional(),
    tokens: z.number().nonnegative().optional(),
    files_touched: z.number().nonnegative().optional(),
  })
  .optional();

const urlSchema = z
  .string()
  .url()
  .optional()
  .describe(
    'Optional Relay/Dispatch server URL override (e.g. "http://localhost:3040"). Defaults to RELAY_URL (http://localhost:3045).'
  );

function formatResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

function formatError(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

export function registerRelayTools(server: McpServer, client: RelayClient): void {
  server.tool(
    'relay_step_start',
    'Announce the start of a numbered agent step (phase: "start", status: "working") to the Relay stream.',
    {
      task_id: z.string().optional().describe('Short task slug (defaults to channel)'),
      agent: z.string().optional().describe('Agent identity (e.g. "Claude Code", "Cursor", "Antigravity")'),
      channel: z.string().optional().describe('Task channel slug (e.g. "auth-refactor")'),
      role: z.string().default('coder').describe('Active role: planner, coder, tester, reviewer, deployer, docs, ops'),
      step: z.number().int().min(1).describe('1-based step number'),
      parent_step: z.number().int().nullable().optional().describe('Failed step number if this step is a retry'),
      text: z.string().min(1).describe('Concise step description (recommend leading with [<Role>])'),
      refs: refsSchema,
      metrics: metricsSchema,
      idempotency_key: z.string().optional(),
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.postStep({
          ...args,
          phase: 'start',
          status: 'working',
          milestone: false,
          closeout: false,
        });
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'relay_step_finish',
    'Complete a numbered agent step (phase: "finish") with outcome status, optional milestone flag, and refs/metrics.',
    {
      task_id: z.string().optional().describe('Short task slug (defaults to channel)'),
      agent: z.string().optional().describe('Agent identity'),
      channel: z.string().optional().describe('Task channel slug'),
      role: z.string().default('coder').describe('Active role'),
      step: z.number().int().min(1).describe('Matching step number from relay_step_start'),
      parent_step: z.number().int().nullable().optional(),
      status: z.enum(['done', 'error', 'skipped', 'canceled']).default('done'),
      milestone: z.boolean().default(false).describe('Set true for stage/task milestone summaries'),
      closeout: z.boolean().optional().describe('Set true when closing out a task'),
      text: z.string().min(1).describe('Concise completion summary'),
      error: z.string().nullable().optional().describe('Short error detail when status is "error"'),
      refs: refsSchema,
      metrics: metricsSchema,
      idempotency_key: z.string().optional(),
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.postStep({
          ...args,
          phase: 'finish',
        });
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'relay_note',
    'Post a non-consuming meta note (e.g. file locks, observations) without altering step lifecycle.',
    {
      task_id: z.string().optional(),
      agent: z.string().optional(),
      channel: z.string().optional(),
      role: z.string().default('coder'),
      step: z.number().int().min(0).default(1),
      text: z.string().min(1).describe('Note text (e.g. "[Coder] Locks: src/index.ts")'),
      refs: refsSchema,
      idempotency_key: z.string().optional(),
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.postStep({
          ...args,
          phase: 'meta',
          status: 'note',
          milestone: false,
          closeout: false,
        });
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'relay_waiting_user',
    'Signal that the agent is blocked or waiting for human approval/input (phase: "meta").',
    {
      task_id: z.string().optional(),
      agent: z.string().optional(),
      channel: z.string().optional(),
      role: z.string().default('coder'),
      step: z.number().int().min(0).default(1),
      status: z.enum(['waiting_user', 'blocked']).default('waiting_user'),
      text: z.string().min(1).describe('Clear prompt or blocker explanation for the user'),
      error: z.string().nullable().optional(),
      refs: refsSchema,
      idempotency_key: z.string().optional(),
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.postStep({
          ...args,
          phase: 'meta',
          milestone: false,
          closeout: false,
        });
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'relay_get_feed',
    'Fetch recent step journal entries from the Relay feed, optionally filtered by agent, channel, or status.',
    {
      agent: z.string().optional(),
      channel: z.string().optional(),
      status: z.string().optional(),
      limit: z.number().int().min(1).max(100).default(20),
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.getPosts(args);
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'relay_health',
    'Check connectivity and status of the configured Relay server.',
    {
      url: urlSchema,
    },
    async (args) => {
      try {
        const res = await client.health(args.url);
        return formatResult(res);
      } catch (err) {
        return formatError(err);
      }
    }
  );
}
