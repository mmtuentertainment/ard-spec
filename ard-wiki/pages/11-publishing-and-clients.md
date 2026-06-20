---
id: publishing-and-clients
title: Publishing & Building Clients
keywords:
  - publish ai-catalog.json
  - well-known path
  - access-control-allow-origin
  - dns discovery
  - txt record
  - srv record
  - agentmap
  - build a client
  - build a registry
  - conformance
  - curl search example
  - jq
  - publishing sovereignty
  - web ingestion
  - verify trust
  - connectors
  - agent-finders.json
spec_version: "v0.9 (Draft) 2026-05-28"
source: ARD-EXPERT-DOSSIER.md
answers:
  - How do I publish my agents so ARD registries can discover them?
  - Where do I host ai-catalog.json and what HTTP headers does it need?
  - What are the steps to build an ARD-compliant client?
  - What does a minimal ARD search request look like in curl?
  - What must a registry implement to be conformant?
  - How do DNS-based discovery records (TXT/SRV) work for publishers?
related:
  - data-model
  - api
  - discovery
  - identity-and-trust
  - federation
  - connecting-assistants
  - conformance
---

# Publishing & Building Clients

> **Answers questions like:**
> - As a publisher, what are the concrete steps to expose `/.well-known/ai-catalog.json`?
> - What HTTP headers must my manifest be served with, and why is CORS "crucial"?
> - How do I make my catalog discoverable via DNS when I can't use the well-known path?
> - What does an ARD client actually do, end to end, from task to invocation?
> - What is the minimum a registry must implement to be conformant?
> - Where do clients get their list of discovery endpoints, and why don't they "invent" one?

This page is the operational, hands-on companion to the data model and API pages. It covers the publisher side (how to make your resources discoverable), the client/registry-author side (how to consume and serve ARD), and the concrete CLI snippets shown in the spec. ARD is a **discovery layer that sits *before* invocation** — none of these steps execute an agent; they only make it findable, searchable, and verifiable.

---

## For a Publisher (three steps)

A publisher is **whoever hosts an `ai-catalog.json`**. Publishing is decentralized: there is no central registry to register with. You retain **publishing sovereignty** — you control your own manifest at your own domain, exactly as you control your own `robots.txt`.

### Step 1 — Create the manifest (`ai-catalog.json`)

Build a static JSON document with the required root fields plus one or more catalog entries.

Root structure:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `specVersion` | String | **Required** | The literal `"1.0"` (enforced as `enum:["1.0"]` in JSON Schema and as a literal in CDDL). |
| `host` | Object | Shown in every example | Host Info Object describing the operator of the catalog. The formal schemas mark it optional; the prose treats it as expected. |
| `entries` | Array | **Required** | One or more Catalog Entry Objects. |

Each entry MUST carry the required fields and **exactly one** of `url` or `data`:

| Field | Required | Description |
|-------|----------|-------------|
| `identifier` | **Required** | The domain-anchored URN: `urn:ai:<publisher>:<namespace>:<agent-name>`, where `<publisher>` is your verifiable domain name (FQDN). |
| `displayName` | **Required** | Human-readable name. |
| `type` | **Required** | The artifact's IANA Media Type (e.g. `application/a2a-agent-card+json`, `application/mcp-server+json`). |
| `url` **XOR** `data` | **Required (exactly one)** | `url` = a reference to fetch the full artifact; `data` = the complete artifact document embedded inline. Never both. |
| `description`, `tags`, `capabilities`, `representativeQueries`, `version`, `updatedAt`, `metadata`, `trustManifest` | Optional | Discovery and trust metadata. |

Two normative constraints to honor when authoring entries:

> **§4.2 (MUST):** "Exactly one of the following MUST be present" — `url` / `data`.

> **§4.2 (SHOULD):** `representativeQueries` "SHOULD contain 2–5 examples." (Enforced as `minItems:2, maxItems:5` in JSON Schema, `[2*5 tstr]` in CDDL.)

The `representativeQueries` are the sample natural-language queries registries use to build semantic vector embeddings for search ranking — they are the single most leverage-laden optional field for being found.

