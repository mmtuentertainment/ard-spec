# ARD Wiki Agent Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real `ard-wiki/tools/` layer — one transport-agnostic `core.mjs` plus thin `cli.mjs` and `mcp-server.mjs` front-ends — that lets any AI agent semantically search the 17 verified ARD wiki pages (`SearchArdWiki`) and fetch exact sections (`GetArdWikiPage`), honouring the illustrative MCP-server entry already advertised in `ard-wiki/.well-known/ai-catalog.json`.

**Architecture:** All logic lives in `core.mjs` (loads `search/embeddings.json` + `INDEX.json` + `pages/`; owns Ollama embed, cosine ranking, lexical fallback, page/anchor resolution). `cli.mjs` and `mcp-server.mjs` are I/O shells that validate input and delegate to core. `core.mjs` is fully testable without any transport or network by injecting a fake embedder and pointing it at a tiny on-disk fixture wiki.

**Tech Stack:** Node ≥18 (built `&` tested on v22, uses global `fetch`), ES modules (`.mjs`), `node:test` + `node:assert/strict` (zero-dep test runner), `@modelcontextprotocol/sdk` + `zod` (only `mcp-server.mjs`), local Ollama running `nomic-embed-text:v1.5` (semantic path only; everything else is offline).

---

## File Structure

All new files live under `ard-wiki/tools/` (the project root is `C:\Users\matth\Desktop\ARD SPEC`):

| File | Responsibility |
|---|---|
| `ard-wiki/tools/core.mjs` | Transport-agnostic logic. `createCore({root,embed,ollamaHost,defaultK})` → `{searchArdWiki,getArdWikiPage}`; default-instance bindings `searchArdWiki`/`getArdWikiPage`; exported pure helpers `slugify`/`tokenize`. Owns embeddings/INDEX loading, cosine ranking, lexical fallback, id/anchor resolution. No MCP/CLI knowledge. |
| `ard-wiki/tools/cli.mjs` | Thin CLI: `node cli.mjs search "<q>" [--k N]` and `node cli.mjs get <id> [--anchor <slug>]`. Prints pretty JSON to stdout; bad args exit non-zero. |
| `ard-wiki/tools/mcp-server.mjs` | Thin MCP stdio server (`@modelcontextprotocol/sdk`). `buildServer(core)` registers the two tools and delegates to core; run directly → stdio transport. No business logic. |
| `ard-wiki/tools/package.json` | `type:module`, `node --test` script, pinned `@modelcontextprotocol/sdk` (≥14-day-old release per the machine supply-chain rule). |
| `ard-wiki/tools/README.md` | Run instructions for both transports + the Ollama requirement. |
| `ard-wiki/tools/.gitignore` | Ignores `node_modules/`. |
| `ard-wiki/tools/test/core-helpers.test.mjs` | Unit tests for `slugify` / `tokenize`. |
| `ard-wiki/tools/test/core-getpage.test.mjs` | Unit tests for `getArdWikiPage` (resolution, anchor slice, miss note, invalid id). |
| `ard-wiki/tools/test/core-search.test.mjs` | Unit tests for `searchArdWiki` (semantic via fake embedder, lexical fallback, empty query, k-clamp, structured error). |
| `ard-wiki/tools/test/cli.test.mjs` | Spawns `cli.mjs` against the real wiki; asserts JSON shapes + exit codes (offline-safe). |
| `ard-wiki/tools/test/mcp-server.test.mjs` | Drives `buildServer` over the SDK in-memory transport: `tools/list` schemas + `tools/call` round-trip (fake core). |
| `ard-wiki/tools/test/fixtures/INDEX.json` | Tiny 2-page index for deterministic core tests. |
| `ard-wiki/tools/test/fixtures/search/embeddings.json` | Tiny 3-chunk, dim-3 embeddings for deterministic cosine tests. |
| `ard-wiki/tools/test/fixtures/pages/01-alpha.md` | Fixture page with H1/H2/H3 for anchor-slice tests. |
| `ard-wiki/tools/test/fixtures/pages/02-beta.md` | Second fixture page. |

**Existing files (UNCHANGED):** `ard-wiki/search/embeddings.json`, `ard-wiki/search/query.mjs`, `ard-wiki/search/build-index.mjs`, `ard-wiki/INDEX.json`, `ard-wiki/pages/*.md`, `ard-wiki/.well-known/ai-catalog.json`.

## Contract reference (from the spec — implement exactly)

`searchArdWiki(query, {k})` → object:

| Case | `engine` | `degraded` | `model` | `results` |
|---|---|---|---|---|
| Semantic path OK | `"semantic"` | `false` | `embeddings.model` | top-k chunk hits, each `{id,title,file,anchor,score,snippet}` (anchor is a slug, or `null` for an `(intro)` chunk) |
| Empty/whitespace query | `"lexical"` | `false` | `model-or-null` | `[]` (no network) |
| Ollama/embeddings fail, INDEX OK | `"lexical"` | `true` | `model-or-null` | top-k page hits, each `{id,title,file,anchor:null,score,snippet:summary}` |
| Ollama/embeddings fail AND INDEX unreadable | `"lexical"` | `true` | `null` | `[]` plus an `error` string |

