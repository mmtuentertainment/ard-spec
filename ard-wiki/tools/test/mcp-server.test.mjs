import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildServer } from "../mcp-server.mjs";

async function connect(core) {
  const server = buildServer(core);
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverT), client.connect(clientT)]);
  return client;
}

test("tools/list returns both tools with input schemas", async () => {
  const client = await connect({ searchArdWiki: async () => ({}), getArdWikiPage: () => ({}) });
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ["GetArdWikiPage", "SearchArdWiki"]);
  const search = tools.find((t) => t.name === "SearchArdWiki");
  assert.ok(search.inputSchema.properties.query);
  assert.ok(search.inputSchema.properties.k);
  const get = tools.find((t) => t.name === "GetArdWikiPage");
  assert.ok(get.inputSchema.properties.id);
  assert.ok(get.inputSchema.properties.anchor);
});

test("tools/call delegates to core and round-trips JSON", async () => {
  const fakeSearch = async (q, o) => ({ engine: "semantic", degraded: false, model: "m", results: [{ id: "x", echoQuery: q, echoK: o?.k }] });
  const fakeGet = (id, o) => ({ id, title: "T", file: "f", anchor: o?.anchor ?? null, markdown: "# T", source: "s", note: null });
  const client = await connect({ searchArdWiki: fakeSearch, getArdWikiPage: fakeGet });

  const sres = await client.callTool({ name: "SearchArdWiki", arguments: { query: "hello", k: 3 } });
  const sjson = JSON.parse(sres.content[0].text);
  assert.equal(sjson.engine, "semantic");
  assert.equal(sjson.results[0].echoQuery, "hello");
  assert.equal(sjson.results[0].echoK, 3);

  const gres = await client.callTool({ name: "GetArdWikiPage", arguments: { id: "federation", anchor: "a" } });
  const gjson = JSON.parse(gres.content[0].text);
  assert.equal(gjson.id, "federation");
  assert.equal(gjson.anchor, "a");
});
