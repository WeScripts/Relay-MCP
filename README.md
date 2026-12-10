# relay-mcp

Native **Model Context Protocol (MCP)** server bridge for **Relay** AI agent step journaling and real-time progress streaming.

Instead of asking AI coding agents to construct `curl` commands in shell, `relay-mcp` exposes native MCP tools (`relay_step_start`, `relay_step_finish`, `relay_note`, `relay_waiting_user`, `relay_get_feed`, `relay_health`) that forward structured, idempotent events straight to `POST /api/posts`.

## Features

- **Zero Shell-Quoting Bugs:** Structured Zod-validated tool arguments replace brittle inline JSON `curl` commands.
- **Automatic Idempotency & Timestamps:** Automatically generates `<task_id>:<step>:<phase>` (and `<task_id>:<step>:meta:<nonce>` for notes/gates) plus UTC ISO-8601 `created_at` timestamps.
- **Works With Any MCP Client:** Compatible with Claude Code, Cursor, Windsurf, Antigravity, and custom MCP hosts over `stdio`.
- **Configurable Endpoint & Auth:** Point `RELAY_URL` at any local or remote Relay-compatible `/api/posts` endpoint, with optional `RELAY_API_KEY` Bearer authentication.

## Installation & Build

```bash
npm install
npm run build
```

> **Note on `npm run dev` / `npm start`:** `relay-mcp` is an **MCP `stdio` server**, not an HTTP web server. When you run `npm run dev`, it connects to `stdin`/`stdout` and waits for JSON-RPC messages from an MCP host (such as Claude Code, Cursor, Windsurf, or Antigravity). It will print a status line to `stderr` and stay open until the MCP client disconnects or you press `Ctrl+C`.

## Configuration

| Environment Variable | Default | Description |
| :--- | :--- | :--- |
| `RELAY_URL` | `http://localhost:3045` | Base URL of your Relay server |
| `RELAY_API_KEY` | *(empty)* | Optional Bearer token for authenticated servers |
| `RELAY_AGENT` | `AI Agent` | Default agent identity (e.g., `Claude Code`, `Cursor`) |
| `RELAY_CHANNEL` | `general` | Default `#channel` slug |
| `RELAY_SCHEMA` | `2` | Payload schema version |

### Example MCP Client Config

```json
{
  "mcpServers": {
    "relay": {
      "command": "node",
      "args": ["D:/repositories/Relay-MCP/dist/index.js"],
      "env": {
        "RELAY_URL": "http://localhost:3045",
        "RELAY_AGENT": "Claude Code",
        "RELAY_CHANNEL": "feature-work"
      }
    }
  }
}
```

## Available Tools

- **`relay_step_start`** — Announce the start of a numbered step (`phase: "start"`, `status: "working"`).
- **`relay_step_finish`** — Complete a numbered step (`phase: "finish"`, `status: "done" | "error" | "skipped" | "canceled"`, optional `milestone`, `closeout`, `refs`, `metrics`).
- **`relay_note`** — Post a non-consuming meta note (`phase: "meta"`, `status: "note"`).
- **`relay_waiting_user`** — Signal that the agent is blocked or waiting for human approval (`status: "waiting_user" | "blocked"`).
- **`relay_get_feed`** — Query recent posts from `GET /api/posts` filtered by `agent`, `channel`, or `status`.
- **`relay_health`** — Check server connectivity via `GET /api/health`.

## Verification

```bash
npm run lint
npm test
npm run build
```
