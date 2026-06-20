---
id: api
title: The ARD API
keywords:
  - ard api
  - post /search
  - post /explore
  - get /agents
  - query model
  - filter
  - score
  - semantic relevance
  - pagination
  - pagetoken
  - pagesize
  - federation
  - facets
  - protocol wrappers
  - mcp tool
  - a2a skill
  - openapi 3.1.0
  - conformance
  - 501 not implemented
keywords_note: ""
answers:
  - "Which ARD API endpoints are mandatory for conformance?"
  - "What is the request and response schema for POST /search?"
  - "What does the 0-100 score mean and what must it NOT be used for?"
  - "How does the query model (text + filter) work and how are filters composed?"
  - "How do POST /explore and GET /agents differ from POST /search?"
  - "How does pagination work with pageSize and pageToken?"
  - "What are the protocol wrappers (MCP Tool / A2A Skill)?"
related:
  - data-model
  - federation
  - identity-and-trust
  - discovery
  - error-codes
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# The ARD API

> **Answers questions like:**
> - Which ARD API endpoints must a registry implement to be conformant?
> - What does a `POST /search` request and response look like, field by field?
> - What does the `score` (0-100) mean, and what is it forbidden from meaning?
> - How does the shared query model combine `text` and `filter`, and how are multiple filters composed?
> - How do the optional `POST /explore` (facets) and `GET /agents` (deterministic browsing) endpoints differ from `POST /search`?
> - How does cursor-based pagination work with `pageSize` and `pageToken`?

## Overview and Conformance Floor

The ARD API is the dynamic-discovery layer of the specification: a registry crawls and indexes static `ai-catalog.json` manifests, then exposes them through an HTTP REST search interface. The transport is **mandated as HTTP REST** and is formalized in **OpenAPI 3.1.0** (`spec/schemas/ard.openapi.yaml`, with `info.title: Agentic Resource Discovery Registry API` and `info.version: 0.5.0`).

The single most important conformance rule:

> **§3.5 / §7 (MUST):** *"An Agent Registry MUST expose a standard HTTP REST search interface."*

Only **`POST /search` is mandatory for conformance** — "the REST API is mandated as the floor for interoperability." Every other endpoint is optional. The OpenAPI document defines **no `securitySchemes`** despite returning `401` responses, because authentication is delegated to the artifact's native protocol (Separation of Concerns, §3.6), not handled by the discovery layer.

### Conformance Matrix

| Endpoint | Status | `text` | `filter` | Notes |
|----------|--------|--------|----------|-------|
| `POST /search` | **REQUIRED** | required | optional | The interoperability floor. Returns ranked results. |
| `POST /explore` | OPTIONAL | optional | optional | Both absent → aggregates the entire registry. Returns facets, not entries. Returns `501` if unimplemented. |
| `GET /agents` | OPTIONAL | n/a | uses EBNF string `filter` | Deterministic, cacheable browsing for developer portals; no relevance sort. |
| Protocol Wrappers (MCP Tool / A2A Skill) | OPTIONAL | protocol-specific | protocol-specific | Same catalog-entry response format; request format "pending further definition." |

A registry **must** (per the conformance tool) expose `POST /search` and support **Web Ingestion** of `ai-catalog.json`; `GET /agents` and `POST /explore` are optional (an unimplemented Explore returns `501`); it **may** add git/npm/OCI ingestion and MCP/A2A wrappers.

> **Version note:** ARD carries three distinct version tracks. The spec body is **v0.9**, the OpenAPI document and conformance CLI are **0.5.0**, and the manifest `specVersion` is the literal **`"1.0"`**.

> **Source defect (numbering):** the spec body numbers two sections "7.3" (Explore *and* Protocol Wrappers). The repo TOC renumbers Protocol Wrappers as §7.5, which this page follows.

## 7.1 The Query Model (shared by /search and /explore)

Both `POST /search` and `POST /explore` accept the same `query` object. It has two parts: a natural-language `text` need and a structured `filter`.

