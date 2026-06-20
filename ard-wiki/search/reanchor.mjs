// ard-wiki/search/reanchor.mjs
// One-shot, deterministic re-labelling of embeddings.json chunk anchors.
//
// It re-derives each page's ordered disambiguated anchors via chunkPage (the
// SAME logic build-index uses) and overwrites ONLY the `anchor` field of each
// existing chunk, matched by id. It does NOT re-embed: every chunk's `text` and
// `vector` are left byte-identical — vectors must stay exactly as committed.
//
// Run once:  node reanchor.mjs
// Safe to re-run (idempotent): a second run produces no diff.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chunkPage } from "./build-index.mjs";
import { slugify } from "./anchors.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = join(HERE, "..", "pages");
const EMB = join(HERE, "embeddings.json");

const obj = JSON.parse(readFileSync(EMB, "utf8"));

// Re-derive ordered chunks per page → map id → new disambiguated anchor.
const files = readdirSync(PAGES).filter((f) => f.endsWith(".md")).sort();
const newAnchorById = new Map();
const newCountByFile = new Map();
for (const f of files) {
  const fresh = chunkPage(readFileSync(join(PAGES, f), "utf8"), f);
  newCountByFile.set(`pages/${f}`, fresh.length);
  for (const c of fresh) newAnchorById.set(c.id, c.anchor);
}

// Old chunk count per file (for the per-file count assertion).
const oldCountByFile = new Map();
for (const c of obj.chunks) oldCountByFile.set(c.file, (oldCountByFile.get(c.file) || 0) + 1);

const seen = new Set();
let changed = 0;
for (const c of obj.chunks) {
  // SAFETY: every existing chunk id is mapped exactly once.
  if (!newAnchorById.has(c.id)) throw new Error(`no new anchor for chunk id ${c.id}`);
  if (seen.has(c.id)) throw new Error(`duplicate chunk id ${c.id}`);
  seen.add(c.id);

  const oldText = c.text;
  const oldVector = c.vector;
  const oldAnchor = c.anchor;
  const next = newAnchorById.get(c.id);

  // SAFETY: the old raw anchor must slugify to the BASE of the new anchor —
  // i.e. new === slugify(old) (first occurrence) or slugify(old)+"-<n>" (a
  // disambiguation suffix). "(intro)" maps to itself. This guards that we
  // matched the right chunk. NB: a trailing "-<n>" can be part of the heading
  // text itself (e.g. "Section 9"), so we compare against slugify(old), not a
  // blind suffix strip.
  const expectedBase = oldAnchor === "(intro)" ? "(intro)" : slugify(oldAnchor);
  const ok = next === expectedBase || next.startsWith(`${expectedBase}-`);
  if (!ok) {
    throw new Error(`anchor base mismatch for ${c.id}: old ${JSON.stringify(oldAnchor)} (base ${JSON.stringify(expectedBase)}) does not match new ${JSON.stringify(next)}`);
  }

  if (next !== oldAnchor) changed++;
  c.anchor = next;

  // SAFETY: text and vector are untouched (reference identity preserved).
  if (c.text !== oldText) throw new Error(`text mutated for ${c.id}`);
  if (c.vector !== oldVector) throw new Error(`vector mutated for ${c.id}`);
}

// SAFETY: every mapped id was consumed and per-file counts are unchanged.
if (seen.size !== newAnchorById.size) {
  throw new Error(`mapped ${newAnchorById.size} ids but consumed ${seen.size}`);
}
for (const [file, oldN] of oldCountByFile) {
  const newN = newCountByFile.get(file);
  if (newN !== oldN) throw new Error(`chunk count changed for ${file}: ${oldN} → ${newN}`);
}

// Rewrite matching the original single-line, no-indent JSON.stringify shape.
writeFileSync(EMB, JSON.stringify(obj));
console.log(`reanchor: ${obj.chunks.length} chunks, ${changed} anchors relabelled, text+vectors untouched`);
