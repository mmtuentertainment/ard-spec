# ARD Wiki Agent Tools

Two tools over the 17 verified ARD wiki pages, exposed via **MCP** and a **CLI** from one shared `core.mjs`:

- **`SearchArdWiki`** — semantic search (cosine over `../search/embeddings.json`) with automatic **lexical fallback** (term-overlap over `../INDEX.json`) when Ollama is unavailable. Always reports which `engine` ran.
- **`GetArdWikiPage`** — fetch a full page, or one section by anchor slug. Needs no Ollama.

## Requirements

- **Node ≥18** (uses global `fetch`). Developed and tested on Node 22.
- **Ollama** running `nomic-embed-text:v1.5` at `OLLAMA_HOST` — *only* for the semantic path. The lexical fallback and `GetArdWikiPage` need nothing.
- The MCP server needs `@modelcontextprotocol/sdk`: run `npm install` in this folder. `core.mjs` and `cli.mjs` are dependency-free.

## CLI

```bash
node cli.mjs search "how does referrals federation work?" --k 5
node cli.mjs get federation --anchor the-three-modes
node cli.mjs get 08            # numeric prefix, bare slug, or filename all resolve
```
Both print JSON to stdout. `get` exits 1 on an unknown id; bad args exit 2.

## MCP (stdio)

```bash
node mcp-server.mjs
```
Registers `SearchArdWiki` and `GetArdWikiPage` over MCP stdio. Example Claude/MCP client entry:

```json
{
  "mcpServers": {
    "ard-wiki": { "command": "node", "args": ["ard-wiki/tools/mcp-server.mjs"] }
  }
}
```

## Environment

| Var | Default | Effect |
|---|---|---|
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama endpoint for the semantic embed |
| `ARD_TOPK` | `5` | Default `k` for search |

`OLLAMA_HOST` and the embedding model are shared with `../search/query.mjs`. Search reflects `../search/embeddings.json`; after editing page prose, rerun `../search/build-index.mjs` (needs Ollama) to refresh the semantic index. The lexical path reads `../INDEX.json` live.

## Anchors

A search hit's `anchor` is the slug of a page heading (e.g. heading `## The three modes` → `the-three-modes`), and `GetArdWikiPage(id, {anchor})` slices to exactly that section. The two sides share one `slugify()`, so a `SearchArdWiki` anchor always round-trips into `GetArdWikiPage`. An unknown anchor is not an error — the whole page is returned with an explanatory `note`.

## Tests

```bash
npm test     # node --test — core (fake embedder, offline) + cli + mcp
```
Search/get CLI tests run offline (lexical fallback / no Ollama). There is no network-dependent test in the suite.
