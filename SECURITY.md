# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability in **Relay-MCP** (such as URL validation bypasses, credential leakage, or MCP schema injection):

1. **Do not** open a public GitHub issue with exploit details.
2. Report the issue privately via GitHub Security Advisories on `WeScripts/Relay-MCP` or contact the maintainers directly.
3. Include steps to reproduce, affected files, and potential impact.

We will acknowledge receipt promptly and work on a fix before public disclosure.

## Built-in Protections

- **Strict URL Protocol Validation:** `RelayClient.resolveBaseUrl()` validates any per-call `url` override with `new URL(...)` and rejects non-`http:`/`https:` protocols before issuing `fetch` requests.
- **Zod Input Validation:** All 6 MCP tools validate parameters with strict `zod` schemas before constructing payloads.
- **Bearer Auth Support:** Optional `RELAY_API_KEY` is passed via `Authorization: Bearer <token>` headers without logging or echoing secrets to `stdout`/`stderr`.
- **Safe `stdio` Transport:** Diagnostic banners are written exclusively to `stderr` so `stdout` remains strictly reserved for MCP JSON-RPC frames.