`getArdWikiPage(id, {anchor})` → `{id,title,file,anchor,markdown,source,note}`; unknown id → `{error, validIds:[…]}`; anchor not found → whole page + `note`.

Output normalisation rules (apply in BOTH front-ends — they just print what core returns):
- `file` is the bare filename (`08-federation.md`), never the `pages/`-prefixed form.
- `id` is the bare slug derived from the filename (`08-federation.md` → `federation`), matching INDEX ids 1:1.
- `anchor` is a slug produced by `slugify()` of the heading text; `(intro)` chunks → `null`.
- `score` = `round(cos*100)` (semantic) or `round(pageScore/topScore*100)` (lexical, relative).
- `source` = `<basename(root)>/<page.file>` → `ard-wiki/pages/08-federation.md` for the real wiki.

---

### Task 0: Scaffold `tools/` + zero-dep package

**Files:**
- Create: `ard-wiki/tools/package.json`
- Create: `ard-wiki/tools/.gitignore`

- [ ] **Step 1: Create a feature branch**

Run:
```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git checkout -b feat/ard-wiki-tools
```
Expected: `Switched to a new branch 'feat/ard-wiki-tools'`

- [ ] **Step 2: Create `ard-wiki/tools/package.json`** (SDK added later in Task 5)

```json
{
  "name": "ard-wiki-tools",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "Agent tools over the ARD wiki: SearchArdWiki + GetArdWikiPage, exposed via MCP and CLI from one shared core.",
  "bin": {
    "ard-wiki": "./cli.mjs"
  },
  "scripts": {
    "test": "node --test",
    "mcp": "node mcp-server.mjs",
    "search": "node cli.mjs search",
    "get": "node cli.mjs get"
  },
  "engines": {
    "node": ">=18"
  }
}
```

- [ ] **Step 3: Create `ard-wiki/tools/.gitignore`**

```gitignore
node_modules/
```

- [ ] **Step 4: Verify the package is valid and the test runner finds nothing yet**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: exits 0 with `tests 0` (no test files yet) — confirms Node's runner works here.

- [ ] **Step 5: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/package.json ard-wiki/tools/.gitignore && git commit -m "chore(tools): scaffold ard-wiki/tools package"
```

---

### Task 1: `core.mjs` pure helpers — `slugify` + `tokenize`

**Files:**
- Create: `ard-wiki/tools/core.mjs`
- Test: `ard-wiki/tools/test/core-helpers.test.mjs`

- [ ] **Step 1: Write the failing test** — create `ard-wiki/tools/test/core-helpers.test.mjs`

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, tokenize } from "../core.mjs";

test("slugify lowercases and hyphenates heading text", () => {
  assert.equal(slugify("The three federation modes"), "the-three-federation-modes");
});

test("slugify strips backticks, em-dashes and parens", () => {
  assert.equal(slugify("`auto` — server-side federation (default)"), "auto-server-side-federation-default");
});

test("slugify trims leading/trailing separators", () => {
  assert.equal(slugify("(intro)"), "intro");
  assert.equal(slugify("The `federation` parameter"), "the-federation-parameter");
});

test("tokenize lowercases, splits, drops stopwords and 1-char tokens", () => {
  const t = tokenize("How does ARD federation work?");
  assert.ok(t.includes("federation"));
  assert.ok(t.includes("ard"));
  assert.ok(t.includes("work"));
  assert.ok(!t.includes("how"));
  assert.ok(!t.includes("does"));
});

test("tokenize drops single characters", () => {
  assert.deepEqual(tokenize("a b cd"), ["cd"]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-helpers.test.mjs`
Expected: FAIL — `Cannot find module '../core.mjs'`.

- [ ] **Step 3: Write minimal implementation** — create `ard-wiki/tools/core.mjs` with the helpers only

```js
// ard-wiki/tools/core.mjs
// Transport-agnostic ARD-wiki tool logic. No knowledge of MCP or CLI.
import { readFileSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---- pure helpers ----
export function slugify(heading) {
  return String(heading)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are",
  "be", "by", "with", "as", "at", "it", "this", "that", "how", "does", "do",
  "what", "why", "which", "into", "from", "you", "your",
]);

export function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-helpers.test.mjs`
Expected: PASS — `tests 5`, `pass 5`, `fail 0`.

