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
  assert.deepEqual(r.validIds, ["alpha", "beta", "gamma"]);
});
