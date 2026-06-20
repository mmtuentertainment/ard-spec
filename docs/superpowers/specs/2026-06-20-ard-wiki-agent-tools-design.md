# ARD Wiki Agent Tools — Design Spec

**Date:** 2026-06-20
**Status:** Approved (design); ready for implementation planning
**Owner:** Matthew
**Project root:** `C:\Users\matth\Desktop\ARD SPEC`

> Cold-start note: this spec is self-contained. Inputs already on disk: the verified
> `ARD-EXPERT-DOSSIER.md` / `ARD-VERIFICATION.md`, and the `ard-wiki/` knowledge base
> (17 pages, `INDEX.json`, dogfood `.well-known/ai-catalog.json`, and a semantic search
> layer under `ard-wiki/search/`). See `ARD-SPEC-HANDOFF.md` (OS temp dir) for full history.

## 1. Context & Goal

The `ard-wiki/` KB already ships a **dogfood** ARD manifest
(`ard-wiki/.well-known/ai-catalog.json`) whose final entry,
`urn:ai:agenticresourcediscovery:examples:ard-wiki-mcp-server`
(type `application/mcp-server+json`), declares an **illustrative** MCP server with two
tools — `SearchArdWiki` and `GetArdWikiPage` — pointing at a **non-live** `server.json`.

**Goal:** make that entry honest — build a real tool layer that lets any AI agent
semantically search the 17 verified ARD pages and fetch exact sections, exposed over
**both MCP and a CLI** from one shared core.

## 2. Scope & Decomposition

The owner chose **"both, layered"** — two independent spec→plan→build cycles:

- **Sub-project 1 (THIS SPEC) — the "knows-ARD" tool.** `SearchArdWiki` + `GetArdWikiPage`
  over the 17 wiki pages. Self-contained; depends only on on-disk files (+ optional Ollama).
- **Sub-project 2 (DEFERRED — its own cycle) — the "does-ARD" tool.** A real ARD *client*
  performing live discovery against registries (GitHub Agent Finder, HF Discover):
  `POST /search`, referrals, `trustManifest` verification. It will **import sub-project 1's
  `core.mjs`** as its built-in documentation source.

## 3. Architecture — one core, two thin front-ends

```
ard-wiki/
  search/                       (EXISTING — unchanged)
    embeddings.json             299 chunk vectors, dim 768, model nomic-embed-text:v1.5
    build-index.mjs             rebuilds embeddings.json from pages/
    query.mjs                   human-facing CLI semantic search (kept as-is)
  pages/                        (EXISTING) 17 content pages NN-slug.md
  INDEX.json                    (EXISTING) per-page machine index (id, file, title, summary,
                                keywords, answers, anchors, related)
  tools/                        (NEW)
    core.mjs        Transport-agnostic logic. Loads embeddings.json + INDEX.json + pages/.
                    Exports: searchArdWiki(query, {k}) , getArdWikiPage(id, {anchor}).
                    Owns: Ollama embed call, cosine ranking, lexical fallback, page/anchor
                    resolution. NO knowledge of MCP or CLI.
    mcp-server.mjs  Thin MCP stdio server (official SDK). Registers the two tools, validates
                    input, delegates to core, returns results. No business logic.
    cli.mjs         Thin CLI: `node cli.mjs search "<q>" [--k N]` and
                    `node cli.mjs get <id> [--anchor <slug>]`. Prints JSON to stdout.
    package.json    type:module; single runtime dep @modelcontextprotocol/sdk (pinned,
                    >=14-day-old version). core.mjs + cli.mjs are otherwise dependency-free.
    README.md       Run instructions for both transports + the Ollama requirement.
```

The cosine logic already in `query.mjs` (its `dot`/`cos` helpers) is lifted into `core.mjs`;
`query.mjs` remains the human CLI. Sub-project 2 will `import` `core.mjs`.

**Isolation check:** `core.mjs` is the only unit with logic and is fully testable without any
transport or network (inject a fake embedder). `mcp-server.mjs` and `cli.mjs` are I/O shells.

## 4. Tool contracts

### `SearchArdWiki`
- **Input:** `{ query: string (required), k?: integer (default 5, 1..20) }`
- **Output:**
  ```json
  {
    "engine": "semantic" | "lexical",
    "degraded": false,
    "model": "nomic-embed-text:v1.5",
    "results": [
      { "id": "federation", "title": "Federation", "file": "08-federation.md",
        "anchor": "the-three-federation-modes", "score": 91, "snippet": "…" }
    ]
  }
  ```
  `degraded: true` and `engine: "lexical"` when the Ollama path failed and the lexical
  fallback ran. Empty result set → `results: []` (not an error).

### `GetArdWikiPage`
- **Input:** `{ id: string (required), anchor?: string }`
  `id` accepts an INDEX.json `id`, the bare slug, or the filename (`08`, `federation`,
  `08-federation`, `08-federation.md` all resolve).
- **Output:**
  ```json
  { "id": "federation", "title": "Federation", "file": "08-federation.md",
    "anchor": "the-three-federation-modes", "markdown": "## The three federation modes …",
    "source": "ard-wiki/pages/08-federation.md", "note": null }
  ```
  With no `anchor`, returns the whole page. If `anchor` is given but not found, returns the
  whole page with `note` explaining the miss. **Needs no Ollama.**

## 5. Retrieval — HYBRID (semantic + lexical fallback)

`searchArdWiki` attempts semantic ranking first and **automatically falls back to lexical**
if the Ollama path is unavailable. The response always reports which engine ran.