- [ ] **Step 5: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/core.mjs ard-wiki/tools/test/core-helpers.test.mjs && git commit -m "feat(tools): add slugify + tokenize helpers (TDD)"
```

---

### Task 2: `core.mjs` — `getArdWikiPage` (resolution, anchor slice, miss note, invalid id)

**Files:**
- Modify: `ard-wiki/tools/core.mjs`
- Create: `ard-wiki/tools/test/fixtures/INDEX.json`
- Create: `ard-wiki/tools/test/fixtures/pages/01-alpha.md`
- Create: `ard-wiki/tools/test/fixtures/pages/02-beta.md`
- Test: `ard-wiki/tools/test/core-getpage.test.mjs`

- [ ] **Step 1: Create fixture `ard-wiki/tools/test/fixtures/INDEX.json`**

```json
{
  "pages": [
    {
      "id": "alpha",
      "file": "pages/01-alpha.md",
      "title": "Alpha Page",
      "summary": "Alpha page about federation modes and routing.",
      "keywords": ["federation", "routing", "auto", "referrals"],
      "answers": ["What are the federation modes?"],
      "anchors": ["Section One", "Section Two"],
      "related": ["beta"]
    },
    {
      "id": "beta",
      "file": "pages/02-beta.md",
      "title": "Beta Page",
      "summary": "Beta page about identity and trust.",
      "keywords": ["trust", "identity", "jws"],
      "answers": ["What is a trust manifest?"],
      "anchors": ["Trust Stuff"],
      "related": ["alpha"]
    }
  ]
}
```

- [ ] **Step 2: Create fixture `ard-wiki/tools/test/fixtures/pages/01-alpha.md`**

```markdown
---
id: alpha
title: Alpha Page
---

# Alpha Page

Intro text about the alpha page.

## Section One

Content of section one.

### Sub A

Nested subsection content.

## Section Two

Content of section two.
```

- [ ] **Step 3: Create fixture `ard-wiki/tools/test/fixtures/pages/02-beta.md`**

```markdown
---
id: beta
title: Beta Page
---

# Beta Page

## Trust Stuff

Trust content here.
```

- [ ] **Step 4: Write the failing test** — create `ard-wiki/tools/test/core-getpage.test.mjs`

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createCore } from "../core.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const root = join(HERE, "fixtures");
const { getArdWikiPage } = createCore({ root });

test("getArdWikiPage returns the whole page by id", () => {
  const r = getArdWikiPage("alpha");
  assert.equal(r.id, "alpha");
  assert.equal(r.title, "Alpha Page");
  assert.equal(r.file, "01-alpha.md");
  assert.equal(r.anchor, null);
  assert.equal(r.note, null);
  assert.equal(r.source, "fixtures/pages/01-alpha.md");
  assert.ok(r.markdown.includes("# Alpha Page"));
  assert.ok(r.markdown.includes("## Section Two"));
});

test("getArdWikiPage resolves numeric prefix, filename, and .md form", () => {
  assert.equal(getArdWikiPage("01").id, "alpha");
  assert.equal(getArdWikiPage("01-alpha").id, "alpha");
  assert.equal(getArdWikiPage("01-alpha.md").id, "alpha");
  assert.equal(getArdWikiPage("ALPHA").id, "alpha");
});

test("getArdWikiPage slices to the requested anchor section (incl. nested headings)", () => {
  const r = getArdWikiPage("alpha", { anchor: "section-one" });
  assert.equal(r.anchor, "section-one");
  assert.equal(r.note, null);
  assert.ok(r.markdown.startsWith("## Section One"));
  assert.ok(r.markdown.includes("### Sub A"));
  assert.ok(!r.markdown.includes("## Section Two"));
});

test("getArdWikiPage with an unknown anchor returns whole page + note", () => {
  const r = getArdWikiPage("alpha", { anchor: "no-such-anchor" });
  assert.ok(r.markdown.includes("# Alpha Page"));
  assert.ok(r.markdown.includes("## Section Two"));
  assert.match(r.note, /no-such-anchor/);
});

test("getArdWikiPage with an unknown id returns a structured error + validIds", () => {
  const r = getArdWikiPage("does-not-exist");
  assert.ok(r.error);
  assert.deepEqual(r.validIds, ["alpha", "beta"]);
});
```

