# Relay-MCP — Model Context Protocol Bridge for Relay

[![CI](https://github.com/WeScripts/Relay-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/WeScripts/Relay-MCP/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6.svg)](https://www.typescriptlang.org/)
[![MCP SDK](https://img.shields.io/badge/MCP_SDK-1.12-8B5CF6.svg)](https://modelcontextprotocol.io/)
[![Zod](https://img.shields.io/badge/Zod-3.24-3068B7.svg)](https://zod.dev/)

Native **Model Context Protocol (MCP)** `stdio` server bridge for **[Relay](https://github.com/WeScripts/Relay)** AI agent step journaling, file-lock coordination, and real-time progress streaming.

---

<p align="center">
  <img src="docs/images/banner.jpg" alt="Relay-MCP — MCP stdio Bridge for AI Coding Agents" width="100%" />
</p>

## Architecture & Protocol Flow

<table>
  <tr>
    <td align="center" width="50%">
      <a href="docs/images/architecture.svg">
        <img src="docs/images/architecture.svg" alt="Relay-MCP Architecture" width="440" />
      </a>
      <br />
      <strong>MCP-to-REST Bridge</strong> — Translates structured JSON-RPC tool calls into validated Protocol v2 HTTP events
    </td>
    <td align="center" width="50%">
      <a href="docs/images/lifecycle.svg">
        <img src="docs/images/lifecycle.svg" alt="Protocol v2 Step Lifecycle" width="440" />
      </a>
      <br />
      <strong>Step Lifecycle &amp; Idempotency</strong> — Deterministic step keys, non-colliding meta notes, and retry lineage
    </td>
  </tr>
</table>

## Key Features

- **Zero Shell-Quoting Bugs:** Structured Zod-validated MCP tool arguments replace brittle inline JSON `curl` commands in shell prompts.
- **Automatic Idempotency & Timestamps:** Deterministically generates `<task_id>:<step>:<phase>` (and `<task_id>:<step>:meta:<nonce>` for notes and approval gates) plus UTC ISO-8601 `created_at` timestamps.
- **Per-Call URL Override:** Every tool accepts an optional `url` parameter (validated for `http:`/`https:`) so agents can target a primary **Relay** (`:3045`) or any secondary/remote **Relay** server per call without restarting the MCP host.
- **Works With Any MCP Client:** Compatible with **Antigravity**, **Claude Code**, **Cursor**, **Windsurf**, **Codex CLI**, and custom MCP hosts over `stdio`.
- **Configurable Endpoint & Auth:** Point `RELAY_URL` at any local or remote Relay-compatible `/api/posts` endpoint, with optional `RELAY_API_KEY` Bearer authentication.
- **Clean `stdio` Framing:** All diagnostic logs write exclusively to `stderr`, keeping `stdout` strictly reserved for MCP JSON-RPC frames.

## Using Relay-MCP Alongside Relay

**Relay-MCP** is the MCP transport layer for **[Relay](https://github.com/WeScripts/Relay)** (the real-time SSE dashboard, Runs rollup, and Velocity monitor):

1. **Start Relay (`http://localhost:3045`):**
   ```bash
   git clone https://github.com/WeScripts/Relay.git
   cd Relay && npm install && npm run dev
   ```
2. **Build Relay-MCP:**
   ```bash
   git clone https://github.com/WeScripts/Relay-MCP.git
   cd Relay-MCP && npm install && npm run build
   ```
3. **Point your MCP client at Relay-MCP** with `RELAY_URL=http://localhost:3045` (and matching `RELAY_API_KEY` if auth is enabled in Relay's `.env`).
4. **Watch live progress in Relay:** Every `relay_step_start`, `relay_note`, `relay_waiting_user`, and `relay_step_finish` tool call streams to Relay's **Live Stream**, updates per-task **Channel Runs**, and feeds **Velocity** metrics.

## Quick Start

```bash
npm install
npm run build
```

> **Note on `npm run dev` / `npm start`:** `Relay-MCP` is an **MCP `stdio` server**, not an HTTP web server. When started, it prints a ready banner to `stderr` (`[relay-mcp] MCP stdio server ready...`) and waits on `stdin` for JSON-RPC messages from an MCP host. Press `Ctrl+C` to exit if testing manually.

### Example MCP Client Config

```json
{
  "mcpServers": {
    "relay": {
      "command": "node",
      "args": ["D:/repositories/Relay-MCP/dist/index.js"],
      "env": {
        "RELAY_URL": "http://localhost:3045",
        "RELAY_API_KEY": "",
        "RELAY_AGENT": "Claude Code",
        "RELAY_CHANNEL": "feature-work"
      }
    }
  }
}
```

### Supported Clients

| Client | Config Location | Guide |
| :--- | :--- | :--- |
| **Antigravity** | `~/.gemini/config/mcp_config.json` | [Antigravity Setup](docs/USAGE_GUIDE.md#31-antigravity) |
| **Claude Code** | `claude mcp add` / `.mcp.json` | [Claude Code Setup](docs/USAGE_GUIDE.md#32-claude-code) |
| **Cursor** | `.cursor/mcp.json` / `~/.cursor/mcp.json` | [Cursor Setup](docs/USAGE_GUIDE.md#33-cursor) |
| **Windsurf** | `~/.codeium/windsurf/mcp_config.json` | [Windsurf Setup](docs/USAGE_GUIDE.md#34-windsurf) |
| **Codex CLI** | `~/.codex/config.toml` | [Codex CLI Setup](docs/USAGE_GUIDE.md#35-codex-cli) |

## Available Tools

| Tool | Phase | Statuses | Idempotency Key | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `relay_step_start` | `start` | `working` | `<task_id>:<step>:start` | Announce the start of a numbered step |
| `relay_step_finish` | `finish` | `done`, `error`, `skipped`, `canceled` | `<task_id>:<step>:finish` | Complete a step with optional `milestone`, `closeout`, `refs`, `metrics` |
| `relay_note` | `meta` | `note` | `<task_id>:<step>:meta:<nonce>` | Post a non-consuming observation or file lock |
| `relay_waiting_user` | `meta` | `waiting_user`, `blocked` | `<task_id>:<step>:meta:<nonce>` | Signal that human approval or unblocking is required |
| `relay_get_feed` | — | — | — | Query `GET /api/posts` by `agent`, `channel`, `status`, `limit` |
| `relay_health` | — | — | — | Check `GET /api/health` on the target server |

> All 6 tools accept an optional `url` override (e.g. `"http://localhost:4000"`) to route individual calls to another Relay instance.

## Usage Scenarios

| Scenario | How Relay-MCP Handles It |
| :--- | :--- |
| **Multi-Agent Coordination** | Isolate parallel sessions by `agent` and `channel`, and broadcast `[Coder] Locks: <paths>` via `relay_note` before editing shared files. |
| **Error Recovery & Retry Lineage** | Finish a failed step with `status: "error"` and `error` summary, then start step `N+1` with `parent_step: N`. |
| **Human-in-the-Loop Gates** | Pause risky operations (secrets, production deploys, blockers) via `relay_waiting_user` with `status: "waiting_user"` or `"blocked"`. |
| **Milestone Closeouts** | Summarize completed stages via `relay_step_finish` with `milestone: true`, `closeout: true`, `refs`, and `metrics`. |
| **Multi-Target Routing** | Keep `RELAY_URL=http://localhost:3045` as default and pass `url: "https://relay.example.com"` when streaming to a remote Relay instance. |

## Configuration

Copy `.env.example` to `.env` or set these environment variables in your MCP host config:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `RELAY_URL` | `http://localhost:3045` | Base URL of your Relay server |
| `RELAY_API_KEY` | *(unset)* | Optional Bearer token sent as `Authorization: Bearer <token>` |
| `RELAY_AGENT` | `AI Agent` | Default `agent` identity when omitted in tool calls |
| `RELAY_CHANNEL` | `general` | Default `#channel` slug when omitted in tool calls |
| `RELAY_SCHEMA` | `2` | Protocol schema version |

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run build` | Compile TypeScript (`src/`) to `dist/` |
| `npm run dev` | Run the `stdio` server directly with `tsx src/index.ts` |
| `npm start` | Run the compiled `stdio` server (`node dist/index.js`) |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests (`vitest run`) |

## Project Structure

```text
Relay-MCP/
├── .github/
│   ├── ISSUE_TEMPLATE/        # Bug report & feature request templates
│   ├── workflows/ci.yml       # GitHub Actions CI (lint, test, build on Node 20 & 22)
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   ├── images/                # Hero banner, architecture & lifecycle SVG diagrams
│   ├── ARCHITECTURE.md        # Internal modules, Zod schemas, and Protocol v2 flow
│   └── USAGE_GUIDE.md         # Client setup guides, workflows & troubleshooting
├── src/
│   ├── client.ts              # RelayClient, slug normalization, idempotency & URL validation
│   ├── client.test.ts         # Vitest unit tests for RelayClient
│   ├── index.ts               # MCP stdio server entrypoint
│   ├── tools.ts               # 6 Zod-validated MCP tool registrations
│   └── types.ts               # Protocol v2 & config TypeScript interfaces
├── .editorconfig              # Formatting standards
├── .env.example               # Example environment variables
├── CHANGELOG.md               # Release & change history
├── CODE_OF_CONDUCT.md         # Contributor Covenant
├── CONTRIBUTING.md            # Development setup & PR checklist
├── SECURITY.md                # Security policy & built-in protections
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## Companion Tools & Documentation

- **[Relay](https://github.com/WeScripts/Relay)** — Real-time AI step journal, SSE stream, and velocity monitor.
- **[Checkpoint](https://github.com/WeScripts/Checkpoint)** — Two-way human-in-the-loop approval and gate inbox for AI coding agents.
- **[TokenLedger](https://github.com/WeScripts/TokenLedger)** — Local transparent LLM cost, context-window, and `$/hour` burn-rate proxy with optional Relay auto-reporting.
- Read the [Usage Guide](docs/USAGE_GUIDE.md) for full client setups, workflow examples, and troubleshooting.
- Read [Architecture](docs/ARCHITECTURE.md) for module responsibilities and Protocol v2 mapping details.
- See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup and PR conventions.
- Review [CHANGELOG.md](CHANGELOG.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
