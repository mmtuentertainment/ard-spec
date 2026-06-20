---
id: integration-example
title: Integration Example
keywords:
  - integration example
  - worked example
  - flight booking
  - expense report
  - travel concierge
  - end-to-end
  - publish discover search invoke
  - referrals federation
  - federated follow-up
  - orchestrator workflow
  - book me a flight to tokyo
  - ai-catalog.json
  - post /search
answers:
  - How does an ARD client go from a user prompt to invoking two agents end to end?
  - What does the section 9 flight booking plus expense reporting workflow look like?
  - What JSON does a publisher host and what does a /search request and response look like in the worked example?
  - How does referrals federation drive a federated follow-up query?
  - In what order do publish, discover, search, verify, and invoke happen?
related:
  - api
  - federation
  - data-model
  - discovery
  - identity-and-trust
  - publishing-and-clients
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Integration Example

> **Answers questions like:**
> - How does an ARD client go from the prompt "Book me a flight to Tokyo and file the travel expense report" to actually invoking two agents?
> - What are the four steps of the spec section 9 integration narrative?
> - What JSON does a publisher host, and what do the `POST /search` request and response look like in the worked example?
> - How does `federation: "referrals"` trigger a federated follow-up query to a public registry?
> - In what order do publish, discover, search, verify, and invoke happen, and where does trust verification fit?

## Overview

Section 9 of the spec is a **conceptual narrative** that ties together the data model (Section 4), discovery (Section 6), the API (Section 7), and federation (Section 8). The spec text of Section 9 itself contains **no JSON or HTTP payloads** — it describes the flow in prose and points back to Sections 7 and 8 for the concrete structures. The worked artifacts below are assembled from those referenced sections so the example is self-contained.

The driving user prompt is:

> *"Book me a flight to Tokyo and file the travel expense report."*

This single prompt requires **two distinct capabilities**: a flight-booking agent and an expense-reporting agent. Neither is pre-installed or hardcoded in the orchestrator — both are found dynamically through ARD discovery, illustrating the search-first model where the orchestrator asks *"what agentic resource can help with this task?"* rather than shipping with the tools wired in.

## The four-step narrative (spec Section 9)

| Step | Name | What happens |
|------|------|--------------|
| 1 | **Initial Registry Query** | The orchestrator queries the enterprise Agent Registry with `federation: "referrals"`. |
| 2 | **First Response** | The Registry returns an internal expense agent, plus referrals to other Registries. |
| 3 | **Federated Follow-up** | The orchestrator follows a referral to a public Agent Registry and queries it for flight-booking agents. |
| 4 | **Final Capability Invocation** | The orchestrator now has both capabilities and invokes them via their respective protocols (e.g., A2A for booking, MCP for expense filing). |

The expense agent is found **inside** the enterprise (a curated, internal registry), while the flight-booking agent is found **outside** via a referral to a public registry. This is the canonical illustration of `referrals` mode: the client decides which external registries to trust and re-issues the search to them.

## End-to-end walkthrough: publish to invoke

The lifecycle below expands the narrative into the full publish to discover to search to response to verify to invoke pipeline, drawn from the worked artifacts in Sections 4, 6, 7, and 8.

### Step 0 — Publish

A publisher hosts a static `ai-catalog.json` manifest at the well-known path. For example, an expense-and-travel vendor publishes at:

```
https://acme.com/.well-known/ai-catalog.json
```

The manifest's `specVersion` is the literal `"1.0"`. Each entry carries a domain-anchored URN `identifier`, a `displayName`, a `type` (an IANA Media Type), and **exactly one of** `url` (a remote reference) **or** `data` (the inline artifact document) — never both. A representative manifest entry for a travel concierge agent:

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
      "displayName": "Acme Travel Concierge",
      "type": "application/a2a-agent-card+json",
      "url": "https://api.acme.com/agents/concierge.json",
      "description": "Books flights, hotels, and ground transport.",
      "capabilities": ["FlightBooking", "HotelBooking"],
      "representativeQueries": [
        "book me a flight to Tokyo",
        "reserve a hotel near the conference center"
      ],
      "tags": ["travel", "booking"]
    }
  ]
}
```

Notes on fidelity:

- The `identifier` follows the format `urn:ai:<publisher>:<namespace>:<agent-name>` (RFC 8141), where `<publisher>` is a verifiable FQDN (`acme.com`).
- `representativeQueries` **SHOULD contain 2-5 examples** — the spec enforces `minItems: 2, maxItems: 5`. These seed the registry's semantic vector embeddings so the entry matches natural-language `text` queries.
- An entry MAY additionally include a `trustManifest` for verifiable identity and attestations (omitted above for brevity; see [Identity & Trust](05-identity-and-trust.md)).

### Step 1 — Discover

A registry crawls that well-known URL via **Web Ingestion** — the REQUIRED ingestion pipeline:

> *"Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations MUST support this."*

The same manifest is also reachable via the other discovery mechanisms, any one of which a publisher MAY use:

| Mechanism | Form |
|-----------|------|
| Well-Known URI | `https://acme.com/.well-known/ai-catalog.json` |
| Agentmap directive (`robots.txt`) | `Agentmap: https://acme.com/catalog.json` |
| HTML link tag (`<head>`) | `<link rel="ai-catalog" href="...">` |
| DNS Service Binding | `_catalog._agents.acme.com` (static), `_search._agents.acme.com` (dynamic search) |

