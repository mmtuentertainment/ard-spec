// ard-wiki/search/anchors.mjs
// Pure, dependency-free heading/anchor parsing shared by the search index
// builder and the runtime tools. Fence-aware and GitHub-style disambiguating.

// Slug a heading the GitHub way: lowercase, non-alphanumerics → "-", trim "-".
// Idempotent on an already-slugged string.
export function slugify(heading) {
  return String(heading)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// GitHub-style disambiguation: first occurrence of a base slug keeps it; each
// later collision gets "-1", "-2", … . Mutates and returns the array.
export function disambiguate(headings) {
  const seen = new Map();
  for (const h of headings) {
    const n = seen.get(h.slug) || 0;
    h.anchor = n === 0 ? h.slug : `${h.slug}-${n}`;
    seen.set(h.slug, n + 1);
  }
  return headings;
}

// Parse a markdown document into { lines, headings }.
//  - lines: frontmatter stripped, then split on \r?\n (handles CRLF pages).
//  - headings: every REAL heading (not inside a ``` / ~~~ fence), each
//    { line, level, text, slug, anchor } with `line` the index into `lines`.
export function parseHeadings(markdown) {
  const lines = String(markdown).replace(/^---[\s\S]*?---\s*/, "").split(/\r?\n/);
  const headings = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) {
      inFence = !inFence; // fence delimiter lines are never headings
      continue;
    }
    if (inFence) continue;
    const m = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (m) {
      const text = m[2];
      headings.push({ line: i, level: m[1].length, text, slug: slugify(text) });
    }
  }
  return { lines, headings: disambiguate(headings) };
}