- [ ] **Step 5: Run test to verify it fails**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-getpage.test.mjs`
Expected: FAIL — `createCore` is not exported / not a function.

- [ ] **Step 6: Write minimal implementation** — append to `ard-wiki/tools/core.mjs`

```js
// ---- path helpers ----
function bareFile(file) {
  return file.replace(/^pages\//, "");
}

// ---- factory ----
export function createCore(opts = {}) {
  const root = opts.root || join(HERE, "..");

  function getIndex() {
    // read fresh each call so lexical/resolution track live INDEX metadata
    return JSON.parse(readFileSync(join(root, "INDEX.json"), "utf8"));
  }

  function resolvePage(index, id) {
    const norm = String(id ?? "")
      .trim()
      .toLowerCase()
      .replace(/^\.?\//, "")
      .replace(/^pages\//, "");
    for (const p of index.pages) {
      const bare = bareFile(p.file);
      const noext = bare.replace(/\.md$/, "");
      const num = bare.match(/^(\d+)-/)?.[1] || "";
      const slug = noext.replace(/^\d+-/, "");
      const cands = new Set(
        [p.id, bare, noext, num, slug].filter(Boolean).map((s) => String(s).toLowerCase())
      );
      if (cands.has(norm)) return p;
    }
    return null;
  }

  function sliceAnchor(md, anchorSlug) {
    const body = md.replace(/^---[\s\S]*?---\s*/, "");
    const lines = body.split(/\r?\n/);
    const headings = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
      if (m) headings.push({ i, level: m[1].length, slug: slugify(m[2]) });
    }
    const start = headings.find((h) => h.slug === anchorSlug);
    if (!start) return null;
    const next = headings.find((h) => h.i > start.i && h.level <= start.level);
    const end = next ? next.i : lines.length;
    return lines.slice(start.i, end).join("\n").trim();
  }

  function getArdWikiPage(id, options = {}) {
    const anchor = options.anchor;
    let index;
    try {
      index = getIndex();
    } catch (e) {
      return { error: `index unavailable: ${e.message}`, validIds: [] };
    }
    const page = resolvePage(index, id);
    if (!page) {
      return { error: `unknown id: ${String(id)}`, validIds: index.pages.map((p) => p.id) };
    }
    const md = readFileSync(join(root, page.file), "utf8");
    const source = `${basename(root)}/${page.file}`;
    const base = { id: page.id, title: page.title, file: bareFile(page.file) };
    if (!anchor) return { ...base, anchor: null, markdown: md, source, note: null };
    const section = sliceAnchor(md, anchor);
    if (section == null) {
      return { ...base, anchor, markdown: md, source, note: `anchor "${anchor}" not found; returning whole page` };
    }
    return { ...base, anchor, markdown: section, source, note: null };
  }

  return { getArdWikiPage };
}

// ---- default instance bindings ----
const _default = createCore();
export const getArdWikiPage = (id, o) => _default.getArdWikiPage(id, o);
```

- [ ] **Step 7: Run test to verify it passes**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-getpage.test.mjs`
Expected: PASS — `tests 5`, `pass 5`.

- [ ] **Step 8: Run the whole suite to confirm no regressions**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: PASS — helpers + getpage tests all green.

- [ ] **Step 9: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/core.mjs ard-wiki/tools/test/core-getpage.test.mjs ard-wiki/tools/test/fixtures && git commit -m "feat(tools): add getArdWikiPage with id/anchor resolution (TDD)"
```

---

### Task 3: `core.mjs` — `searchArdWiki` (semantic + lexical fallback + empty + clamp + error)

**Files:**
- Modify: `ard-wiki/tools/core.mjs`
- Create: `ard-wiki/tools/test/fixtures/search/embeddings.json`
- Test: `ard-wiki/tools/test/core-search.test.mjs`

- [ ] **Step 1: Create fixture `ard-wiki/tools/test/fixtures/search/embeddings.json`** (dim-3, 3 chunks — deterministic cosine)

```json
{
  "model": "fake-model",
  "dim": 3,
  "created": "2026-06-20T00:00:00Z",
  "count": 3,
  "chunks": [
    {
      "id": "01-alpha.md#0",
      "file": "pages/01-alpha.md",
      "anchor": "(intro)",
      "title": "Alpha Page",
      "text": "Alpha Page — (intro)\nAlpha intro about federation routing.",
      "vector": [1, 0, 0]
    },
    {
      "id": "01-alpha.md#1",
      "file": "pages/01-alpha.md",
      "anchor": "Section One",
      "title": "Alpha Page",
      "text": "Alpha Page — Section One\nThe federation modes are auto, referrals, and none.",
      "vector": [0.9, 0.1, 0]
    },
    {
      "id": "02-beta.md#0",
      "file": "pages/02-beta.md",
      "anchor": "Trust Stuff",
      "title": "Beta Page",
      "text": "Beta Page — Trust Stuff\nIdentity and trust manifest details.",
      "vector": [0, 1, 0]
    }
  ]
}
```

- [ ] **Step 2: Write the failing test** — create `ard-wiki/tools/test/core-search.test.mjs`

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createCore } from "../core.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const root = join(HERE, "fixtures");

// Fake embedder aligned with chunk alpha#1 [0.9,0.1,0] so it ranks top.
const alignEmbed = async () => [0.9, 0.1, 0];
const downEmbed = async () => {
  throw new Error("ollama down");
};

test("semantic path ranks by cosine and slugifies anchors", async () => {
  const { searchArdWiki } = createCore({ root, embed: alignEmbed });
  const r = await searchArdWiki("federation modes");
  assert.equal(r.engine, "semantic");
  assert.equal(r.degraded, false);
  assert.equal(r.model, "fake-model");
  assert.equal(r.results[0].file, "01-alpha.md");
  assert.equal(r.results[0].id, "alpha");
  assert.equal(r.results[0].anchor, "section-one");
  assert.equal(r.results[0].score, 100);
  assert.ok(r.results[0].snippet.length > 0);
  // the (intro) chunk surfaces with a null anchor
  assert.ok(r.results.some((x) => x.anchor === null));
});

test("semantic path clamps k to 1..20", async () => {
  const { searchArdWiki } = createCore({ root, embed: alignEmbed });
  assert.equal((await searchArdWiki("x", { k: 0 })).results.length, 1);
  assert.equal((await searchArdWiki("x", { k: 99 })).results.length, 3); // only 3 chunks exist
});

test("lexical fallback fires when the embedder throws", async () => {
  const { searchArdWiki } = createCore({ root, embed: downEmbed });
  const r = await searchArdWiki("federation");
  assert.equal(r.engine, "lexical");
  assert.equal(r.degraded, true);
  assert.equal(r.model, "fake-model"); // embeddings.json still loadable → model reported
  assert.equal(r.results[0].id, "alpha");
  assert.equal(r.results[0].anchor, null);
  assert.equal(r.results[0].score, 100);
  assert.equal(r.results[0].snippet, "Alpha page about federation modes and routing.");
});

test("empty query returns [] without calling the embedder", async () => {
  let called = false;
  const spy = async () => {
    called = true;
    return [1, 0, 0];
  };
  const { searchArdWiki } = createCore({ root, embed: spy });
  const r = await searchArdWiki("   ");
  assert.equal(r.degraded, false);
  assert.deepEqual(r.results, []);
  assert.equal(called, false);
});

test("structured error when both embeddings and INDEX are unreadable", async () => {
  const { searchArdWiki } = createCore({ root: join(HERE, "fixtures", "does-not-exist"), embed: downEmbed });
  const r = await searchArdWiki("federation");
  assert.equal(r.engine, "lexical");
  assert.equal(r.degraded, true);
  assert.equal(r.model, null);
  assert.ok(r.error);
  assert.deepEqual(r.results, []);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-search.test.mjs`
Expected: FAIL — `searchArdWiki` is not returned by `createCore`.

- [ ] **Step 4: Write minimal implementation.** First, add the module-level helpers. Insert these **after** the `bareFile` function and **before** `export function createCore`:

```js
function idFromFile(file) {
  return bareFile(file).replace(/^\d+-/, "").replace(/\.md$/, "");
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cos = (a, b) => dot(a, b) / (Math.sqrt(dot(a, a)) * Math.sqrt(dot(b, b)) + 1e-9);

function clampK(k, fallback) {
  const n = Math.floor(Number(k));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(20, n));
}

async function ollamaEmbed(text, model, host) {
  const r = await fetch(`${host}/api/embed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, input: text }),
  });
  if (!r.ok) throw new Error(`Ollama ${r.status}`);
  const j = await r.json();
  const v = j.embeddings?.[0];
  if (!Array.isArray(v)) throw new Error("no embedding in Ollama response");
  return v;
}
```

- [ ] **Step 5: Wire search into `createCore`.** Inside `createCore`, **after** the `const root = ...` line, add the config + embeddings loaders:

```js
  const ollamaHost = opts.ollamaHost || process.env.OLLAMA_HOST || "http://localhost:11434";
  const defaultK = clampK(opts.defaultK ?? process.env.ARD_TOPK ?? 5, 5);
  const embed = opts.embed || ((text, model) => ollamaEmbed(text, model, ollamaHost));

  let _emb;
  function getEmbeddings() {
    if (_emb === undefined) {
      _emb = JSON.parse(readFileSync(join(root, "search", "embeddings.json"), "utf8"));
    }
    return _emb;
  }
  function safeModel() {
    try {
      return getEmbeddings().model ?? null;
    } catch {
      return null;
    }
  }