> **Authoring pitfall:** one spec example mistakenly uses a key named `"inline"` instead of `"data"`. The canonical key is **`data`** — `inline` is non-conformant. Confirmed by §3.4, the §4.2 field table, the JSON Schema `oneOf`, and the CDDL `content-delivery` group.

Example minimal manifest with one A2A agent and one inline MCP server:

```json
{
  "specVersion": "1.0",
  "host": {
    "displayName": "Acme Corp",
    "identifier": "did:web:acme.com"
  },
  "entries": [
    {
      "identifier": "urn:ai:acme.com:travel:concierge",
      "displayName": "Travel Concierge",
      "type": "application/a2a-agent-card+json",
      "url": "https://api.acme.com/agents/concierge.json",
      "description": "Books flights and hotels.",
      "tags": ["travel", "booking"],
      "capabilities": ["FlightBooking", "HotelBooking"],
      "representativeQueries": [
        "book me a flight to Tokyo",
        "find a hotel near the conference venue"
      ]
    },
    {
      "identifier": "urn:ai:acme.com:weather",
      "displayName": "Weather Service",
      "type": "application/mcp-server+json",
      "data": {
        "name": "weather",
        "endpoint": "https://weather.acme.com/mcp"
      }
    }
  ]
}
```

You can validate a manifest before publishing using the official zero-dependency Python conformance tool, or with `ajv-cli` against the JSON Schema:

```
# Official ARD conformance CLI (v0.5.0)
conformance-test manifest path/to/ai-catalog.json

# Or validate against the JSON Schema directly
npx ajv-cli validate -s spec/schemas/ai-catalog.schema.json -d path/to/ai-catalog.json
```

The `manifest` mode performs strict JSON Schema validation plus semantic checks: RFC 8141 URN format, exactly-one `url`/`data`, `representativeQueries` count (2–5), `trustManifest` structure, and it flags the deprecated `collections` field.

### Step 2 — Host it at the well-known path

Serve the manifest at the well-known URI:

```
https://<your-domain>/.well-known/ai-catalog.json
```

It MUST be served with the following HTTP characteristics:

| Requirement | Value | Why |
|-------------|-------|-----|
| Transport | **HTTPS** | Domain-anchored trust depends on a secure origin. |
| `Content-Type` | `application/json` | So crawlers parse it correctly. |
| `Access-Control-Allow-Origin` | `*` | "crucial for crawlers" — without permissive CORS, browser-based and cross-origin crawlers cannot read the manifest. |

This is the path ARD registries crawl by default. Web Ingestion of `ai-catalog.json` is **REQUIRED** of all conformant registries:

> **§6.2 (MUST):** "Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations MUST support this."

Beyond the well-known path, you can also advertise the manifest via the other discovery mechanisms (see [Discovery](06-discovery.md)):

- **`robots.txt` Agentmap directive** — add `Agentmap: https://example.com/catalog.json`.
- **HTML `<link>` tag** in `<head>` — `<link rel="ai-catalog" href="...">`.

### Step 3 — DNS discovery (optional)

If you cannot use the well-known path (or want to point at a dynamic search service rather than a static file), publish DNS records under the `_agents` subdomain. The spec body calls these "Service Binding records" but does not name a concrete record type; the **publishing guide concretely uses TXT and SRV** — treat that as current guidance.

| Purpose | Record | Location | Value |
|---------|--------|----------|-------|
| Point to a static manifest | **TXT** | `_catalog._agents.yourdomain.com` | `"url=https://...ai-catalog.json"` |
| Point to a dynamic search service | **SRV** | `_search._agents.yourdomain.com` | port `443`, target host of your `POST /search` registry |

### What publishing does and does not guarantee

- Publishing makes you **discoverable** but does **not** guarantee indexing — "each service decides for itself" whether to crawl and index your catalog.
- Inside enterprises, collection is often via an internal registry, a curated inventory, or a vendor feed rather than open crawling. Enterprises are expected to prefer the curated case.
- You keep **publishing sovereignty**: there is no central registration step and no gatekeeper.

