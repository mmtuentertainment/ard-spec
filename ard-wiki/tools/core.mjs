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
