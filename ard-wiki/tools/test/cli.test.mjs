import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "cli.mjs");

function run(args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

test("get <id> prints the page JSON and exits 0", () => {
  const r = run(["get", "federation"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.equal(j.id, "federation");
  assert.equal(j.file, "08-federation.md");
  assert.ok(j.markdown.includes("# Federation"));
});

test("get <id> --anchor slices to the section (real heading: 'The three modes')", () => {
  const r = run(["get", "federation", "--anchor", "the-three-modes"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.equal(j.anchor, "the-three-modes");
  assert.equal(j.note, null); // anchor found → no miss note
  assert.ok(j.markdown.startsWith("## The three modes"));
  assert.ok(!j.markdown.includes("## Overview")); // sliced, not the whole page
  assert.ok(!j.markdown.includes("## Referrals Mode example")); // bounded at next h2
});

test("get <id> with a non-existent anchor returns whole page + miss note", () => {
  const r = run(["get", "federation", "--anchor", "the-three-federation-modes"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.match(j.note, /not found/);
  assert.ok(j.markdown.includes("## Overview")); // whole page returned
});

test("get with an unknown id exits 1 with a structured error", () => {
  const r = run(["get", "nope-nope-nope"]);
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.ok(j.error);
  assert.ok(j.validIds.includes("federation"));
});

test("search <q> prints a result envelope and exits 0", () => {
  const r = run(["search", "federation"]);
  assert.equal(r.status, 0);
  const j = JSON.parse(r.stdout);
  assert.ok(["semantic", "lexical"].includes(j.engine));
  assert.ok(Array.isArray(j.results));
  assert.ok(j.results.length >= 1);
  for (const hit of j.results) {
    assert.ok(typeof hit.id === "string");
    assert.ok(typeof hit.title === "string");
    assert.ok(typeof hit.file === "string");
  }
});

test("no subcommand exits 2", () => {
  assert.equal(run([]).status, 2);
});

test("search with no query exits 2", () => {
  assert.equal(run(["search"]).status, 2);
});
