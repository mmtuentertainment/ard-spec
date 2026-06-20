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
