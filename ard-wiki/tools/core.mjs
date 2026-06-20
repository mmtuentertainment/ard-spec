// ard-wiki/tools/core.mjs
// Transport-agnostic ARD-wiki tool logic. No knowledge of MCP or CLI.
import { readFileSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { slugify, parseHeadings } from "../search/anchors.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---- pure helpers ----
// slugify lives in ../search/anchors.mjs (shared with build-index); re-export
// so existing `import { slugify } from "../core.mjs"` keeps working.
export { slugify };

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

// ---- path helpers ----
function bareFile(file) {
  return file.replace(/^pages\//, "");
}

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

// ---- factory ----
export function createCore(opts = {}) {
  const root = opts.root || join(HERE, "..");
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
      // #3: accept un-zero-padded numeric ids ("8" → "08", "8-federation" → "08-federation").
      if (num) {
        if (/^\d+$/.test(norm) && Number(norm) === Number(num)) return p;
        const mm = norm.match(/^(\d+)-(.+)$/);
        if (mm && Number(mm[1]) === Number(num) && mm[2] === slug) return p;
      }
    }
    return null;
  }

  function sliceAnchor(md, anchorSlug) {
    // parseHeadings is fence-aware (skips `#` lines inside ``` / ~~~ fences) and
    // assigns GitHub-style disambiguated .anchor values, so duplicate slugs are
    // each independently addressable. (Fixes #1 and #2.)
    const { lines, headings } = parseHeadings(md);
    const start = headings.find((h) => h.anchor === anchorSlug);
    if (!start) return null;
    const next = headings.find((h) => h.line > start.line && h.level <= start.level);
    const end = next ? next.line : lines.length;
    return lines.slice(start.line, end).join("\n").trim();
  }

  function semanticResults(emb, qv, k) {
    return emb.chunks
      .map((c) => ({ c, s: cos(qv, c.vector) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, k)
      .map(({ c, s }) => ({
        id: idFromFile(c.file),
        title: c.title,
        file: bareFile(c.file),
        // chunk.anchor is a disambiguated slug from build-index (e.g. "dup-1");
        // slugify is idempotent on an already-slugged value, so this round-trips
        // into GetArdWikiPage's anchor matcher whether raw or pre-slugged.
        // The "(intro)" sentinel → null (no heading).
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
          // NOTE: INDEX.json has no `tags` field today, so this term is a no-op;
          // `|| []` keeps the spec's tags×3 weight forward-compatible if tags are added.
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
    // #4: capture the semantic failure instead of swallowing it, so a real bug
    // surfaces as a `reason` on the degraded envelope + a stderr diagnostic. The
    // shared lexical code below also serves the empty-query path (no error there),
    // hence the null guard — only attach reason/stderr when an error occurred.
    let semanticError = null;
    if (text !== "") {
      try {
        const emb = getEmbeddings();
        const qv = await embed(text, emb.model);
        return { engine: "semantic", degraded: false, model: emb.model, results: semanticResults(emb, qv, k) };
      } catch (err) {
        semanticError = String((err && err.message) || err);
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
    if (semanticError) {
      process.stderr.write(`[ard-wiki] semantic search degraded to lexical: ${semanticError}\n`);
    }
    return {
      engine: "lexical",
      degraded,
      model: safeModel(),
      ...(semanticError ? { reason: semanticError } : {}),
      results,
    };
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

  return { searchArdWiki, getArdWikiPage };
}

// ---- default instance bindings ----
const _default = createCore();
export const searchArdWiki = (q, o) => _default.searchArdWiki(q, o);
export const getArdWikiPage = (id, o) => _default.getArdWikiPage(id, o);
