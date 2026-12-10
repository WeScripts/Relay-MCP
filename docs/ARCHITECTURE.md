# Relay-MCP Architecture

This document describes the internal architecture, protocol mapping, validation rules, and transport design of **Relay-MCP**.

---

## 1. High-Level Data Flow

```text
┌─────────────────────────────────────────────────────────────┐
│  AI Coding Agent Host                                       │
│  (Antigravity · Claude Code · Cursor · Windsurf · Codex)    │
└──────────────────────────┬──────────────────────────────────┘
                           │ MCP JSON-RPC over stdin / stdout
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Relay-MCP (src/index.ts)                                   │
│  ├── McpServer (@modelcontextprotocol/sdk)                  │
│  ├── registerRelayTools() (src/tools.ts + Zod schemas)      │
│  └── RelayClient (src/client.ts)                            │
│       ├── Slug normalization (channel, task_id)               │
│       ├── UTC ISO-8601 timestamping                         │
│       ├── Deterministic idempotency_key generation          │
│       └── Per-call base URL override (resolveBaseUrl)       │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP REST (fetch)
                           │ POST /api/posts
                           │ GET  /api/posts
                           │ GET  /api/health
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Relay (:3045) or Remote Relay (:4000)                      │
│  ├── Persistence (JSON / SQLite)                            │
│  ├── Secret Redaction & Idempotency Deduplication           │
│  └── Live SSE Stream (/api/stream) & Dashboard UI           │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Module Breakdown

| File | Responsibility |
| :--- | :--- |
| `src/index.ts` | Bootstraps `RelayClient` from environment variables (`RELAY_URL`, `RELAY_API_KEY`, `RELAY_AGENT`, `RELAY_CHANNEL`, `RELAY_SCHEMA`), registers all 6 tools on `McpServer`, and connects `StdioServerTransport`. |
| `src/tools.ts` | Registers the 6 MCP tools (`relay_step_start`, `relay_step_finish`, `relay_note`, `relay_waiting_user`, `relay_get_feed`, `relay_health`) with `zod` input validation and uniform JSON/error formatting. |
| `src/client.ts` | Implements `RelayClient`: slug normalization, payload construction, deterministic `idempotency_key` generation, strict `url` override validation (`http:`/`https:`), and HTTP requests with optional Bearer auth. |
| `src/types.ts` | Shared TypeScript interfaces for Protocol v2 payloads (`RelayPostPayload`, `StepPhase`, `StepStatus`, `StepRefs`, `StepMetrics`, `RelayConfig`). |
| `src/client.test.ts` | Vitest unit tests covering payload normalization, idempotency key defaults, per-call `url` overrides, and protocol validation errors. |

---

## 3. Protocol v2 Step Lifecycle & Idempotency

Every tool call maps deterministically to a Protocol v2 payload:

```text
  relay_step_start (step: N)
    ├── phase: "start", status: "working"
    └── idempotency_key: "<task_id>:<N>:start"
           │
           ├──► relay_note (step: N)
           │      ├── phase: "meta", status: "note"
           │      └── idempotency_key: "<task_id>:<N>:meta:<nonce>"
           │
           ├──► relay_waiting_user (step: N)
           │      ├── phase: "meta", status: "waiting_user" | "blocked"
           │      └── idempotency_key: "<task_id>:<N>:meta:<nonce>"
           │
           └──► relay_step_finish (step: N)
                  ├── phase: "finish", status: "done" | "error" | "skipped" | "canceled"
                  ├── idempotency_key: "<task_id>:<N>:finish"
                  └── optional milestone: true, closeout: true, refs, metrics
```

### Key Guarantees
1. **Non-colliding meta events:** `relay_note` and `relay_waiting_user` use `phase: "meta"` and append a short random UUID nonce (`crypto.randomUUID().slice(0, 8)`) so they never collide with `start` or `finish` idempotency keys.
2. **Slug normalization:** `normalizeSlug()` lowercases `channel` and `task_id`, replaces invalid characters with `-`, trims leading/trailing hyphens, and falls back to the configured default channel.
3. **Per-call `url` override:** `RelayClient.resolveBaseUrl(url)` allows targeting a secondary or remote Relay server (e.g., `http://localhost:4000`) on any individual tool call while defaulting to `RELAY_URL` (`http://localhost:3045`). Non-`http:`/`https:` schemes are rejected.
4. **Clean `stdio` framing:** All startup and diagnostic logs go to `stderr` so `stdout` remains exclusively reserved for MCP JSON-RPC messages.
