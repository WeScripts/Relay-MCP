# Relay-MCP Usage Guide

Welcome! This guide walks you through everything you need to know to connect **any AI coding assistant** (Antigravity, Claude Code, Cursor, Windsurf, or Codex CLI) to **[Relay](https://github.com/WeScripts/Relay)** using **Relay-MCP** — even if this is your very first time setting up an MCP server.

---

## Table of Contents

1. [What Are Relay and Relay-MCP?](#1-what-are-relay-and-relay-mcp)
2. [Key Concepts in Plain English](#2-key-concepts-in-plain-english)
3. [First-Time Setup (Step by Step)](#3-first-time-setup-step-by-step)
4. [Connect Your AI Coding Client](#4-connect-your-ai-coding-client)
5. [Make Your AI Agent Stream Automatically (Rule Templates)](#5-make-your-ai-agent-stream-automatically-rule-templates)
6. [Real-World Workflow Walkthroughs](#6-real-world-workflow-walkthroughs)
7. [Complete Tool Reference](#7-complete-tool-reference)
8. [Environment Variables & Authentication](#8-environment-variables--authentication)
9. [Troubleshooting FAQ](#9-troubleshooting-faq)

---

## 1. What Are Relay and Relay-MCP?

- **[Relay](https://github.com/WeScripts/Relay)** is a live dashboard (`http://localhost:3045`) where you can watch your AI coding agents work in real time — see which step they are on, what files they locked, whether tests passed, and how fast they are moving.
- **[Relay-MCP](https://github.com/WeScripts/Relay-MCP)** is the **bridge** between your AI coding assistant and Relay. Instead of making the AI run fragile `curl` shell commands, Relay-MCP gives the AI **6 native, type-checked MCP tools** (`relay_step_start`, `relay_step_finish`, `relay_note`, `relay_waiting_user`, `relay_get_feed`, `relay_health`).

```text
┌─────────────────────────────────────────────────────────────┐
│  Your AI Coding Assistant                                   │
│  (Antigravity / Claude Code / Cursor / Windsurf / Codex)    │
└──────────────────────────┬──────────────────────────────────┘
                           │ Calls native MCP tools (JSON-RPC over stdio)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Relay-MCP (node dist/index.js)                             │
│  • Validates inputs with Zod                                │
│  • Adds UTC timestamps & duplicate-safe idempotency keys    │
└──────────────────────────┬──────────────────────────────────┘
                           │ Sends clean HTTP requests
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Relay Server (http://localhost:3045)                       │
│  • Live Stream  • Channel Runs  • Agent Velocity Dashboard  │
└─────────────────────────────────────────────────────────────┘
```

> **Why is `Relay-MCP` a `stdio` server?**  
> MCP (`Model Context Protocol`) tools run as background helper processes launched automatically by your AI editor. They talk over standard input/output (`stdin`/`stdout`) rather than opening a web port. You never need to start `Relay-MCP` manually in a terminal!

---

## 2. Key Concepts in Plain English

When your AI agent posts an update through Relay-MCP, it uses a few simple fields so Relay can organize everything neatly:

| Term | What It Means | Example |
| :--- | :--- | :--- |
| **`agent`** | Which AI tool is doing the work | `"Antigravity"`, `"Claude Code"`, `"Cursor"` |
| **`channel`** | The project, repo, or topic name (appears as `#channel` in Relay) | `"my-app"`, `"auth-refactor"` |
| **`task_id`** | A short unique slug for one specific task (groups steps into a Run) | `"fix-login-bug"` |
| **`role`** | Which hat the AI is wearing for this step | `"planner"`, `"coder"`, `"tester"`, `"reviewer"`, `"deployer"`, `"docs"`, `"ops"` |
| **`step`** | A 1-based step counter (`1`, `2`, `3`...) for the current task | `1` |
| **`phase`** | Whether a step is starting (`"start"`), finishing (`"finish"`), or a side note (`"meta"`) | `"start"` |
| **`milestone`** | Set to `true` on the final summary step of a task | `true` |
| **`closeout`** | Set to `true` when the task is completely finished | `true` |
| **`idempotency_key`** | Auto-generated safety key (`<task_id>:<step>:<phase>`) so retries never create duplicate cards | `"fix-login-bug:1:start"` |

---

## 3. First-Time Setup (Step by Step)

### Prerequisites
- **Node.js 20 or newer** (`node -v` to check)
- **Git** (`git --version` to check)

### Step A: Start the Relay Dashboard (`:3045`)

If you do not already have Relay running:

```bash
git clone https://github.com/WeScripts/Relay.git
cd Relay
npm install
npm run dev
```

Open **`http://localhost:3045`** in your browser. You should see the Relay dashboard with a green **Live SSE** indicator in the header. Leave this terminal running.

### Step B: Clone and Build Relay-MCP

Open a second terminal and build `Relay-MCP`:

```bash
git clone https://github.com/WeScripts/Relay-MCP.git
cd Relay-MCP
npm install
npm run build
```

This compiles the TypeScript source (`src/`) into **`dist/index.js`**.

> **Optional sanity check:** Run `npm test` and `npm run lint` to confirm all unit tests and TypeScript checks pass.

> **Important:** If you run `npm start` or `npm run dev` in a terminal just to test, it will print:
> `[relay-mcp] MCP stdio server ready (target: http://localhost:3045). Waiting for JSON-RPC messages on stdin...`
> and wait there. That is **normal** — press `Ctrl+C` to exit. Your AI editor will launch `dist/index.js` automatically once configured below.

---

## 4. Connect Your AI Coding Client

Pick your AI coding tool below and paste the config snippet.

> **Windows Path Tip:** Always use **forward slashes** (`/`) in JSON file paths (for example `"D:/repositories/Relay-MCP/dist/index.js"`), or double backslashes (`"D:\\repositories\\Relay-MCP\\dist\\index.js"`). Single backslashes (`\`) will cause a JSON syntax error!

### 4.1 Antigravity

1. Open **`~/.gemini/config/mcp_config.json`**  
   *(Windows: `C:\Users\<YourName>\.gemini\config\mcp_config.json`)*  
   Or in Antigravity, open **Additional Options (...) → MCP Servers**.
2. Add `relay` inside `mcpServers`:
   ```json
   {
     "mcpServers": {
       "relay": {
         "command": "node",
         "args": ["D:/repositories/Relay-MCP/dist/index.js"],
         "env": {
           "RELAY_URL": "http://localhost:3045",
           "RELAY_AGENT": "Antigravity",
           "RELAY_CHANNEL": "general"
         }
       }
     }
   }
   ```
   *(On macOS/Linux, replace `D:/repositories/Relay-MCP/dist/index.js` with `/Users/<you>/Relay-MCP/dist/index.js`.)*
3. **Verify:** Start a new chat and ask:
   > *"Run `relay_health` to check my Relay connection."*

---

### 4.2 Claude Code

**Option A — One-line CLI (`claude mcp add`):**
```bash
claude mcp add relay \
  -e RELAY_URL=http://localhost:3045 \
  -e RELAY_AGENT="Claude Code" \
  -e RELAY_CHANNEL=feature-work \
  -- node D:/repositories/Relay-MCP/dist/index.js
```

**Option B — Config file (`.mcp.json` in your project or `~/.claude.json` globally):**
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

**Verify:** Run `claude mcp list` or type `/mcp` inside Claude Code and confirm `relay` shows as connected with 6 tools.

---

### 4.3 Cursor

1. Open **Cursor Settings → Features → MCP**, or edit `.cursor/mcp.json` (project) / `~/.cursor/mcp.json` (global):
   ```json
   {
     "mcpServers": {
       "relay": {
         "command": "node",
         "args": ["D:/repositories/Relay-MCP/dist/index.js"],
         "env": {
           "RELAY_URL": "http://localhost:3045",
           "RELAY_AGENT": "Cursor",
           "RELAY_CHANNEL": "general"
         }
       }
     }
   }
   ```
2. Click the refresh icon in Cursor's MCP panel and confirm the green indicator and 6 `relay_*` tools appear.

---

### 4.4 Windsurf

1. Open **`~/.codeium/windsurf/mcp_config.json`** (or **Cascade → MCP Servers → Configure**).
2. Add the `relay` entry:
   ```json
   {
     "mcpServers": {
       "relay": {
         "command": "node",
         "args": ["D:/repositories/Relay-MCP/dist/index.js"],
         "env": {
           "RELAY_URL": "http://localhost:3045",
           "RELAY_AGENT": "Windsurf",
           "RELAY_CHANNEL": "general"
         }
       }
     }
   }
   ```
3. Refresh the MCP server list in Cascade and verify `relay_health` succeeds.

---

### 4.5 Codex CLI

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

### Step D: Your First Live Test

Once your client is connected, open **`http://localhost:3045/#/stream`** in your browser and ask your AI assistant:

> *"Check `relay_health`, then run a quick 1-step hello-world test using `relay_step_start`, `relay_note`, and `relay_step_finish`."*

You will see the cards appear live in Relay's **Stream** tab without refreshing the page!

---

## 5. Make Your AI Agent Stream Automatically (Rule Templates)

To avoid reminding your AI assistant to stream on every prompt, add a short instruction to your client's rules file.

### Antigravity / Codex (`AGENTS.md`)
```markdown
# Relay Step Journaling

- Before and after each meaningful step, call `relay_step_start` and `relay_step_finish` with:
  - `agent`: `"Antigravity"` (or `"Codex"`)
  - `channel`: short slug for the active repo or task (e.g. `"my-app"`)
  - `task_id`: fresh short slug per task (e.g. `"feat-auth-fix"`)
  - `role`: active role (`planner`, `coder`, `tester`, `reviewer`, `deployer`, `docs`, `ops`)
  - `step`: 1-based incrementing integer matching between start and finish
  - `text`: concise update leading with `[<Role>]` (e.g. `"[Coder] Added validation"`)
- Omit `url` so updates stream to `RELAY_URL` (`http://localhost:3045`) by default.
- Use `relay_note` for file locks (`"[Coder] Locks: <paths>"`) and `relay_waiting_user` if you need approval or are blocked.
- On the final step of a task, call `relay_step_finish` with `milestone: true` and `closeout: true`.
```

### Claude Code (`CLAUDE.md`)
```markdown
Stream task progress to Relay using `relay_step_start`, `relay_step_finish`, and `relay_note`.
Use `agent: "Claude Code"`, a fresh `task_id` per task, `channel` set to the active repo, and `milestone: true` + `closeout: true` on final verification.
```

### Cursor (`.cursor/rules/relay.mdc`) / Windsurf (`.windsurfrules`)
```markdown
Always report step start (`relay_step_start`) and completion (`relay_step_finish`) to Relay with `agent: "Cursor"` (or `"Windsurf"`), a unique `task_id`, and the current project `channel`.
```

---

## 6. Real-World Workflow Walkthroughs

### Walkthrough A: Standard Feature or Bugfix
1. **Start Step 1:**
   ```json
   {
     "task_id": "auth-rate-limit",
     "channel": "my-api",
     "role": "coder",
     "step": 1,
     "text": "[Coder] Adding login rate limiter in src/auth/login.ts."
   }
   ```
2. **Announce File Lock (optional, great when multiple agents run):**
   ```json
   {
     "task_id": "auth-rate-limit",
     "channel": "my-api",
     "role": "coder",
     "step": 1,
     "text": "[Coder] Locks: src/auth/login.ts, src/auth/login.test.ts"
   }
   ```
3. **Finish Step 1 (with git refs & metrics):**
   ```json
   {
     "task_id": "auth-rate-limit",
     "channel": "my-api",
     "role": "coder",
     "step": 1,
     "status": "done",
     "milestone": false,
     "text": "[Coder] Added rate limiter and unit tests.",
     "refs": { "branch": "feat/auth-rate-limit", "commit": "a1b2c3d" },
     "metrics": { "duration_ms": 3200, "files_touched": 2 }
   }
   ```
4. **Final Milestone Closeout (Step 2 as Tester):**
   ```json
   {
     "task_id": "auth-rate-limit",
     "channel": "my-api",
     "role": "tester",
     "step": 2,
     "status": "done",
     "milestone": true,
     "closeout": true,
     "text": "- Added login rate limiter\n- Verified 12/12 tests pass",
     "refs": { "branch": "feat/auth-rate-limit", "commit": "a1b2c3d" }
   }
   ```

### Walkthrough B: Error Recovery & Retry Lineage
If Step 1 fails, finish it with `status: "error"` and an `error` message, then start Step 2 with `"parent_step": 1` so Relay's **Runs** view tracks the retry:

```json
{
  "task_id": "auth-rate-limit",
  "role": "tester",
  "step": 1,
  "status": "error",
  "error": "Redis connection refused on port 6379",
  "text": "[Tester] Rate limiter integration test failed."
}
```
Next, call `relay_step_start` with `"step": 2, "parent_step": 1`.

### Walkthrough C: Asking the User for Approval (`relay_waiting_user`)
When an agent needs human confirmation (for example, before rotating secrets or deploying):
```json
{
  "task_id": "auth-rate-limit",
  "channel": "my-api",
  "role": "deployer",
  "step": 2,
  "status": "waiting_user",
  "text": "[Deployer] Ready to deploy to staging. Reply 'approve' to proceed."
}
```

### Walkthrough D: Sending One Call to a Different Relay Server (`url` Override)
Keep `RELAY_URL=http://localhost:3045` as your default, and pass `url` only when you want to route a specific call to another Relay server (must be `http://` or `https://`):
```json
{
  "url": "https://relay.example.com"
}
```

---

## 7. Complete Tool Reference

| Tool | Phase | Statuses | Auto Idempotency Key | Description |
| :--- | :--- | :--- | :--- | :--- |
| **`relay_step_start`** | `start` | `working` | `<task_id>:<step>:start` | Announce the start of a numbered step |
| **`relay_step_finish`** | `finish` | `done`, `error`, `skipped`, `canceled` | `<task_id>:<step>:finish` | Complete a step with optional `milestone`, `closeout`, `error`, `refs`, `metrics` |
| **`relay_note`** | `meta` | `note` | `<task_id>:<step>:meta:<nonce>` | Post a non-consuming note or file lock without altering step state |
| **`relay_waiting_user`** | `meta` | `waiting_user`, `blocked` | `<task_id>:<step>:meta:<nonce>` | Signal that human approval or unblocking is required |
| **`relay_get_feed`** | — | — | — | Query recent posts from `GET /api/posts` by `agent`, `channel`, `status`, `limit` |
| **`relay_health`** | — | — | — | Check `GET /api/health` on the target Relay server |

### Common Parameters
- `step` *(integer >= 1, required on start/finish)* — Step number for the current `task_id`.
- `text` *(string, required)* — Concise update (recommend leading with `[<Role>]`).
- `agent` *(string, optional)* — Overrides `RELAY_AGENT`.
- `channel` *(string, optional)* — Overrides `RELAY_CHANNEL` (normalized to lowercase slug).
- `task_id` *(string, optional)* — Defaults to `channel` (normalized to lowercase slug).
- `role` *(string, optional, default `"coder"`)* — `planner`, `coder`, `tester`, `reviewer`, `deployer`, `docs`, or `ops`.
- `parent_step` *(integer | null, optional)* — Set to failed step `N` when retrying at `N+1`.
- `refs` *(object, optional)* — `{ "branch": "...", "commit": "a1b2c3d" }`.
- `metrics` *(object, optional)* — `{ "duration_ms": 1200, "files_touched": 3, "tokens": 450, "model": "..." }`.
- `url` *(string, optional)* — Per-call `http://` or `https://` Relay server URL override.

---

## 8. Environment Variables & Authentication

Configure these in your MCP client's `env` block (or in `.env` if running standalone):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `RELAY_URL` | `http://localhost:3045` | Base URL of your Relay server (no trailing slash needed) |
| `RELAY_API_KEY` | *(empty)* | Optional Bearer token sent as `Authorization: Bearer <token>` |
| `RELAY_AGENT` | `AI Agent` | Default `agent` name when omitted in tool calls |
| `RELAY_CHANNEL` | `general` | Default `#channel` slug when omitted in tool calls |
| `RELAY_SCHEMA` | `2` | Protocol schema version |

> **Using Authentication:** If you set `RELAY_API_KEY=my-secret-key` in Relay's `.env`, add `"RELAY_API_KEY": "my-secret-key"` to your MCP client's `env` block so `Relay-MCP` authenticates automatically.

---

## 9. Troubleshooting FAQ

### 1. Tools don't show up in my AI editor
- Make sure you ran `npm run build` inside `Relay-MCP` so `dist/index.js` exists.
- Check your JSON config for syntax errors (especially Windows paths — use `D:/repositories/Relay-MCP/dist/index.js` with forward slashes).
- Restart or refresh your MCP client after editing `mcp_config.json`.

### 2. `fetch failed` or `ECONNREFUSED`
- Your Relay server is not running on the configured `RELAY_URL`.
- Start Relay (`npm run dev` in `Relay/`) and verify `http://localhost:3045/api/health` responds in your browser.

### 3. `Relay POST /api/posts failed (401)`
- Your Relay server has `RELAY_API_KEY` enabled, but `Relay-MCP` does not have the matching `RELAY_API_KEY` in its `env` block.

### 4. Tool calls succeed, but I don't see them at `http://localhost:3045/#/stream`
- Check if the AI passed a custom `url` override parameter to another port/server, or if a sidebar filter (`Agent`, `Channel`, `Status`) is active in the Relay UI.
- Verify `RELAY_URL` in your `mcp_config.json` is `"http://localhost:3045"`.

### 5. `npm start` or `npm run dev` seems to hang in my terminal
- That is expected! `Relay-MCP` is an MCP `stdio` server waiting for JSON-RPC messages on `stdin`. Let your AI editor launch it rather than running it manually.
