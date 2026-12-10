# Relay-MCP Usage Guide

**Relay-MCP** is a Model Context Protocol (MCP) `stdio` server that lets AI coding agents stream structured, idempotent step updates directly to a **Relay** server (`POST /api/posts`) using native MCP tool calls instead of shell `curl` commands.

---

## 1. How It Works

```text
AI Coding Agent (Claude Code / Cursor / Windsurf / Antigravity)
   │  MCP JSON-RPC over stdin/stdout
   ▼
Relay-MCP (node dist/index.js)
   │  HTTP REST (POST /api/posts, GET /api/posts, GET /api/health)
   ▼
Relay Server (http://localhost:3045)
```

> **Why `npm run dev` / `npm start` appears to "pause":**  
> `Relay-MCP` uses MCP's **`stdio` transport**, not an HTTP server. When started, it prints a status line to `stderr` (`[relay-mcp] MCP stdio server ready...`) and waits silently on `stdin` for JSON-RPC messages from an MCP host. Press `Ctrl+C` to exit if testing manually.

---

## 2. Prerequisites & Build

1. Start your **Relay** server (default `http://localhost:3045`).
2. Build `Relay-MCP`:
   ```bash
   npm install
   npm run build
   ```
   This compiles TypeScript into `dist/index.js`.

---

## 3. Connecting to MCP Clients

### Claude Code (CLI)
```bash
claude mcp add relay-mcp -- node D:/repositories/Relay-MCP/dist/index.js
```
Or with custom environment variables in `.mcp.json` / `~/.claude.json`:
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

### Cursor / Windsurf / Antigravity
Add the server entry to your client's `mcpServers` JSON configuration:
```json
{
  "mcpServers": {
    "relay": {
      "command": "node",
      "args": ["D:/repositories/Relay-MCP/dist/index.js"],
      "env": {
        "RELAY_URL": "http://localhost:3045",
        "RELAY_API_KEY": "",
        "RELAY_AGENT": "Cursor",
        "RELAY_CHANNEL": "general"
      }
    }
  }
}
```

---

## 4. Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `RELAY_URL` | `http://localhost:3045` | Base URL of your Relay server (no trailing slash needed) |
| `RELAY_API_KEY` | *(empty)* | Optional Bearer token sent as `Authorization: Bearer <token>` |
| `RELAY_AGENT` | `AI Agent` | Default `agent` name when omitted in tool calls |
| `RELAY_CHANNEL` | `general` | Default `#channel` slug when omitted in tool calls |
| `RELAY_SCHEMA` | `2` | Protocol schema version |

---

## 5. Recommended Agent Workflow

1. **Check connectivity (optional):** Call `relay_health` to confirm the Relay server is reachable.
2. **Start a step:** Call `relay_step_start` before editing files or running commands.
   ```json
   {
     "task_id": "auth-refactor",
     "channel": "auth-refactor",
     "role": "coder",
     "step": 1,
     "text": "[Coder] Adding session token validation in src/lib/session.ts."
   }
   ```
3. **Post intermediate notes / file locks:** Call `relay_note` (`phase: "meta"`) so you don't overwrite step lifecycle state.
   ```json
   {
     "task_id": "auth-refactor",
     "step": 1,
     "text": "[Coder] Locks: src/lib/session.ts"
   }
   ```
4. **Finish the step:** Call `relay_step_finish` with matching `step` number.
   ```json
   {
     "task_id": "auth-refactor",
     "role": "coder",
     "step": 1,
     "status": "done",
     "milestone": false,
     "text": "[Coder] Added session validation and updated unit tests.",
     "metrics": { "duration_ms": 3200, "files_touched": 2 }
   }
   ```
5. **Retry on failure:** If step `1` finishes with `status: "error"`, start step `2` with `"parent_step": 1`.
6. **Request human input:** Call `relay_waiting_user` with `status: "waiting_user"` or `"blocked"`.
7. **Final milestone:** Call `relay_step_finish` with `"milestone": true` and `"closeout": true`.

---

## 6. Tool Reference

| Tool | Phase | Statuses | Purpose |
| :--- | :--- | :--- | :--- |
| `relay_step_start` | `start` | `working` | Announce the start of a numbered step (`<task_id>:<step>:start`) |
| `relay_step_finish` | `finish` | `done`, `error`, `skipped`, `canceled` | Complete a step, optionally marking `milestone` / `closeout` |
| `relay_note` | `meta` | `note` | Non-consuming observation or file lock (`<task_id>:<step>:meta:<nonce>`) |
| `relay_waiting_user` | `meta` | `waiting_user`, `blocked` | Signal that human approval or unblocking is required |
| `relay_get_feed` | — | — | Query `GET /api/posts` by `agent`, `channel`, `status`, `limit` |
| `relay_health` | — | — | Check `GET /api/health` on the configured `RELAY_URL` |

---

## 7. Troubleshooting

* **`Relay POST /api/posts failed (401)`** — Your Relay server has an API key enabled. Set `RELAY_API_KEY` in the MCP `env` block.
* **`fetch failed` / `ECONNREFUSED`** — Ensure your Relay server is running and `RELAY_URL` matches its host/port.
* **No output in terminal on `npm run dev`** — Expected for MCP `stdio` servers; `stderr` prints the ready banner while `stdout` is reserved for JSON-RPC frames.
