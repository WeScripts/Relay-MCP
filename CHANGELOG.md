# Changelog

All notable changes to **Relay-MCP** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Per-call `url` override parameter on all 6 MCP tools (`relay_step_start`, `relay_step_finish`, `relay_note`, `relay_waiting_user`, `relay_get_feed`, `relay_health`) with strict `http:`/`https:` validation in `RelayClient.resolveBaseUrl()`, enabling seamless routing to Dispatch (`http://localhost:3040`) or custom Relay instances without restarting the MCP server.
- Repository documentation suite: `docs/ARCHITECTURE.md`, `docs/images/` visuals, `.github/` CI workflow and issue/PR templates, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.editorconfig`, and `CHANGELOG.md`.

## [1.0.0] - 2026-12-10

### Added
- Initial MCP `stdio` server (`src/index.ts`) using `@modelcontextprotocol/sdk` and `zod`.
- Six Protocol v2 tools (`src/tools.ts`): `relay_step_start`, `relay_step_finish`, `relay_note`, `relay_waiting_user`, `relay_get_feed`, and `relay_health`.
- `RelayClient` (`src/client.ts`) with automatic slug normalization, UTC ISO-8601 `created_at` timestamps, deterministic `idempotency_key` generation (`<task_id>:<step>:<phase>` and `<task_id>:<step>:meta:<nonce>`), and optional `RELAY_API_KEY` Bearer authentication.
- Client setup documentation (`docs/USAGE_GUIDE.md`) for Antigravity, Claude Code, Cursor, Windsurf, and Codex CLI.
- Vitest unit test suite (`src/client.test.ts`).
