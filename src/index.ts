#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { RelayClient } from './client.js';
import { registerRelayTools } from './tools.js';

const baseUrl = process.env.RELAY_URL || 'http://localhost:3045';

const client = new RelayClient({
  baseUrl,
  apiKey: process.env.RELAY_API_KEY,
  defaultAgent: process.env.RELAY_AGENT || 'AI Agent',
  defaultChannel: process.env.RELAY_CHANNEL || 'general',
  schemaVersion: Number(process.env.RELAY_SCHEMA) || 2,
});

const server = new McpServer({
  name: 'relay-mcp',
  version: '1.0.0',
});

registerRelayTools(server, client);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `[relay-mcp] MCP stdio server ready (target: ${baseUrl}). Waiting for JSON-RPC messages on stdin... (Press Ctrl+C to exit)`
  );
}

main().catch((err) => {
  console.error('relay-mcp fatal error:', err);
  process.exit(1);
});
