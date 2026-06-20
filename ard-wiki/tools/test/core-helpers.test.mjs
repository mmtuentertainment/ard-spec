import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, tokenize } from "../core.mjs";

test("slugify lowercases and hyphenates heading text", () => {
  assert.equal(slugify("The three federation modes"), "the-three-federation-modes");
});

test("slugify strips backticks, em-dashes and parens", () => {
  assert.equal(slugify("`auto` — server-side federation (default)"), "auto-server-side-federation-default");
});

test("slugify trims leading/trailing separators", () => {
  assert.equal(slugify("(intro)"), "intro");
  assert.equal(slugify("The `federation` parameter"), "the-federation-parameter");
});

test("tokenize lowercases, splits, drops stopwords and 1-char tokens", () => {
  const t = tokenize("How does ARD federation work?");
  assert.ok(t.includes("federation"));
  assert.ok(t.includes("ard"));
  assert.ok(t.includes("work"));
  assert.ok(!t.includes("how"));
  assert.ok(!t.includes("does"));
});

test("tokenize drops single characters", () => {
  assert.deepEqual(tokenize("a b cd"), ["cd"]);
});
