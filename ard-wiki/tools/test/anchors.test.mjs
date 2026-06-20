import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, parseHeadings, disambiguate } from "../../search/anchors.mjs";

test("slugify parity with the old core slugify", () => {
  assert.equal(slugify("The three federation modes"), "the-three-federation-modes");
  assert.equal(slugify("`auto` — server-side federation (default)"), "auto-server-side-federation-default");
  assert.equal(slugify("(intro)"), "intro");
});

test("parseHeadings strips frontmatter and splits CRLF", () => {
  const md = "---\nid: x\n---\r\n# Title\r\n\r\n## Two\r\nbody\r\n";
  const { lines, headings } = parseHeadings(md);
  assert.ok(lines.length > 0);
  assert.deepEqual(headings.map((h) => h.text), ["Title", "Two"]);
});

test("parseHeadings ignores `#` comment lines inside fenced code blocks", () => {
  const md = [
    "# Real H1",
    "## Section",
    "```bash",
    "# this is a shell comment, not a heading",
    "echo hi",
    "```",
    "## After",
  ].join("\n");
  const { headings } = parseHeadings(md);
  assert.deepEqual(headings.map((h) => h.text), ["Real H1", "Section", "After"]);
  // the fenced comment is not present
  assert.ok(!headings.some((h) => h.text.includes("shell comment")));
});

test("parseHeadings tolerates ~~~ fences too", () => {
  const md = ["## A", "~~~", "# not a heading", "~~~", "## B"].join("\n");
  const { headings } = parseHeadings(md);
  assert.deepEqual(headings.map((h) => h.text), ["A", "B"]);
});

test("disambiguate yields slug, slug-1, slug-2 for collisions", () => {
  const heads = [
    { slug: "dup" },
    { slug: "dup" },
    { slug: "dup" },
    { slug: "other" },
  ];
  disambiguate(heads);
  assert.deepEqual(heads.map((h) => h.anchor), ["dup", "dup-1", "dup-2", "other"]);
});

test("parseHeadings sets disambiguated .anchor on duplicate headings", () => {
  const md = ["## Dup", "first body", "## Dup", "second body"].join("\n");
  const { headings } = parseHeadings(md);
  assert.deepEqual(headings.map((h) => h.anchor), ["dup", "dup-1"]);
});