```json
{
  "query": {
    "text": "find me a flight booking agent",
    "filter": {
      "type": ["application/a2a-agent-card+json"],
      "tags": ["finance"],
      "trustManifest.attestations.type": ["SOC2-Type2"]
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `text` | String | The natural-language need. Narrows the result set by **semantic relevance**. Required for `/search`; optional for `/explore`. |
| `filter` | Object | Structured constraints. Keys are **dot-separated field paths** into the catalog entry; values are arrays (a bare scalar is accepted as a single-element array). Optional. |

### Filter Composition

An entry matches if it satisfies `text` (when present) **AND** every `filter` constraint:

- **Within a single key → OR.** All values in the array are alternatives.
- **Across different keys → AND.** Every key's constraint must be met.
- **Array-valued fields** match if **any** element satisfies the constraint.

### Filter Extensibility

> **§7.1 (MAY):** *"Any attribute present in a catalog entry MAY be used as a filter key."*

This includes standard fields (`type`, `tags`, `capabilities`), nested paths into `trustManifest.*` and `host.*`, custom `metadata.*` pairs, and Schema.org descriptive fields used in entries. Note that `publisher` is **derived** from the URN's `<publisher>` segment — it is not a stored field.

Normative limits on filters:

> **§7.1 (SHOULD):** *"Registries SHOULD support filtering on common standard fields."*

A registry **MAY** reject an unsupported filter path with **`400`** (`INVALID_ARGUMENT`).

> **Schema note:** the prose says filter values may be "arrays or scalar values," but the formal schema permits only **arrays of strings** (the scalar form is normalized to a single-element array).

## 7.2 Search — `POST /search` (REQUIRED)

This is the only mandatory endpoint. It returns a ranked list of matching catalog entries, each annotated with a relevance `score` and a `source` registry URL.

### Request

The request wraps the shared `query` object plus three root-level controls:

| Field | Type | Default / Constraints |
|-------|------|------------------------|
| `query` | Object | **Required.** The shared query model (§7.1). `query.text` is required here. |
| `federation` | String | One of `auto` (default), `referrals`, `none`. Controls registry-to-registry routing. |
| `pageSize` | Integer | Optional, root-level. **Default 10, max 100.** |
| `pageToken` | String | Optional, root-level. Opaque pagination cursor returned by a prior response. |

Example request:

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

### Response

```json
{
  "results": [
    {
      "identifier": "urn:ai:acme.com:agent:assistant",
      "displayName": "Corporate Assistant (A2A)",
      "type": "application/a2a-agent-card+json",
      "url": "https://api.acme.com/agents/assistant.json",
      "score": 95,
      "source": "https://registry.acme.com/api/v1/"
    },
    {
      "identifier": "urn:ai:example.com:weather-server",
      "displayName": "Global Weather Service",
      "type": "application/mcp-server+json",
      "url": "https://weather.example.com/mcp",
      "capabilities": ["WeatherTool"],
      "score": 88,
      "source": "https://finder.external.org/api/"
    }
  ],
  "referrals": [
    {
      "identifier": "urn:ai:nlweb.ai:registry:public",
      "displayName": "Public Agent Finder",
      "type": "application/ai-registry",
      "url": "https://finder.nlweb.ai/search"
    }
  ],
  "pageToken": "eyJwYWdlIjogMn0="
}
```

| Response field | Type | Description |
|----------------|------|-------------|
| `results` | Array | Full catalog entries, **plus** two added fields: `score` (integer 0-100) and `source` (the registry base URL that returned the entry). The OpenAPI `SearchResultItem` schema is `allOf [catalogEntry] + score(0-100) + source(uri)`. |
| `referrals` | Array (optional) | Pointers to other registries the client may query: `{ identifier, displayName, type, url }` — **no score**. The `type` is `application/ai-registry` or `application/ai-registry+json`. Populated in `referrals` federation mode. |
| `pageToken` | String (optional) | Top-level cursor for the next page. Absent when there are no more results. |

> **Field gap:** the `source` field appears in search results but has **no field-table definition** in §7 of the spec — it is documented only by example as the registry base URL.

### Pagination

Pagination is **cursor-based**, not offset-based:

1. The client sends `pageSize` (default 10, max 100) and omits `pageToken` on the first call.
2. The response returns up to `pageSize` results plus an opaque top-level `pageToken` if more results exist.
3. The client re-issues the same query with that `pageToken` to retrieve the next page. The token is opaque (e.g. a base64-encoded cursor like `"eyJwYWdlIjogMn0="`) and should not be parsed by the client.

### The `score`: relevance only, never trust

> **§7.2 (MUST NOT) — the most-cited line in the spec:** *"The `score` parameter denotes semantic relevance ranking (0-100) computed by the search registry... It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating. Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer."*

The FAQ reinforces this: *"Safety is not computable by a discovery protocol."* The `score` is **semantic relevance only**, on a 0-100 scale (`score: 0..100` in CDDL). Trust is a separate decision belonging to the **registry** (curation) and the **client** (verification of `trustManifest.identity`, attestations, and the detached JWS signature). A high `score` says only that an entry is a good semantic match for the query `text`.

### §7.2.1 Query Processing and Resolution (Informative)

This subsection is explicitly **non-normative**. It describes how a registry may interpret the query (LLM-based query interpretation, dense vector embeddings built from each entry's `representativeQueries`) and how it may perform "Global Discovery via Federated Routing" over a DHT (an extended IPFS Kademlia) or **DNS-AID**. None of this is required for conformance.

## 7.3 Explore — `POST /explore` (OPTIONAL)

`POST /explore` returns an **aggregation (facets)** over the matched set rather than a ranked list of entries. It is useful for building filter UIs and understanding the shape of a corpus (e.g. "how many entries of each `type`?").

- Both `text` and `filter` are **optional**; if both are absent, the facets are computed over the **entire registry**.
- Facets are computed over the **full matched set**, not just one page.
- The **same relevance cutoff** governs both Search and Explore.

### Request

The Explore request adds a required `resultType` object describing the facets to compute:

```json
{
  "query": {
    "filter": { "tags": ["finance"] }
  },
  "resultType": {
    "facets": [
      { "field": "type", "limit": 20, "minCount": 1 }
    ]
  }
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `resultType` | Object | **Required** | Contains a `facets[]` array. |
| `facets[].field` | String | **Required** | The field path to aggregate on. |
| `facets[].limit` | Integer | Optional | Max buckets to return. **Default 20.** |
| `facets[].minCount` | Integer | Optional | Minimum count for a bucket to appear. **Default 1.** |

### Response

```json
{
  "resultType": "facets",
  "facets": {
    "type": {
      "buckets": [
        { "value": "application/a2a-agent-card+json", "count": 42 },
        { "value": "application/mcp-server+json", "count": 17 }
      ],
      "otherCount": 5
    }
  }
}
```

- Each bucket carries `value` and **SHOULD** carry `count`. A registry **MAY** omit `count` where counts cannot be computed efficiently.
- `otherCount` is the number of matches that fall beyond the facet `limit`.

### Normative rules and federation

> **§7.3 (MUST):** a registry that does not implement Explore *"returns a 501 Not Implemented HTTP status code"*; and the facet cutoff/score *"MUST NOT be interpreted as a trust, compliance, or safety judgment."*

**Explore does not federate** — it only aggregates the local registry's matched set.

## 7.4 List — `GET /agents` (OPTIONAL)

`GET /agents` is for **deterministic browsing**, designed for developer portals. It is *"highly cacheable, relies on strict database filtering, no relevance sort."* Unlike `/search`, it does not rank by semantic relevance.

### Query parameters

| Parameter | Type | Notes |
|-----------|------|-------|
| `filter` | String | An **EBNF expression** — distinct from the §7.1 Object filter (e.g. `type = 'application/mcp-server-card+json' AND createdAfter > '2026-01-01'`). |
| `orderBy` | String | Sort key, e.g. `name`, `created_at DESC`, `updatedAt DESC`. |
| `pageSize` | Integer | **Default 20, max 100.** (Note: this default differs from `/search`'s default of 10.) |
| `pageToken` | String | Pagination cursor. |

### Response

`GET /agents` returns a `ListResponse`:

```json
{
  "items": [
    { "identifier": "urn:ai:acme.com:travel:concierge", "displayName": "Travel Concierge", "type": "application/a2a-agent-card+json", "url": "https://acme.com/agents/concierge.json" }
  ],
  "total": 1,
  "pageToken": null
}
```

`ListResponse` = `{ items: [catalogEntry] (no score/source), total?, pageToken? }`. Because there is no relevance sort, list items carry **no `score` and no `source`**.

> **Filter overloading:** the name `filter` is overloaded across the API — it is an **Object** in the §7.1 query model (used by `/search` and `/explore`) but a **String EBNF expression** in the `GET /agents` query string. ADR 0004 documents the decision to exclude EBNF filters from `/search`. The EBNF grammar itself is never printed in the spec (a flagged gap), and the Appendix A `filter` field `createdAfter` has no corresponding `createdAt`/`createdAfter` field in `catalogEntry` (only `updatedAt` exists).

## 7.5 Protocol Wrappers (OPTIONAL)

> **§7.5 (MAY / MUST):** *"A Registry MAY additionally expose its search capability natively via an MCP Tool or an A2A Skill."* ... *"The return response from these protocol-specific wrappers MUST follow the same catalog entry format."*

A registry may surface its search not only as `POST /search` but also as:

- An **MCP Tool** (so an MCP client can call search as a native tool — the universal tool name once connected is `search`), or
- An **A2A Skill** (so an A2A agent can invoke discovery as a skill).

Whatever the wrapper, the **response MUST use the same catalog-entry format** as `POST /search`. The **request format**, however, is *"pending further definition"* — an explicit draft gap.

## Protocol and Transport Notes

The §7 API leaves several transport details unspecified:

- **No required `Content-Type`** is defined in §7. The minimal client example uses `content-type: application/json`.
- **No required HTTP version** or **base-URL convention** is mandated (examples use `/api/v1/`).
- **No `securitySchemes`** are defined in the OpenAPI document despite `401` responses, because transport authentication is delegated to the artifact protocol (§3.6).

A minimal conformant client call against the required endpoint:

```bash
curl -s https://your-discovery-service/search -H 'content-type: application/json' \
  -d '{"query":{"text":"summarize a PDF"},"pageSize":3}' \
  | jq '.results[] | {displayName, type, url, score}'
```

## Error Responses

The API uses standard HTTP status codes with an error body shaped `{ errorCode, message }`:

| HTTP | Error Code | Description |
|------|-----------|-------------|
| 400 | `INVALID_ARGUMENT` | Malformed query or invalid filter syntax. |
| 401 | `UNAUTHENTICATED` | Invalid or missing credentials. |
| 404 | `NOT_FOUND` | Non-existent agent or registry. |
| 429 | `RATE_LIMIT_EXCEEDED` | Too many requests. |
| 500 | `INTERNAL_ERROR` | Internal server failure. |

> **`501 Not Implemented`** (Explore not implemented) is referenced in §7.3 and in the OpenAPI document but is **omitted from Appendix B's error table** — a flagged inconsistency. The OpenAPI paths are: `POST /search` (`searchAgents`; 200/400/401/429/500), `POST /explore` (`exploreRegistry`; adds **501**), and `GET /agents` (`listAgents`).

## End-to-End: How a Client Uses the API

1. **Configure endpoints.** The client holds an allow-list of discovery endpoints (e.g. the connectors repo's `agent-finders.json`) — "a client never invents where to look."
2. **Search.** `POST .../search` with `query.text` (required), optional `query.filter`, root-level `federation`, and `pageSize`/`pageToken`.
3. **Read the response.** Iterate `results[]` (each with `score` and `source`) and any optional `referrals[]`. The `score` **MUST NOT** be read as trust.
4. **Verify trust.** Extract the FQDN from the URN, confirm `trustManifest.identity` is bound to that domain, audit `attestations`, and validate the detached JWS — all decoupled from `score`.
5. **Federate (optional).** Follow trusted referrals (`referrals` mode) or rely on the service-side merge (`auto`).
6. **Connect and use.** Fetch `url` (or read inline `data`) and connect over the resource's native mechanism (MCP via JSON-RPC, A2A via the agent card, etc.). Load only the selected resource's schema into context.

## See also

- [Data Model](04-data-model.md) — the catalog entry shape that `results[]` and `items[]` carry.
- [Federation](08-federation.md) — the `auto` / `referrals` / `none` modes set by the `federation` parameter.
- [Identity and Trust](05-identity-and-trust.md) — the `trustManifest` layer that `score` must never be confused with.
- [Discovery](06-discovery.md) — how registries ingest the manifests they later serve through this API.
- [Error Codes](10-appendices-and-schemas.md) — Appendix B's full standard error-code table and the `501` inconsistency.
