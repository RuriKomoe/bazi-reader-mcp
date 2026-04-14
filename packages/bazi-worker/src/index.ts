/**
 * Cloudflare Worker entry — serves shunshi-bazi-mcp over Streamable HTTP.
 *
 * Each request is stateless: a fresh McpServer + transport pair is created per
 * request, which is fine because our single tool (`getBaziChart`) is a pure
 * computation with no session state.
 */

import {
  WebStandardStreamableHTTPServerTransport,
} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createServer } from 'shunshi-bazi-mcp';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, mcp-session-id, mcp-protocol-version',
};

export default {
  async fetch(request: Request): Promise<Response> {
    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok' }), {
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      });
    }

    // Only serve MCP on /mcp
    if (url.pathname !== '/mcp') {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    }

    // Create a fresh server + transport per request (stateless)
    const server = createServer();
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless
      enableJsonResponse: true,      // simpler for single request/response
    });

    await server.connect(transport);

    const response = await transport.handleRequest(request);

    // Merge CORS headers into the response
    const merged = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
    for (const [k, v] of Object.entries(CORS_HEADERS)) {
      merged.headers.set(k, v);
    }

    return merged;
  },
} satisfies ExportedHandler;