```

- [ ] **Step 6: Add the ranking + search functions.** Inside `createCore`, **after** `sliceAnchor` (and before `getArdWikiPage`), add:

```js
  function semanticResults(emb, qv, k) {
    return emb.chunks
      .map((c) => ({ c, s: cos(qv, c.vector) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, k)
      .map(({ c, s }) => ({
        id: idFromFile(c.file),
        title: c.title,
        file: bareFile(c.file),
        anchor: c.anchor === "(intro)" ? null : slugify(c.anchor),
        score: Math.round(s * 100),
        snippet: c.text.replace(/\s+/g, " ").trim().slice(0, 240),
      }));
  }

  function fieldScore(qtokens, value) {
    const text = Array.isArray(value) ? value.join(" ") : value || "";
    const fset = new Set(tokenize(text));
    let hits = 0;
    for (const t of qtokens) if (fset.has(t)) hits++;
    return hits;
  }

  function lexicalResults(index, query, k) {
    const qtokens = [...new Set(tokenize(query))];
    if (qtokens.length === 0) return [];
    const scored = index.pages
      .map((p) => ({
        p,
        score:
          5 * fieldScore(qtokens, p.title) +
          4 * fieldScore(qtokens, p.keywords) +
          3 * fieldScore(qtokens, p.tags || []) +
          3 * fieldScore(qtokens, p.answers) +
          1 * fieldScore(qtokens, p.summary),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
    const top = scored[0]?.score || 1;
    return scored.map(({ p, score }) => ({
      id: p.id,
      title: p.title,
      file: bareFile(p.file),
      anchor: null,
      score: Math.round((score / top) * 100),
      snippet: p.summary,
    }));
  }

  async function searchArdWiki(query, options = {}) {
    const k = clampK(options.k ?? defaultK, defaultK);
    const text = String(query ?? "").trim();
    if (text !== "") {
      try {
        const emb = getEmbeddings();
        const qv = await embed(text, emb.model);
        return { engine: "semantic", degraded: false, model: emb.model, results: semanticResults(emb, qv, k) };
      } catch {
        // fall through to lexical fallback
      }
    }
    const degraded = text !== "";
    let index;
    try {
      index = getIndex();
    } catch (e) {
      return { engine: "lexical", degraded: true, model: null, error: `index unavailable: ${e.message}`, results: [] };
    }
    const results = text === "" ? [] : lexicalResults(index, text, k);
    return { engine: "lexical", degraded, model: safeModel(), results };
  }
```

- [ ] **Step 7: Export search from the factory + default instance.** Change the factory's return from `return { getArdWikiPage };` to:

```js
  return { searchArdWiki, getArdWikiPage };
```

and add a default binding after the existing `getArdWikiPage` default export line:

```js
export const searchArdWiki = (q, o) => _default.searchArdWiki(q, o);
```

- [ ] **Step 8: Run test to verify it passes**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/core-search.test.mjs`
Expected: PASS — `tests 5`, `pass 5`.

- [ ] **Step 9: Run the whole suite**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: PASS — helpers + getpage + search all green (15 tests).

- [ ] **Step 10: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/core.mjs ard-wiki/tools/test/core-search.test.mjs ard-wiki/tools/test/fixtures/search && git commit -m "feat(tools): add searchArdWiki hybrid semantic+lexical (TDD)"
```

---

### Task 4: `cli.mjs` — thin CLI over core

**Files:**
- Create: `ard-wiki/tools/cli.mjs`
- Test: `ard-wiki/tools/test/cli.test.mjs`

- [ ] **Step 1: Write the failing test** — create `ard-wiki/tools/test/cli.test.mjs` (spawns the CLI against the real wiki; offline-safe — `get` needs no Ollama, `search` falls back to lexical)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "cli.mjs");

function run(args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

test("get <id> prints the page JSON and exits 0", () => {
  const r = run(["get", "federation"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.equal(j.id, "federation");
  assert.equal(j.file, "08-federation.md");
  assert.ok(j.markdown.includes("# Federation"));
});

test("get <id> --anchor slices to the section", () => {
  const r = run(["get", "federation", "--anchor", "the-three-federation-modes"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.equal(j.anchor, "the-three-federation-modes");
  assert.ok(j.markdown.includes("The three federation modes"));
  assert.ok(!j.markdown.includes("## Overview"));
});

test("get with an unknown id exits 1 with a structured error", () => {
  const r = run(["get", "nope-nope-nope"]);
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.ok(j.error);
  assert.ok(j.validIds.includes("federation"));
});

test("search <q> prints a result envelope and exits 0", () => {
  const r = run(["search", "federation"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.ok(["semantic", "lexical"].includes(j.engine));
  assert.ok(Array.isArray(j.results));
  assert.ok(j.results.length >= 1);
  for (const hit of j.results) {
    assert.ok(typeof hit.id === "string");
    assert.ok(typeof hit.title === "string");
    assert.ok(typeof hit.file === "string");
  }
});

test("no subcommand exits 2", () => {
  assert.equal(run([]).status, 2);
});

test("search with no query exits 2", () => {
  assert.equal(run(["search"]).status, 2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/cli.test.mjs`
Expected: FAIL — `cli.mjs` cannot be found / non-zero spawn for every case.

- [ ] **Step 3: Write minimal implementation** — create `ard-wiki/tools/cli.mjs`

```js
#!/usr/bin/env node
// ard-wiki/tools/cli.mjs — thin CLI over core.mjs. Prints pretty JSON to stdout.
// Usage:
//   node cli.mjs search "<query>" [--k N]
//   node cli.mjs get <id> [--anchor <slug>]
import { searchArdWiki, getArdWikiPage } from "./core.mjs";

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--k") flags.k = args[++i];
    else if (a === "--anchor") flags.anchor = args[++i];
    else positional.push(a);
  }
  return { flags, positional };
}

function print(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + "\n");
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const { flags, positional } = parseFlags(rest);

  if (cmd === "search") {
    const query = positional.join(" ");
    if (!query) {
      process.stderr.write('Usage: node cli.mjs search "<query>" [--k N]\n');
      return 2;
    }
    print(await searchArdWiki(query, { k: flags.k }));
    return 0;
  }

  if (cmd === "get") {
    const id = positional[0];
    if (!id) {
      process.stderr.write("Usage: node cli.mjs get <id> [--anchor <slug>]\n");
      return 2;
    }
    const out = getArdWikiPage(id, { anchor: flags.anchor });
    print(out);
    return out && out.error ? 1 : 0;
  }

  process.stderr.write("Usage: node cli.mjs <search|get> ...\n");
  return 2;
}

main(process.argv.slice(2))
  .then((code) => process.exit(code))
  .catch((e) => {
    process.stderr.write(String(e?.stack || e) + "\n");
    process.exit(1);
  });
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/cli.test.mjs`
Expected: PASS — `tests 6`, `pass 6`. (If `search` hits a live Ollama it reports `engine:"semantic"`; if not, `engine:"lexical"` — the test accepts either.)

- [ ] **Step 5: Run the whole suite**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: PASS — all core + cli tests green.

- [ ] **Step 6: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/cli.mjs ard-wiki/tools/test/cli.test.mjs && git commit -m "feat(tools): add CLI front-end (TDD)"
```

---

### Task 5: `mcp-server.mjs` — thin MCP stdio server

**Files:**
- Modify: `ard-wiki/tools/package.json` (add pinned `@modelcontextprotocol/sdk`)
- Create: `ard-wiki/tools/mcp-server.mjs`
- Test: `ard-wiki/tools/test/mcp-server.test.mjs`

- [ ] **Step 1: Pick an SDK version whose release is ≥14 days old, then install.** Per the machine supply-chain rule (no package version younger than 14 days), inspect publish dates first:

Run:
```bash
cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && npm view @modelcontextprotocol/sdk time --json
```
Choose the **highest** version whose timestamp is on or before **2026-06-06** (14 days before today, 2026-06-20). Then install that exact version (replace `X.Y.Z`):
```bash
cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && npm install --save-exact @modelcontextprotocol/sdk@X.Y.Z
```
Expected: `package.json` now has `"dependencies": { "@modelcontextprotocol/sdk": "X.Y.Z" }` (exact pin) and `node_modules/` + `package-lock.json` exist. `zod` arrives as a transitive dep of the SDK.

- [ ] **Step 2: Confirm the SDK surface this plan assumes.** The implementation below uses `McpServer.registerTool`, `StdioServerTransport`, `InMemoryTransport.createLinkedPair`, and `Client`. Verify they exist in the installed version:

Run:
```bash
cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node -e "import('@modelcontextprotocol/sdk/server/mcp.js').then(m=>console.log('McpServer', typeof m.McpServer)); import('@modelcontextprotocol/sdk/inMemory.js').then(m=>console.log('InMemoryTransport', typeof m.InMemoryTransport)); import('@modelcontextprotocol/sdk/client/index.js').then(m=>console.log('Client', typeof m.Client));"
```
Expected: all three print `function`. If `registerTool` is absent on this version, fall back to `server.tool(name, zodShape, handler)` (older API) — same handler body — and proceed.

- [ ] **Step 3: Write the failing test** — create `ard-wiki/tools/test/mcp-server.test.mjs`

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildServer } from "../mcp-server.mjs";

async function connect(core) {
  const server = buildServer(core);
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverT), client.connect(clientT)]);
  return client;
}

test("tools/list returns both tools with input schemas", async () => {
  const client = await connect({ searchArdWiki: async () => ({}), getArdWikiPage: () => ({}) });
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ["GetArdWikiPage", "SearchArdWiki"]);
  const search = tools.find((t) => t.name === "SearchArdWiki");
  assert.ok(search.inputSchema.properties.query);
  assert.ok(search.inputSchema.properties.k);
  const get = tools.find((t) => t.name === "GetArdWikiPage");
  assert.ok(get.inputSchema.properties.id);
  assert.ok(get.inputSchema.properties.anchor);
});

test("tools/call delegates to core and round-trips JSON", async () => {
  const fakeSearch = async (q, o) => ({ engine: "semantic", degraded: false, model: "m", results: [{ id: "x", echoQuery: q, echoK: o?.k }] });
  const fakeGet = (id, o) => ({ id, title: "T", file: "f", anchor: o?.anchor ?? null, markdown: "# T", source: "s", note: null });
  const client = await connect({ searchArdWiki: fakeSearch, getArdWikiPage: fakeGet });

  const sres = await client.callTool({ name: "SearchArdWiki", arguments: { query: "hello", k: 3 } });
  const sjson = JSON.parse(sres.content[0].text);
  assert.equal(sjson.engine, "semantic");
  assert.equal(sjson.results[0].echoQuery, "hello");
  assert.equal(sjson.results[0].echoK, 3);

  const gres = await client.callTool({ name: "GetArdWikiPage", arguments: { id: "federation", anchor: "a" } });
  const gjson = JSON.parse(gres.content[0].text);
  assert.equal(gjson.id, "federation");
  assert.equal(gjson.anchor, "a");
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/mcp-server.test.mjs`
Expected: FAIL — `mcp-server.mjs` cannot be found / `buildServer` undefined.

- [ ] **Step 5: Write minimal implementation** — create `ard-wiki/tools/mcp-server.mjs`

```js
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
        anchor: z.string().optional().describe("Optional heading slug to slice to (e.g. 'the-three-federation-modes')"),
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
```

- [ ] **Step 6: Run test to verify it passes**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test test/mcp-server.test.mjs`
Expected: PASS — `tests 2`, `pass 2`. (If `listTools()` returns `inputSchema` without `.properties` on this SDK version, adjust the assertion to read the SDK's shape — but v1.x emits standard JSON Schema with `properties`.)

- [ ] **Step 7: Run the whole suite**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: PASS — all tests green (core + cli + mcp).

- [ ] **Step 8: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/mcp-server.mjs ard-wiki/tools/test/mcp-server.test.mjs ard-wiki/tools/package.json ard-wiki/tools/package-lock.json && git commit -m "feat(tools): add MCP stdio server front-end (TDD)"
```

---

### Task 6: README + full verification (+ optional Ollama smoke)

**Files:**
- Create: `ard-wiki/tools/README.md`

- [ ] **Step 1: Create `ard-wiki/tools/README.md`**

````markdown
# ARD Wiki Agent Tools

Two tools over the 17 verified ARD wiki pages, exposed via **MCP** and a **CLI** from one shared `core.mjs`:

- **`SearchArdWiki`** — semantic search (cosine over `../search/embeddings.json`) with automatic **lexical fallback** (term-overlap over `../INDEX.json`) when Ollama is unavailable. Always reports which `engine` ran.
- **`GetArdWikiPage`** — fetch a full page, or one section by anchor slug. Needs no Ollama.

## Requirements

- **Node ≥18** (uses global `fetch`). Developed on Node 22.
- **Ollama** running `nomic-embed-text:v1.5` at `OLLAMA_HOST` — *only* for the semantic path. The lexical fallback and `GetArdWikiPage` need nothing.
- The MCP server needs `@modelcontextprotocol/sdk`: run `npm install` in this folder. `core.mjs` and `cli.mjs` are dependency-free.

## CLI

```bash
node cli.mjs search "how does referrals federation work?" --k 5
node cli.mjs get federation --anchor the-three-federation-modes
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

## Tests

```bash
npm test     # node --test — core (fake embedder, offline) + cli + mcp
```
Search/get CLI tests run offline (lexical fallback / no Ollama). There is no network-dependent test in the suite.
````

- [ ] **Step 2: Run the full suite one final time and capture the summary**

Run: `cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node --test`
Expected: PASS — report the totals (e.g. `tests 18`, `pass 18`, `fail 0`).

- [ ] **Step 3: Smoke-test both transports against the REAL wiki (offline)**

Run:
```bash
cd "C:/Users/matth/Desktop/ARD SPEC/ard-wiki/tools" && node cli.mjs get federation --anchor the-three-federation-modes && node cli.mjs search "federation referrals" --k 3
```
Expected: `get` prints the federation section markdown; `search` prints a result envelope (`engine:"semantic"` if Ollama is up, else `engine:"lexical"`, `degraded:true`) with ≥1 result.

- [ ] **Step 4: (Optional) Ollama-gated integration smoke — skip if Ollama is down.** First check Ollama, then run a known-answer query:

```bash
curl -s http://localhost:11434/api/tags >/dev/null 2>&1 && node -e "import('./core.mjs').then(async ({searchArdWiki})=>{const r=await searchArdWiki('how does federation referrals mode work?',{k:3});console.log(r.engine, r.results[0]?.file);})" || echo "Ollama down — semantic smoke skipped (expected; lexical fallback already covered)"
```
Expected (Ollama up): `semantic 08-federation.md`. Expected (Ollama down): the skip message. Either is a pass — the suite never depends on Ollama.

- [ ] **Step 5: Commit**

```bash
cd "C:/Users/matth/Desktop/ARD SPEC" && git add ard-wiki/tools/README.md && git commit -m "docs(tools): add README for both transports"
```

---

## Self-Review

**Spec coverage** (each §-section of `2026-06-20-ard-wiki-agent-tools-design.md` → task):
- §3 Architecture (core/mcp/cli/package/README) → Tasks 0–6 create exactly those files; `query.mjs` `dot`/`cos` lifted into `core.mjs` (Task 3); `query.mjs` left unchanged.
- §4 Tool contracts (SearchArdWiki / GetArdWikiPage I/O) → Tasks 2–3 implement the exact shapes; contract table at top of plan.
- §5 Hybrid retrieval (semantic → lexical fallback, weights `title×5 keywords×4 tags×3 answers×3 summary×1`, relative lexical score, cross-engine note) → Task 3 (`tags` read defensively as `p.tags || []` since INDEX has no `tags` field — documented).
- §6 Data flow (search → get citation) → Tasks 3 + 2; README documents index freshness.
- §7 Dependencies (Node≥18, Ollama optional, single pinned SDK ≥14-day rule, env knobs) → Task 5 Step 1 enforces the supply-chain rule; README lists env.
- §8 Error/edge cases (Ollama down→lexical/never throws; embeddings corrupt→lexical→error if INDEX also dead; unknown id→error+validIds; anchor miss→whole page+note; empty→[]; k clamp) → Tasks 2–3 each have a dedicated test.
- §9 Testing strategy (core unit w/ fake embedder; mcp in-memory transport; cli JSON shapes + non-zero on bad args; optional Ollama-gated smoke that skips) → Tasks 2–6 mirror it 1:1.
- §10 Out of scope (sub-project 2, remote hosting, re-ranking) → not built. ✔
- §11–12 Provenance/next-steps → tool names match the dogfood manifest `capabilities:["SearchArdWiki","GetArdWikiPage"]`.

**Placeholder scan:** no `TBD`/`handle edge cases`/"write tests for the above" — every code + test block is complete.

**Type/name consistency:** `createCore`, `searchArdWiki`, `getArdWikiPage`, `slugify`, `tokenize`, `bareFile`, `idFromFile`, `clampK`, `semanticResults`, `lexicalResults`, `fieldScore`, `resolvePage`, `sliceAnchor`, `getEmbeddings`, `safeModel`, `getIndex`, `ollamaEmbed`, `buildServer` are used identically across Tasks 1–6. Result-object keys (`engine,degraded,model,results,error` / `id,title,file,anchor,markdown,source,note,validIds`) match the contract table and every test.
