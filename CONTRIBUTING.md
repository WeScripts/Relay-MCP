# Contributing to Relay-MCP

Thank you for your interest in contributing to **Relay-MCP**!

## Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/WeScripts/Relay-MCP.git
   cd Relay-MCP
   ```
2. Install dependencies (Node.js 20+ recommended):
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` if you want to customize local settings:
   ```bash
   cp .env.example .env
   ```
4. Build or run in dev mode:
   ```bash
   npm run build
   ```
   `Relay-MCP` is an MCP `stdio` server (`dist/index.js`). It communicates over `stdin`/`stdout` with an MCP host and writes startup status to `stderr`.

## Verification Before Opening a PR

Run all checks locally before submitting changes:

```bash
npm run lint   # TypeScript type-checking (tsc --noEmit)
npm test       # Vitest unit tests
npm run build  # Compile TypeScript to dist/
```

## Coding & Commit Conventions

- Follow the formatting rules in `.editorconfig` (2-space indentation, LF line endings, UTF-8).
- Keep TypeScript types strict (`noEmit` clean) and add unit tests in `src/*.test.ts` for new client behaviors or tool schemas.
- Never write non-JSON-RPC output to `stdout` (use `console.error` for diagnostics so the MCP `stdio` transport stays clean).
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages (e.g., `feat(tools): ...`, `fix(client): ...`, `docs(readme): ...`).
- Never commit `.env` files, API tokens, or `node_modules/`.