---

## For a Client / Registry Author

### What a client does (five core jobs)

At a high level a client does five things:

1. Hold a configured allow-list of discovery endpoints.
2. Turn the task into a search.
3. Rank results and optionally federate.
4. **Verify trust before using anything.**
5. Connect over the resource's native mechanism.

### The six concrete steps

1. **Configure endpoints.** Keep a curated list of where to look (e.g. the connectors repo's `agent-finders.json`). "A client never invents where to look" — discovery endpoints are configured, not guessed.
2. **Search.** Issue `POST .../search` with `query.text` (required), optional `query.filter`, root-level `federation`, and `pageSize`/`pageToken`. See [The ARD API](07-api.md).
3. **Read the response.** Parse `results[]` (each entry plus `score` and `source`) and the optional `referrals[]`. The `score` **MUST NOT** be read as trust.
4. **Verify trust.** Extract the FQDN from the URN → confirm `trustManifest.identity` is bound to that domain → audit `attestations` → validate the detached JWS. See [Identity & Trust](05-identity-and-trust.md).
5. **Federate (optional).** Follow trusted referrals, or rely on `auto` mode to have the registry merge upstream results for you. See [Federation](08-federation.md).
6. **Connect & use.** Fetch the `url` (or read inline `data`), then connect over the resource's native protocol — MCP via JSON-RPC, A2A via the agent card, a Skill by install/load, an API per its OpenAPI/REST description. **Load only the selected resource's schema into context.**

The non-negotiable normative rule for clients reading scores:

> **§7.2 (MUST NOT):** "It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."

The `score` is **semantic relevance only**, on a 0–100 scale. Trust is a separate, decoupled decision handled via the `trustManifest` verification procedures.

### Minimal client call (the canonical curl + jq snippet)

The spec's minimal client example is a single `curl` against a discovery service, piped to `jq`:

```
curl -s https://your-discovery-service/search -H 'content-type: application/json' \
  -d '{"query":{"text":"summarize a PDF"},"pageSize":3}' \
  | jq '.results[] | {displayName, type, url, score}'
```

Notes on this call:

- `content-type: application/json` is the only content type the minimal example uses (§7 does not otherwise mandate one).
- `query.text` is the required field; `pageSize` is a root-level field (default 10, max 100 for `/search`).
- The response's `results[]` array is what you project with `jq` — each item is a full catalog entry plus `score` and `source`.

A search with a filter and federation looks like this in the end-to-end walkthrough:

```json
{
  "query": {
    "text": "book me a flight to Tokyo",
    "filter": { "type": ["application/mcp-server+json"] }
  },
  "federation": "referrals",
  "pageSize": 3
}
```

---

## Building an ARD-Compliant Registry

A registry is the "search engine for agents." To be conformant it must meet the universal baseline, then may layer on optional surfaces.

### Mandatory

> **§3.5 / §7 (MUST):** "An Agent Registry MUST expose a standard HTTP REST search interface."

| Requirement | Status |
|-------------|--------|
| `POST /search` | **REQUIRED** — the floor for interoperability. |
| Web Ingestion of `ai-catalog.json` | **REQUIRED** — all implementations MUST crawl manifests from discovered URIs (§6.2). |

### Optional surfaces

| Surface | Status | Behavior |
|---------|--------|----------|
| `POST /explore` | OPTIONAL | Returns facet aggregations. A registry that does not implement it MUST return **`501 Not Implemented`**. |
| `GET /agents` | OPTIONAL | Deterministic, cacheable browsing for developer portals (EBNF string `filter`, no relevance sort). |
| Protocol Wrappers (MCP Tool / A2A Skill) | OPTIONAL | A registry MAY expose `search` natively; the wrapper's response MUST follow the same catalog entry format. |
| Additional ingestion (git / npm / OCI registries) | OPTIONAL | MAY be supported as indicated by registry configuration. |

> **§7.3 (MUST):** a registry that does not implement Explore "returns a 501 Not Implemented HTTP status code."

The API is formalized in **OpenAPI 3.1.0** (`ard.openapi.yaml`, `info.version: 0.5.0`). No `securitySchemes` are defined despite the spec's 401 responses, because authentication is delegated to the artifact protocol (Separation of Concerns, §3.6).

### Validating a registry

The conformance CLI probes a live registry by base URL:

```
conformance-test registry <base-url>
```

It checks:
- `GET /agents` — a `404` or `501` is acceptable (the endpoint is optional).
- `POST /search` — **mandatory**, must respond.
- `POST /explore` — optional; a `501` is acceptable.

The tool is official, written in Python, and zero-dependency (with optional `jsonschema`). Exit code `0` = pass, `1` = fail or bad command. A companion `run-conformance-demo` and example manifests ship under `conformance/examples/`.

---

## Worked End-to-End Flow (publisher → discovery → search → invoke)

Putting the publisher and client sides together:

1. **Publish.** A publisher hosts `ai-catalog.json` at `https://acme.com/.well-known/ai-catalog.json` with an entry like `urn:ai:acme.com:travel:concierge` (type `application/a2a-agent-card+json`, a `url` to the agent card, `representativeQueries`, and an optional `trustManifest`).
2. **Discover.** A registry crawls that well-known URL (Web Ingestion, REQUIRED). The same manifest is also reachable via the `robots.txt Agentmap:` directive, the `<link rel="ai-catalog">` tag, or DNS `_catalog._agents.acme.com`.
3. **Search.** A client `POST /search`es `{"query":{"text":"book me a flight to Tokyo","filter":{"type":["application/mcp-server+json"]}},"federation":"referrals","pageSize":3}`.
4. **Response.** The registry returns ranked `results[]` (each with `score` 0–100 and `source`) plus optional `referrals[]` to other registries.
5. **Verify + Invoke.** The client extracts the FQDN from the URN, verifies `trustManifest.identity` / attestations / JWS, then fetches the `url` (or reads inline `data`) and connects over the resource's native mechanism — MCP via JSON-RPC, A2A via the agent card, a Skill by install/load, an API per its OpenAPI/REST description. Only the selected resource's schema is loaded into context.

---

## Connecting an Existing Assistant (shortcut for non-developers)

If you don't want to build a client from scratch, ARD ships **connectors** that bolt discovery onto existing chat assistants. Two connection methods exist:

- A **Skill** — an instruction bundle that drives the flow over `POST /search`.
- A **remote MCP connector** — gives the chatbot a native `search` tool.

Connectors are **client-side only — nothing is installed automatically**. The shipped default is the most conservative autonomy level: "find on request, then install on approval." Two reference Agent Finders ship today:

- **GitHub Agent Finder** — `https://agentfinder.github.com/api/v1/search` (MCP at `/api/v1/mcp`).
- **Hugging Face Discover** — `https://huggingface-hf-discover.hf.space/search`.

The universal MCP tool name once connected is **`search`**, and the user-extensible endpoint list lives in `agent-finders.json`. The connectors repository is `github.com/ards-project/connectors`. See [Connecting Assistants](12-connecting-assistants.md) for per-client setup (Claude, ChatGPT, GitHub Copilot, Microsoft Copilot, Gemini).

---

## See also

- [Data Model](04-data-model.md) — manifest root, catalog entry fields, the `url`/`data` rule, and the URN format you publish.
- [The ARD API](07-api.md) — full `POST /search`, `POST /explore`, `GET /agents` request/response shapes.
- [Discovery](06-discovery.md) — the four discovery mechanisms and ingestion pipelines in detail.
- [Identity & Trust](05-identity-and-trust.md) — the `trustManifest`, attestations, and client verification flow.
- [Federation](08-federation.md) — `auto` / `referrals` / `none` and how clients control topology.
- [Connecting Assistants](12-connecting-assistants.md) — wiring ARD into Claude, ChatGPT, Copilot, and Gemini.
- [Conformance](10-appendices-and-schemas.md) — the conformance CLI, schemas, and what makes a registry/manifest valid.
