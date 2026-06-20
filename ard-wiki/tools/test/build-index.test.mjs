import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkPage } from "../../search/build-index.mjs";

const md = [
  "---",
  "title: Demo Page",
  "---",
  "",
  "# Demo Page",
  "",
  "Intro prose.",
  "",
  "## Dup",
  "",
  "First dup body.",
  "",
  "```bash",
  "# not a heading",
  "echo hi",
  "```",
  "",
  "## Dup",
  "",
  "Second dup body.",
  "",
].join("\n");

test("chunkPage emits an (intro) chunk plus one chunk per h2/h3", () => {
  const chunks = chunkPage(md, "99-demo.md");
  assert.equal(chunks[0].anchor, "(intro)");
  // two h2 "Dup" sections + intro = 3 chunks
  assert.equal(chunks.length, 3);
  assert.deepEqual(chunks.map((c) => c.id), ["99-demo.md#0", "99-demo.md#1", "99-demo.md#2"]);
  assert.deepEqual(chunks.map((c) => c.file), ["pages/99-demo.md", "pages/99-demo.md", "pages/99-demo.md"]);
});

test("chunkPage assigns disambiguated anchors to duplicate headings", () => {
  const chunks = chunkPage(md, "99-demo.md");
  assert.equal(chunks[1].anchor, "dup");
  assert.equal(chunks[2].anchor, "dup-1");
});

test("chunkPage text keeps the raw heading and section body, fence intact", () => {
  const chunks = chunkPage(md, "99-demo.md");
  // intro chunk
  assert.ok(chunks[0].text.startsWith("Demo Page — (intro)\n"));
  assert.ok(chunks[0].text.includes("Intro prose."));
  // first Dup chunk: raw heading text "Dup", body, fence preserved
  assert.ok(chunks[1].text.startsWith("Demo Page — Dup\n"));
  assert.ok(chunks[1].text.includes("First dup body."));
  assert.ok(chunks[1].text.includes("echo hi"));
  assert.ok(chunks[1].text.includes("```"));
  // second Dup chunk body
  assert.ok(chunks[2].text.includes("Second dup body."));
});
