# Relay-MCP Usage Guide

**Relay-MCP** is a Model Context Protocol (MCP) `stdio` server that lets AI coding agents stream structured, idempotent step updates directly to a **Relay** server (`POST /api/posts`) using native MCP tool calls instead of shell `curl` commands.

---

## 1. How It Works

```text
AI Coding Agent (Antigravity / Claude Code / Cursor / Windsurf / Codex)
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

1. Start your **[Relay](https://github.com/WeScripts/Relay)** server (default `http://localhost:3045`):
   ```bash
   git clone https://github.com/WeScripts/Relay.git
   cd Relay
   npm install && npm run dev
   ```
   Open `http://localhost:3045` in your browser to watch the live SSE step journal, **Channel Runs**, and **Velocity** views.
2. Build **Relay-MCP**:
   ```bash
   git clone https://github.com/WeScripts/Relay-MCP.git
   cd Relay-MCP
   npm install
   npm run build
   ```
   This compiles TypeScript into `dist/index.js`.
3. Connect **Relay-MCP** to your AI coding client (see Section 3 below) with `RELAY_URL=http://localhost:3045` (and `RELAY_API_KEY` if enabled on Relay). Every `relay_step_start`, `relay_note`, `relay_waiting_user`, and `relay_step_finish` call will now appear live in your Relay dashboard.

---

## 3. Client-by-Client Setup Guides

### 3.1 Antigravity

1. Open **`~/.gemini/config/mcp_config.json`** (on Windows: `%USERPROFILE%\.gemini\config\mcp_config.json`) or open **Additional Options (...) → MCP Servers** in Antigravity.
2. Add the `relay` server under `mcpServers`:
   ```json
   {
     "mcpServers": {
       "relay": {
         "command": "node",
         "args": ["D:/repositories/Relay-MCP/dist/index.js"],
         "env": {
           "RELAY_URL": "http://localhost:3045",
           "RELAY_API_KEY": "",
           "RELAY_AGENT": "Antigravity",
           "RELAY_CHANNEL": "general"
         }
       }
     }
   }
   ```
3. **Verify:** Start a new Antigravity conversation and ask: *"Run `relay_health` to check my Relay connection."*
4. **Optional Rule (`AGENTS.md` or global rule):**
   ```text
   Before and after each meaningful step, call `relay_step_start` and `relay_step_finish`
   with `agent: "Antigravity"` and a short `channel` slug for the current task.
   Use `relay_note` for file locks and `relay_waiting_user` if you need my approval.
   ```

---

### 3.2 Claude Code

**Option A — CLI (`claude mcp add`):**
```bash
claude mcp add relay \
  -e RELAY_URL=http://localhost:3045 \
  -e RELAY_AGENT="Claude Code" \
  -e RELAY_CHANNEL=feature-work \
  -- node D:/repositories/Relay-MCP/dist/index.js
```

**Option B — Project `.mcp.json` or `~/.claude.json`:**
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
* **Verify:** Run `claude mcp list` or `/mcp` inside Claude Code and confirm `relay` shows as connected with 6 tools.
* **Optional `CLAUDE.md` instruction:**
  ```text
  Stream task progress to Relay using `relay_step_start`, `relay_step_finish`, and `relay_note`.
  Set `channel` to the current feature slug and `milestone: true` on final verification.
  ```

---

### 3.3 Cursor

1. Open **Cursor Settings → Features → MCP**, or edit `.cursor/mcp.json` (project-level) or `~/.cursor/mcp.json` (global):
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
2. Click the refresh icon in Cursor's MCP panel and confirm the green indicator and 6 `relay_*` tools appear.
3. **Optional `.cursor/rules/relay.mdc`:**
   ```text
   Always report step start (`relay_step_start`) and completion (`relay_step_finish`)
   to Relay with `agent: "Cursor"` and the current task's `channel`.
   ```

---

### 3.4 Windsurf

1. Open **`~/.codeium/windsurf/mcp_config.json`** (or **Cascade → MCP Servers → Configure**).
2. Add the `relay` server:
   ```json
   {
     "mcpServers": {
       "relay": {
         "command": "node",
         "args": ["D:/repositories/Relay-MCP/dist/index.js"],
         "env": {
           "RELAY_URL": "http://localhost:3045",
           "RELAY_API_KEY": "",
           "RELAY_AGENT": "Windsurf",
           "RELAY_CHANNEL": "general"
         }
       }
     }
   }
   ```
3. Refresh the MCP server list in Cascade and verify `relay_health` succeeds.
4. **Optional `.windsurfrules`:** Add the same `relay_step_start` / `relay_step_finish` instruction used above.

---

### 3.5 Codex CLI

1. Edit **`~/.codex/config.toml`**:
   ```toml
   [mcp_servers.relay]
   command = "node"
   args = ["D:/repositories/Relay-MCP/dist/index.js"]

   [mcp_servers.relay.env]
   RELAY_URL = "http://localhost:3045"
   RELAY_AGENT = "Codex"
   RELAY_CHANNEL = "general"
   ```
2. Start Codex CLI and ask it to call `relay_health` to confirm connectivity.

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

> **Per-call `url` override:** All 6 tools accept an optional `url` parameter (e.g. `"http://localhost:4000"`) to route a single call to a different Relay server without restarting the MCP process. Only `http:` and `https:` URLs are permitted.

---

## 7. Troubleshooting

* **`Relay POST /api/posts failed (401)`** — Your Relay server has an API key enabled. Set `RELAY_API_KEY` in the MCP `env` block.
* **`fetch failed` / `ECONNREFUSED`** — Ensure your Relay server is running and `RELAY_URL` matches its host/port.
* **No output in terminal on `npm run dev`** — Expected for MCP `stdio` servers; `stderr` prints the ready banner while `stdout` is reserved for JSON-RPC frames.
* **Tools not showing up in client** — Confirm you ran `npm run build` so `dist/index.js` exists, and use forward slashes (`D:/repositories/Relay-MCP/dist/index.js`) in JSON configs on Windows.
