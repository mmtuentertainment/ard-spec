// ard-wiki/search/build-index.mjs
// Build a semantic search index over the ARD wiki pages using a local Ollama embedding model.
// Run:  node build-index.mjs
// Env:  ARD_EMBED_MODEL (default "nomic-embed-text"), OLLAMA_HOST (default http://localhost:11434)
// Output: embeddings.json (in this folder)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseHeadings } from "./anchors.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = join(HERE, "..", "pages");
const MODEL = process.env.ARD_EMBED_MODEL || "nomic-embed-text"; // <- set to YOUR model
const OLLAMA = process.env.OLLAMA_HOST || "http://localhost:11434";

async function embed(text) {
  const r = await fetch(`${OLLAMA}/api/embed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, input: text }),
  });
  if (!r.ok) throw new Error(`Ollama ${r.status}: ${await r.text()}`);
  const j = await r.json();
  return j.embeddings?.[0] ?? j.embedding; // supports /api/embed and legacy /api/embeddings shape
}

// Split a page into a leading intro chunk plus one chunk per h2/h3 section.
// Segmentation uses raw body offsets (text shape unchanged), while anchors come
// from parseHeadings so they are fence-aware and GitHub-disambiguated. The h2/h3
// parts map 1:1, in document order, to the parseHeadings h2/h3 list.
export function chunkPage(md, file) {
  const title = (md.match(/^title:\s*(.+)$/m)?.[1] || file).trim();
  const body = md.replace(/^---[\s\S]*?---\s*/, ""); // drop YAML front-matter
  const sections = parseHeadings(md).headings.filter((h) => h.level === 2 || h.level === 3);
  const re = /^#{2,3}\s+(.+)$/gm;
  const parts = [];
  let m, last = 0, heading = "(intro)", anchor = "(intro)", si = 0;
  while ((m = re.exec(body))) {
    const seg = body.slice(last, m.index).trim();
    if (seg) parts.push({ heading, anchor, seg });
    const s = sections[si++]; // raw heading text + disambiguated anchor, in order
    heading = m[1].trim();
    anchor = s ? s.anchor : heading;
    last = m.index;
  }
  const tail = body.slice(last).trim();
  if (tail) parts.push({ heading, anchor, seg: tail });
  return parts.map((p, i) => ({
    id: `${file}#${i}`,
    file: `pages/${file}`,
    anchor: p.anchor,
    title,
    text: `${title} — ${p.heading}\n${p.seg}`.slice(0, 4000),
  }));
}

// Side effects (read pages → embed → write embeddings.json) only run when this
// file is executed directly, so it can be imported by tests without firing.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readdirSync(PAGES).filter((f) => f.endsWith(".md")).sort();
  const chunks = files.flatMap((f) => chunkPage(readFileSync(join(PAGES, f), "utf8"), f));
  console.log(`Embedding ${chunks.length} chunks from ${files.length} pages with "${MODEL}"…`);

  let dim = 0;
  for (const c of chunks) {
    c.vector = await embed(c.text);
    dim = c.vector.length;
    process.stdout.write(".");
  }

  writeFileSync(
    join(HERE, "embeddings.json"),
    JSON.stringify({ model: MODEL, dim, created: new Date().toISOString(), count: chunks.length, chunks })
  );
  console.log(`\nWrote embeddings.json (${chunks.length} vectors, dim=${dim})`);
}
