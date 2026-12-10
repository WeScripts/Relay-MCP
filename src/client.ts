import crypto from 'node:crypto';
import type { RelayConfig, RelayPostPayload, StepMetrics, StepPhase, StepRefs, StepStatus } from './types.js';

export interface BuildPostInput {
  task_id?: string;
  agent?: string;
  channel?: string;
  role?: string;
  step?: number;
  phase: StepPhase;
  parent_step?: number | null;
  status: StepStatus;
  milestone?: boolean;
  closeout?: boolean;
  text: string;
  error?: string | null;
  refs?: StepRefs | null;
  metrics?: StepMetrics;
  idempotency_key?: string;
  url?: string;
}

export function normalizeSlug(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export class RelayClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly defaultAgent: string;
  private readonly defaultChannel: string;
  private readonly schemaVersion: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: RelayConfig, fetchImpl: typeof fetch = fetch) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.apiKey = config.apiKey?.trim() || undefined;
    this.defaultAgent = config.defaultAgent || 'AI Agent';
    this.defaultChannel = normalizeSlug(config.defaultChannel, 'general');
    this.schemaVersion = config.schemaVersion || 2;
    this.fetchImpl = fetchImpl;
  }

  private headers(json = false): Record<string, string> {
    const out: Record<string, string> = {};
    if (json) out['Content-Type'] = 'application/json';
    if (this.apiKey) out['Authorization'] = `Bearer ${this.apiKey}`;
    return out;
  }

  private resolveBaseUrl(url?: string): string {
    const trimmed = url?.trim();
    if (!trimmed) return this.baseUrl;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new Error(`Invalid Relay URL: "${trimmed}"`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Unsupported Relay URL protocol "${parsed.protocol}" (expected http: or https:)`);
    }
    return trimmed.replace(/\/+$/, '');
  }

  buildPayload(input: BuildPostInput): RelayPostPayload {
    const channel = normalizeSlug(input.channel, this.defaultChannel);
    const task_id = normalizeSlug(input.task_id, channel);
    const agent = (input.agent || this.defaultAgent).trim() || this.defaultAgent;
    const role = (input.role || 'coder').trim().toLowerCase();
    const step = Number.isFinite(input.step) ? Math.max(0, Math.floor(Number(input.step))) : 1;
    const milestone = Boolean(input.milestone);
    const closeout =
      input.closeout !== undefined
        ? Boolean(input.closeout)
        : milestone && (input.status === 'done' || input.status === 'blocked' || input.status === 'canceled');

    const defaultKey =
      input.phase === 'meta'
        ? `${task_id}:${step}:meta:${crypto.randomUUID().slice(0, 8)}`
        : `${task_id}:${step}:${input.phase}`;

    const payload: RelayPostPayload = {
      schema: this.schemaVersion,
      task_id,
      agent,
      channel,
      role,
      step,
      phase: input.phase,
      parent_step: input.parent_step ?? null,
      status: input.status,
      milestone,
      closeout,
      text: input.text.trim(),
      error: input.error ?? null,
      refs: input.refs ?? null,
      created_at: new Date().toISOString(),
      idempotency_key: input.idempotency_key?.trim() || defaultKey,
    };

    if (input.metrics && Object.keys(input.metrics).length > 0) {
      payload.metrics = input.metrics;
    }

    return payload;
  }

  async postStep(input: BuildPostInput): Promise<unknown> {
    const payload = this.buildPayload(input);
    const base = this.resolveBaseUrl(input.url);
    const res = await this.fetchImpl(`${base}/api/posts`, {
      method: 'POST',
      headers: this.headers(true),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText);
      throw new Error(`Relay POST /api/posts failed (${res.status}): ${detail}`);
    }

    return res.json();
  }

  async getPosts(query: {
    agent?: string;
    channel?: string;
    status?: string;
    limit?: number;
    url?: string;
  } = {}): Promise<unknown> {
    const params = new URLSearchParams();
    if (query.agent) params.set('agent', query.agent);
    if (query.channel) params.set('channel', query.channel);
    if (query.status) params.set('status', query.status);
    if (query.limit) params.set('limit', String(query.limit));

    const qs = params.toString();
    const base = this.resolveBaseUrl(query.url);
    const url = `${base}/api/posts${qs ? `?${qs}` : ''}`;
    const res = await this.fetchImpl(url, {
      method: 'GET',
      headers: this.headers(false),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText);
      throw new Error(`Relay GET /api/posts failed (${res.status}): ${detail}`);
    }

    return res.json();
  }

  async health(url?: string): Promise<unknown> {
    const base = this.resolveBaseUrl(url);
    const res = await this.fetchImpl(`${base}/api/health`, {
      method: 'GET',
      headers: this.headers(false),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText);
      throw new Error(`Relay GET /api/health failed (${res.status}): ${detail}`);
    }

    return res.json();
  }
}
