import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createCore } from "../core.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const root = join(HERE, "fixtures");

// #1 — fence-aware slicing: a `#` comment inside a ``` fence must NOT terminate
// the section. The slice should keep the closing fence and the prose after it.
test("#1 fenced `#` comment does not truncate the section", () => {
  const { getArdWikiPage } = createCore({ root });
  const r = getArdWikiPage("gamma", { anchor: "fenced-section" });
  assert.equal(r.note, null);
  assert.ok(r.markdown.startsWith("## Fenced Section"));
  // content that lives AFTER the in-fence `#` comment line
  assert.ok(r.markdown.includes('echo "after the comment line"'), "echo line kept");
  assert.ok(r.markdown.includes("After the fence prose lives here."), "post-fence prose kept");
  // bounded at the next real h2
  assert.ok(!r.markdown.includes("## Dup"));
});

// #2 — duplicate heading slugs are independently addressable.
test("#2 dup-1 resolves to the SECOND Dup section; dup to the FIRST", () => {
  const { getArdWikiPage } = createCore({ root });
  const first = getArdWikiPage("gamma", { anchor: "dup" });
  assert.equal(first.note, null);
  assert.ok(first.markdown.includes("UNIQUE_FIRST_MARKER"));
  assert.ok(!first.markdown.includes("UNIQUE_SECOND_MARKER"));

  const second = getArdWikiPage("gamma", { anchor: "dup-1" });
  assert.equal(second.note, null);
  assert.ok(second.markdown.includes("UNIQUE_SECOND_MARKER"));
  assert.ok(!second.markdown.includes("UNIQUE_FIRST_MARKER"));
});

// #2 round-trip — search emits anchor:'dup-1', and feeding it back into
// getArdWikiPage returns the second Dup section.
test("#2 search→get round-trip resolves the disambiguated anchor", async () => {
  // align the embedder to gamma 'dup-1' chunk vector [0,0,1]
  const alignDup1 = async () => [0, 0, 1];
  const { searchArdWiki, getArdWikiPage } = createCore({ root, embed: alignDup1 });
  const r = await searchArdWiki("second dup");
  assert.equal(r.engine, "semantic");
  const top = r.results[0];
  assert.equal(top.id, "gamma");
  assert.equal(top.anchor, "dup-1");
  const page = getArdWikiPage(top.id, { anchor: top.anchor });
  assert.equal(page.note, null);
  assert.ok(page.markdown.includes("UNIQUE_SECOND_MARKER"));
});

// #3 — un-zero-padded numeric ids resolve. Fixtures are 01/02/03.
test("#3 un-padded numeric and <n>-<slug> ids resolve", () => {
  const { getArdWikiPage } = createCore({ root });
  assert.equal(getArdWikiPage("1").id, "alpha");
  assert.equal(getArdWikiPage("1-alpha").id, "alpha");
  assert.equal(getArdWikiPage("3").id, "gamma");
  assert.equal(getArdWikiPage("3-gamma").id, "gamma");
  // existing zero-padded forms still work
  assert.equal(getArdWikiPage("01").id, "alpha");
  assert.equal(getArdWikiPage("01-alpha").id, "alpha");
});