### Step 2 — Search (the Initial Registry Query)

The orchestrator turns the task into a `POST /search` against the enterprise Agent Registry. `POST /search` is the only REQUIRED endpoint for conformance. For the expense leg of the task, with `federation: "referrals"` so external registries are surfaced as referrals rather than auto-merged:

```http
POST /api/v1/search HTTP/1.1
Host: finder.internal.corp
Content-Type: application/json
```
```json
{
  "query": {
    "text": "find me a flight booking agent"
  },
  "federation": "referrals"
}
```

Request fidelity:

- `query.text` is a required natural-language need; it narrows by semantic relevance.
- `query.filter` (optional) would constrain by dot-separated field paths, e.g. `{"type": ["application/a2a-agent-card+json"], "tags": ["finance"]}`. Within a single key the values OR; across keys they AND.
- `federation` accepts `auto` (default) | `referrals` | `none`. Here `referrals` is chosen so the enterprise registry returns its own internal results **plus** pointers to other registries the client may follow.
- `pageSize` defaults to 10 (max 100); `pageToken` is the pagination cursor.

### Step 3 — First Response (internal result + referrals)

The enterprise registry returns one internal result (the expense agent) plus referrals to two external registries. This is the verbatim shape of the Section 8 referrals example:

```json
{
  "results": [
    {
      "identifier": "urn:ai:acme.com:agent:expense",
      "displayName": "Corporate Expense Filer",
      "type": "application/mcp-server+json",
      "url": "https://api.acme.com/mcp/expense",
      "score": 97,
      "source": "https://finder.internal.corp"
    }
  ],
  "referrals": [
    {
      "identifier": "urn:ai:nlweb.ai:registry:public",
      "displayName": "Public Agent Finder",
      "type": "application/ai-registry",
      "url": "https://finder.nlweb.ai/search"
    },
    {
      "identifier": "urn:ai:example.com:registry:travel",
      "displayName": "Travel Agent Finder",
      "type": "application/ai-registry",
      "url": "https://travel.finder.example/search"
    }
  ]
}
```

Response fidelity:

- Each item in `results[]` is a full catalog entry **plus** two computed fields: `score` (integer 0-100) and `source` (the registry base URL).
- The `score` of `97` is **semantic relevance only**. Per Section 7.2 (normative, MUST NOT):
  > *"It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."*
  Trust evaluation is fully decoupled and handled via the `trustManifest` layer in Step 5.
- Each `referrals[]` entry is `{ identifier, displayName, type, url }` with **no score**; the `type` is `application/ai-registry` (or `application/ai-registry+json`). Referrals point to *other registries*, not to bookable agents.

> **Spec inconsistency (verified against the live spec, 2026-06-19):** the original §8 referral example is internally inconsistent — identifier `urn:ai:blweb.ai:registry:public` vs URL `finder.nlweb.ai` (`blweb` vs `nlweb`). The examples above **canonicalize to `nlweb.ai`** (matching the URL and the real NLWeb project) so the URN publisher binds to its serving domain per ARD's own rule. Which host the authors meant is not provable from the spec, and upstream still ships the mismatch as of 2026-06-19; treat the host as illustrative, not normative.

### Step 4 — Federated Follow-up (querying the public registry)

In `referrals` mode the client controls the topology: it re-issues the same search to each **trusted** referral `url` and merges the results client-side. The orchestrator follows the public referral to look for the flight-booking capability:

```http
POST /search HTTP/1.1
Host: finder.nlweb.ai
Content-Type: application/json
```
```json
{
  "query": {
    "text": "book me a flight to Tokyo"
  },
  "federation": "none"
}
```