**Semantic path (preferred):**
1. `POST {OLLAMA_HOST}/api/embed` with `{ model: <embeddings.json.model>, input: query }`
   (`OLLAMA_HOST` default `http://localhost:11434`).
2. Cosine-rank against `embeddings.json.chunks[].vector`.
3. Top-K → `{ id, title (from INDEX by file), file, anchor (chunk.anchor),
   score = round(cos*100), snippet (chunk.text, ~240 chars) }`, `engine:"semantic"`.

**Fallback trigger:** any failure to reach/parse Ollama (connection refused, non-200,
missing `embeddings[0]` in response) → catch → run the lexical path. Never throws for an
Ollama outage.

**Lexical path (zero-dep, over `INDEX.json`):**
1. Tokenize query: lowercase, split on non-alphanumerics, drop a small stopword list and
   tokens shorter than 2 chars.
2. Score each page by weighted term overlap:
   `title ×5`, `keywords[] ×4`, `tags[] ×3`, `answers[] ×3`, `summary ×1`.
3. Rank desc, take top-K. Display `score` = `round(pageScore / topScore * 100)` (relative,
   page-granular). `engine:"lexical"`, `degraded:true`, `anchor:null`, `snippet` = page
   `summary`.

**Cross-engine note (documented for callers):** semantic scores (cosine) and lexical scores
(relative term-overlap) are **not comparable**; the `engine` field tells the caller which
scale a given response is on. Lexical results are page-granular (no anchor); semantic are
chunk-granular (with anchor).

**Index freshness:** search reflects `embeddings.json`, not live page files. After editing
page prose, rerun `ard-wiki/search/build-index.mjs` (needs Ollama). The lexical path reads
`INDEX.json` live, so it tracks page metadata immediately.

## 6. Data flow

```
agent → SearchArdWiki("how does referrals federation work?")
      → core: try Ollama embed → cosine over embeddings.json → top-K   (engine: semantic)
        (if Ollama down → lexical over INDEX.json → top-K              (engine: lexical))
      ← [{ id:"federation", file:"08-federation.md", anchor:"…", score, snippet }, …]
agent → GetArdWikiPage("federation", anchor:"the-three-federation-modes")
      → core: resolve id → read pages/08-federation.md → slice to anchor section
      ← { markdown, source:"ard-wiki/pages/08-federation.md" }   ← citation for the agent
```

## 7. Dependencies & constraints

- **Node ≥18** (already required by the wiki; uses global `fetch`).
- **Ollama** running `nomic-embed-text:v1.5` at `OLLAMA_HOST` — required only for the
  semantic path; the lexical fallback and `GetArdWikiPage` need nothing.
- **`@modelcontextprotocol/sdk`** — the only runtime dependency, used only by
  `mcp-server.mjs`. Per the machine supply-chain rule, **pin to a version whose release is
  ≥14 days old** (verify the chosen version's publish date before install). `core.mjs` and
  `cli.mjs` have zero third-party deps.
- Env knobs (reuse query.mjs's): `OLLAMA_HOST`, `ARD_TOPK` (default k), `ARD_EMBED_MODEL`
  (only relevant when rebuilding the index).

## 8. Error handling & edge cases

| Condition | Behavior |
|---|---|
| Ollama unreachable / embed fails | Silent fallback to lexical; `engine:"lexical"`, `degraded:true`. Never throws. |
| `embeddings.json` missing/corrupt | Semantic path unavailable → lexical fallback; if `INDEX.json` also unreadable, return a structured error. |
| `GetArdWikiPage` unknown `id` | Structured error `{ error, validIds:[…] }`. |
| `anchor` not found | Whole page returned + `note` explaining the miss (not an error). |
| Empty query / no matches | `results: []` (not an error). |
| `k` out of range | Clamp to `1..20`. |

## 9. Testing strategy (TDD at build time)

- **`core.mjs` unit tests (no network):** inject a *fake embedder* so semantic ranking is
  deterministic over a tiny fixture; verify lexical fallback fires when the embedder throws;
  `getArdWikiPage` valid/invalid id, slug/filename resolution, anchor slicing, anchor-miss
  note.
- **`mcp-server.mjs`:** `tools/list` returns both tools with correct schemas; `tools/call`
  round-trips via the SDK's in-memory transport.
- **`cli.mjs`:** `search` and `get` produce the documented JSON shapes; bad args exit non-zero.
- **Optional Ollama-gated integration smoke:** known queries resolve to expected pages
  (federation→`08-federation.md`, trust→`05-identity-and-trust.md`); **skipped** when Ollama
  is absent so CI never depends on it.

## 10. Out of scope (v1 / YAGNI)

- Sub-project 2 (the live ARD client) — separate cycle.
- Remote hosting of the MCP server and pointing the dogfood manifest's illustrative
  `https://mcp.agenticresourcediscovery.example/.../server.json` at a real URL — v1 is local
  **stdio** MCP. (Stretch: once hosted, update that manifest entry to close the dogfood loop.)
- Re-ranking / cross-encoders, multi-page synthesis, write/edit tools — not needed.

## 11. Provenance

The two tool names and the `application/mcp-server+json` cataloging pattern are taken
verbatim from the existing dogfood entry in `ard-wiki/.well-known/ai-catalog.json` (built in
the dossier phase). This spec implements what that entry already advertises.

## 12. Next steps

1. `writing-plans` → produce the implementation plan for `ard-wiki/tools/`.
2. TDD build: `core.mjs` (red→green) → `cli.mjs` → `mcp-server.mjs`.
3. Verify both transports against the on-disk wiki; run the Ollama-gated smoke if Ollama up.
4. (Stretch) host + update the dogfood manifest entry.
