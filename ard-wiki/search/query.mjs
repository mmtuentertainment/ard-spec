// ard-wiki/search/query.mjs
// Semantic retrieval over the ARD wiki. Embeds a query, cosine-ranks the indexed chunks,
// and prints the top hits as  pages/NN-slug.md › heading  + snippet.
// Run:  node query.mjs "how does federation referrals mode work?"
// Env:  OLLAMA_HOST (default http://localhost:11434), ARD_TOPK (default 5)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const idx = JSON.parse(readFileSync(join(HERE, "embeddings.json"), "utf8"));
const OLLAMA = process.env.OLLAMA_HOST || "http://localhost:11434";
const K = Number(process.env.ARD_TOPK || 5);

const q = process.argv.slice(2).join(" ");
if (!q) {
  console.error('Usage: node query.mjs "your question"');
  process.exit(1);
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cos = (a, b) => dot(a, b) / (Math.sqrt(dot(a, a)) * Math.sqrt(dot(b, b)) + 1e-9);

const r = await fetch(`${OLLAMA}/api/embed`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ model: idx.model, input: q }),
});
const qv = (await r.json()).embeddings?.[0];

idx.chunks
  .map((c) => ({ s: cos(qv, c.vector), file: c.file, anchor: c.anchor, text: c.text }))
  .sort((a, b) => b.s - a.s)
  .slice(0, K)
  .forEach((h) =>
    console.log(`\n[${h.s.toFixed(3)}] ${h.file}  ›  ${h.anchor}\n  ${h.text.replace(/\s+/g, " ").slice(0, 240)}…`)
  );