The public registry responds with a ranked flight-booking result (for example, the `urn:ai:acme.com:travel:concierge` entry published in Step 0, or any other matching A2A/MCP agent), each carrying its own `score` and `source`. The orchestrator now holds **both** capabilities: the internal expense agent and an external flight-booking agent.

The two other federation modes behave differently for the same prompt:

| Mode | Behavior in this example |
|------|--------------------------|
| `auto` | The enterprise registry would query upstream registries itself, merge their flight + expense results, and return one unified `results[]` set — no second client-side call needed. |
| `referrals` | (Used above.) The client gets internal results plus referral URLs and decides which to follow. |
| `none` | The registry searches only its own index — the flight agent outside the enterprise would not surface. |

### Step 5 — Verify trust, then invoke

Before using anything, the client performs the verification flow from the build-a-client guide:

1. **Extract the FQDN** from the URN's `<publisher>` segment (e.g. `acme.com` from `urn:ai:acme.com:travel:concierge`).
2. **Fetch the artifact** and confirm `trustManifest.identity` (a SPIFFE ID, `did:web`, or HTTPS FQDN URI) is **bound to that domain**. Per Section 5.1: *"The cryptographic trust domain inside this identity MUST align with the authority domain root embedded in the discovery identifier namespace."*
3. **Audit `attestations`** (e.g. SOC2-Type2, HIPAA-Audit, GDPR).
4. **Validate the detached JWS** `signature` over the trust manifest content.

Only after verification does the orchestrator **invoke** each capability over its native protocol — ARD itself never executes anything; it is a discovery layer that sits *before* invocation:

| Resource `type` | Invocation mechanism |
|-----------------|----------------------|
| `application/a2a-agent-card+json` (flight booking) | A2A via the fetched agent card |
| `application/mcp-server+json` (expense filing) | MCP via JSON-RPC |
| API entry | Per its OpenAPI / REST description |
| Skill entry | Install / load the skill |

The client fetches the `url` (or reads the inline `data`) and connects. Crucially, **only the selected resource's schema is loaded into context** — this is the context-window scalability payoff: the orchestrator never injected thousands of tool descriptions, only the two it actually selected.

## Sequence summary

```
User prompt: "Book me a flight to Tokyo and file the travel expense report."
        |
        v
[0] Publisher hosts ai-catalog.json at /.well-known/ai-catalog.json
        |
        v
[1] Registry crawls it (Web Ingestion, REQUIRED)
        |
        v
[2] Orchestrator -> POST /search (federation: "referrals")  ........ enterprise registry
        |
        v
[3] Response: results[] (expense agent, score 97, source) + referrals[] (public registries)
        |
        v
[4] Orchestrator follows trusted referral -> POST /search at finder.nlweb.ai (flight agent)
        |
        v
[5] Verify trustManifest (FQDN <-> identity, attestations, JWS) -> invoke
        A2A agent card (flight)  +  MCP JSON-RPC (expense)
```

## Key fidelity points

- The manifest lives at `/.well-known/ai-catalog.json`; `specVersion` is the literal `"1.0"`.
- Each catalog entry contains **exactly one of** `url` XOR `data` — never both.
- `POST /search` is REQUIRED; `POST /explore` and `GET /agents` are OPTIONAL.
- The `score` is 0-100 **semantic relevance** and MUST NOT be read as a trust, compliance, or safety rating.
- URN identifiers follow `urn:ai:<publisher>:<namespace>:<agent-name>` (RFC 8141) with a verifiable-domain `<publisher>`.
- `federation` is one of `auto` | `referrals` | `none`; the worked example uses `referrals`.
- The four IANA media types in play across ARD: `application/mcp-server+json`, `application/a2a-agent-card+json`, `application/ai-catalog+json`, `application/ai-registry+json`.

## See also

- [The ARD API](07-api.md) — `POST /search` request/response shapes, the query model, and the `score` rule.
- [Federation](08-federation.md) — `auto` / `referrals` / `none` modes and the referrals example reproduced here.
- [Data Model](04-data-model.md) — the manifest, catalog entry, URN format, and value-or-reference rule.
- [Discovery](06-discovery.md) — well-known URI, Agentmap, link tag, DNS, and the REQUIRED Web Ingestion pipeline.
- [Identity & Trust](05-identity-and-trust.md) — the trust verification flow performed before invocation.
- [Publishing & Building Clients](11-publishing-and-clients.md) — the publisher and client step-by-step guides.
