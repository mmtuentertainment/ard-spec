import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createCore } from "../core.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const root = join(HERE, "fixtures");

// Fake embedder aligned with chunk alpha#1 [0.9,0.1,0] so it ranks top.
const alignEmbed = async () => [0.9, 0.1, 0];
const downEmbed = async () => {
  throw new Error("ollama down");
};

test("semantic path ranks by cosine and slugifies anchors", async () => {
  const { searchArdWiki } = createCore({ root, embed: alignEmbed });
  const r = await searchArdWiki("federation modes");
  assert.equal(r.engine, "semantic");
  assert.equal(r.degraded, false);
  assert.equal(r.model, "fake-model");
  assert.equal(r.results[0].file, "01-alpha.md");
  assert.equal(r.results[0].id, "alpha");
  assert.equal(r.results[0].anchor, "section-one");
  assert.equal(r.results[0].score, 100);
  assert.ok(r.results[0].snippet.length > 0);
  // the (intro) chunk surfaces with a null anchor
  assert.ok(r.results.some((x) => x.anchor === null));
});

test("semantic path clamps k to 1..20", async () => {
  const { searchArdWiki } = createCore({ root, embed: alignEmbed });
  assert.equal((await searchArdWiki("x", { k: 0 })).results.length, 1);
  assert.equal((await searchArdWiki("x", { k: 99 })).results.length, 5); // only 5 chunks exist
});

test("lexical fallback fires when the embedder throws", async () => {
  const { searchArdWiki } = createCore({ root, embed: downEmbed });
  const r = await searchArdWiki("federation");
  assert.equal(r.engine, "lexical");
  assert.equal(r.degraded, true);
  assert.equal(r.model, "fake-model"); // embeddings.json still loadable → model reported
  assert.equal(r.results[0].id, "alpha");
  assert.equal(r.results[0].anchor, null);
  assert.equal(r.results[0].score, 100);
  assert.equal(r.results[0].snippet, "Alpha page about federation modes and routing.");
});

test("empty query returns [] without calling the embedder", async () => {
  let called = false;
  const spy = async () => {
    called = true;
    return [1, 0, 0];
  };
  const { searchArdWiki } = createCore({ root, embed: spy });
  const r = await searchArdWiki("   ");
  assert.equal(r.degraded, false);
  assert.deepEqual(r.results, []);
  assert.equal(called, false);
});

test("#4 degraded lexical response carries a reason string when the embedder throws", async () => {
  const boom = async () => {
    throw new Error("kaboom-detail");
  };
  const { searchArdWiki } = createCore({ root, embed: boom });
  const r = await searchArdWiki("federation");
  assert.equal(r.engine, "lexical");
  assert.equal(r.degraded, true);
  assert.equal(typeof r.reason, "string");
  assert.match(r.reason, /kaboom-detail/);
});

test("#4 empty query has NO reason and degraded:false (unchanged)", async () => {
  const boom = async () => {
    throw new Error("should-not-run");
  };
  const { searchArdWiki } = createCore({ root, embed: boom });
  const r = await searchArdWiki("   ");
  assert.equal(r.degraded, false);
  assert.equal(r.reason, undefined);
  assert.deepEqual(r.results, []);
});

test("structured error when both embeddings and INDEX are unreadable", async () => {
  const { searchArdWiki } = createCore({ root: join(HERE, "fixtures", "does-not-exist"), embed: downEmbed });
  const r = await searchArdWiki("federation");
  assert.equal(r.engine, "lexical");
  assert.equal(r.degraded, true);
  assert.equal(r.model, null);
  assert.ok(r.error);
  assert.deepEqual(r.results, []);
});
