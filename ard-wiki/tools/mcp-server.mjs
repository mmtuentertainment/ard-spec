#!/usr/bin/env node
// ard-wiki/tools/mcp-server.mjs — thin MCP stdio server. No business logic.
// Registers SearchArdWiki + GetArdWikiPage and delegates to core.mjs.
// Run:  node mcp-server.mjs   (speaks MCP over stdio)
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { searchArdWiki, getArdWikiPage } from "./core.mjs";

export function buildServer(core = { searchArdWiki, getArdWikiPage }) {
  const server = new McpServer({ name: "ard-wiki", version: "0.1.0" });

  server.registerTool(
    "SearchArdWiki",
    {
      title: "Search the ARD wiki",
      description:
        "Semantic search (with automatic lexical fallback) over the 17 verified ARD wiki pages. Returns a ranked list of {id,title,file,anchor,score,snippet}. The 'engine' field says whether semantic or lexical scoring ran; the two score scales are not comparable.",
      inputSchema: {
        query: z.string().describe("Natural-language search query"),
        k: z.number().int().min(1).max(20).optional().describe("Number of results (1..20, default 5)"),
      },
    },
    async ({ query, k }) => {
      const result = await core.searchArdWiki(query, { k });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "GetArdWikiPage",
    {
      title: "Get an ARD wiki page",
      description:
        "Fetch a full ARD wiki page, or a single section by anchor slug. 'id' accepts an INDEX id, bare slug, or filename (e.g. 'federation', '08', '08-federation', '08-federation.md'). Returns {id,title,file,anchor,markdown,source,note}. Needs no Ollama.",
      inputSchema: {
        id: z.string().describe("Page id / slug / filename"),
        anchor: z.string().optional().describe("Optional heading slug to slice to (e.g. 'the-three-modes')"),
      },
    },
    async ({ id, anchor }) => {
      const result = core.getArdWikiPage(id, { anchor });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  return server;
}

// Start a stdio server only when run directly (not when imported by tests).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = buildServer();
  await server.connect(new StdioServerTransport());
}
