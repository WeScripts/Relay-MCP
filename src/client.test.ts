import { describe, expect, it, vi } from 'vitest';
import { RelayClient, normalizeSlug } from './client.js';

describe('RelayClient', () => {
  it('normalizes slugs cleanly', () => {
    expect(normalizeSlug('  Auth Refactor! ', 'general')).toBe('auth-refactor');
    expect(normalizeSlug('', 'general')).toBe('general');
  });

  it('builds idempotent start and finish payloads and sends Bearer auth', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ post: { id: '1' }, deduplicated: false }),
    }) as unknown as typeof fetch;

    const client = new RelayClient(
      {
        baseUrl: 'http://localhost:3045/',
        apiKey: 'secret-key',
        defaultAgent: 'Claude Code',
        defaultChannel: 'demo',
        schemaVersion: 2,
      },
      fetchMock
    );

    await client.postStep({
      task_id: 'feat-auth',
      role: 'coder',
      step: 2,
      phase: 'finish',
      status: 'done',
      milestone: true,
      text: '[Coder] Finished session middleware.',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('http://localhost:3045/api/posts');
    expect(init.headers.Authorization).toBe('Bearer secret-key');

    const sent = JSON.parse(init.body as string);
    expect(sent.idempotency_key).toBe('feat-auth:2:finish');
    expect(sent.closeout).toBe(true);
    expect(sent.agent).toBe('Claude Code');
  });

  it('generates unique meta idempotency keys and queries GET /api/posts', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ posts: [], total: 0 }),
    }) as unknown as typeof fetch;

    const client = new RelayClient(
      {
        baseUrl: 'http://localhost:3045',
        defaultAgent: 'Cursor',
        defaultChannel: 'ui',
        schemaVersion: 2,
      },
      fetchMock
    );

    const p1 = client.buildPayload({ phase: 'meta', status: 'note', step: 3, text: 'Locking file' });
    const p2 = client.buildPayload({ phase: 'meta', status: 'note', step: 3, text: 'Locking file' });
    expect(p1.idempotency_key).toMatch(/^ui:3:meta:/);
    expect(p1.idempotency_key).not.toBe(p2.idempotency_key);

    await client.getPosts({ channel: 'ui', limit: 10 });
    const [url] = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('http://localhost:3045/api/posts?channel=ui&limit=10');
  });

  it('supports per-call url overrides and rejects invalid URLs', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    }) as unknown as typeof fetch;

    const client = new RelayClient(
      {
        baseUrl: 'http://localhost:3045',
        defaultAgent: 'Antigravity',
        defaultChannel: 'general',
        schemaVersion: 2,
      },
      fetchMock
    );

    await client.postStep({
      phase: 'start',
      status: 'working',
      step: 1,
      text: '[Coder] Testing override',
      url: 'http://localhost:3040/',
    });
    await client.getPosts({ limit: 5, url: 'http://localhost:3040' });
    await client.health('http://localhost:3040');

    const calls = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][0]).toBe('http://localhost:3040/api/posts');
    expect(calls[1][0]).toBe('http://localhost:3040/api/posts?limit=5');
    expect(calls[2][0]).toBe('http://localhost:3040/api/health');

    await expect(client.health('ftp://localhost:3040')).rejects.toThrow('Unsupported Relay URL protocol');
    await expect(client.health('not-a-url')).rejects.toThrow('Invalid Relay URL');
  });
});
