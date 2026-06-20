---
id: federation
title: Federation
keywords:
  - federation
  - auto
  - referrals
  - none
  - registry-to-registry
  - cross-registry search
  - referral
  - merged results
  - federated routing
  - topology
  - upstream registries
  - application/ai-registry
spec_version: "v0.9 (Draft) 2026-05-28"
source: ARD-EXPERT-DOSSIER.md
answers:
  - What are the three federation modes in ARD and what does each one do?
  - What is the difference between auto, referrals, and none federation?
  - How does a client follow referrals to other registries?
  - What does the federation query parameter on POST /search control?
  - Who performs the result merge in each federation mode?
  - What does a referrals-mode search response look like?
related:
  - the-ard-api
  - data-model
  - integration-example
  - identity-and-trust
  - discovery
---

# Federation

> **Answers questions like:**
> - What are the three federation modes (`auto` / `referrals` / `none`) and what does each one do?
> - Who merges results in each mode — the registry or the client?
> - How does a client follow a referral to another registry?
> - What does the `federation` parameter on `POST /search` control, and what is its default?
> - What does a `referrals`-mode request and response actually look like?
> - How do registries route queries to one another across a federated network?

## Overview

Federation is registry-to-registry routing: how one Agent Registry draws on other registries to answer a search. Because every conformant registry **MUST** expose a standard HTTP REST search interface (§3.5 / §7), registry-to-registry routing becomes, in the spec's words, *"a simple HTTP operation."* One registry calling another is just another `POST /search`.

The **client controls** the routing topology through the optional `federation` query parameter on the search request. As the spec puts it: **"You control the topology."**

## The `federation` parameter

`federation` is a root-level string field on the `POST /search` request body (alongside `query`, `pageSize`, and `pageToken`). It takes exactly one of three values, and its default is **`auto`** (per the formal schemas).

| Field | Type | Allowed values | Default |
|-------|------|----------------|---------|
| `federation` | String | `auto`, `referrals`, `none` | `auto` |

The CDDL schema (RFC 8610, Appendix D.1) encodes this as a closed enum: `federation` ∈ `auto / referrals / none`.

> Federation is a property of **`POST /search` only**. Per §7.3, **Explore does not federate** — `POST /explore` aggregates over a single registry's own matched set. `GET /agents` is deterministic local browsing and likewise does not federate.

## The three modes

| Mode | Behavior (verbatim) | Who merges? |
|------|---------------------|-------------|
| **`auto`** | "The Registry queries upstream registries automatically, merges their results with its own, and returns a unified response. The client gets a single merged result set." | The **service** (registry-side merge). |
| **`referrals`** | "The Registry returns its results plus catalog entries for other Registries the client may query. The client decides which to follow." | The **client** (client-side merge after re-issuing). |
| **`none`** | "The Registry searches only its own index." | No federation — local only. |

### `auto` — server-side federation (default)

In `auto` mode the registry does the fan-out for you. It queries its upstream registries automatically, merges those results with its own, and returns one unified `results[]` set. The client makes a single call and receives a single merged result set; it does not see (or need to manage) the upstream registries. This pushes the merge onto the service.

### `referrals` — client-controlled federation

In `referrals` mode the registry returns its own `results[]` **plus** a `referrals[]` array — catalog entries that point to *other registries* the client may choose to query. The client decides which referrals to follow. To follow a referral, the client **re-issues the same search** to each trusted referral `url` and merges the responses **client-side**. This is the mode that gives the client full control over which other networks it trusts and reaches.

The referral entries are themselves typed as registries: `referrals[]` entries carry `type` ∈ `application/ai-registry` / `application/ai-registry+json` and the shape `{ identifier, displayName, type, url }` (note: **no `score`** on a referral — a referral is a pointer to a registry, not a ranked result).

### `none` — local only

In `none` mode the registry searches only its own index. No upstream queries, no referrals. This is the way to scope a search strictly to a single registry's contents.

## Referrals Mode example / flow

The spec gives a worked Referrals Mode example.

### Request (verbatim)

```json
{
  "query": { "text": "find me a flight booking agent" },
  "federation": "referrals"
}
```

### Response

The registry returns one `result` plus two `referrals`:

- **One result:** `urn:ai:acme.com:agent:expense`, `score` 97, `source` `https://finder.internal.corp`.
- **Two referrals** (both `type` `application/ai-registry`):
  - "Public Agent Finder" → `https://finder.nlweb.ai/search`
  - "Travel Agent Finder" → `https://travel.finder.example/search`

A representative referrals-mode response, modeled on the spec's `referrals[]` shape (§7.2):

```json
{
  "results": [
    {
      "identifier": "urn:ai:acme.com:agent:expense",
      "displayName": "Internal Expense Agent",
      "type": "application/a2a-agent-card+json",
      "url": "https://api.acme.com/agents/expense.json",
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

### Following the referral

The client then **re-issues the same search** (`{"query":{"text":"find me a flight booking agent"}, ...}`) against each trusted referral `url` — e.g. `POST https://travel.finder.example/search` — and merges those results with the local results **client-side**.

> **Spec inconsistency (verified against the live spec, 2026-06-19):** ARD's own §8 referral example is internally inconsistent — the identifier reads `urn:ai:blweb.ai:registry:public` while the URL reads `https://finder.nlweb.ai/search` (`blweb` vs `nlweb`), which violates ARD's own rule that a referral's URN-publisher FQDN binds to its serving domain. Which host the authors intended is **not provable from the spec** (the document disagrees with itself, and upstream still ships the mismatch as of 2026-06-19). The JSON examples in this wiki **canonicalize to `nlweb.ai`** — matching the URL, and the real NLWeb project — so the example obeys the domain-binding rule; treat the host itself as illustrative, not normative.

## How the modes compare

| Aspect | `auto` | `referrals` | `none` |
|--------|--------|-------------|--------|
| Upstream registries queried? | Yes, automatically | No (registry only points to them) | No |
| Who performs the merge? | The service | The client | N/A (local only) |
| Client sees other registries? | No (unified set) | Yes (`referrals[]`) | No |
| Client decides which to follow? | No | Yes | N/A |
| Number of HTTP calls by client | One | One + one per followed referral | One |

In short: `auto` pushes the merge onto the service; `referrals` returns pointers and lets the client re-issue and merge client-side; `none` stays local. The choice is the client's, made per request via the `federation` parameter.

## Federated routing (informative)

§7.2.1 "Query Processing and Resolution" is **Informative** (non-normative). It sketches how global discovery can be implemented under the hood via **Federated Routing** — for example over a DHT (an extended IPFS Kademlia) or via **DNS-AID**. This is background on possible registry implementations and is not required behavior; the normative contract is the `federation` parameter and the three modes above.

## Cross-network uniqueness (why federation is safe to merge)

Federation relies on identifiers being globally unique so that merging catalogs across registries cannot collide. Per Appendix C's fifth rationale point, **domain-anchored URNs guarantee global uniqueness via the DNS root**, "eliminating collision risk when merging catalogs across registries in `auto`/`referrals` modes." That is why the `identifier` format `urn:ai:<publisher>:<namespace>:<agent-name>` (RFC 8141, with a verifiable FQDN `<publisher>`) is mandatory — it is the stable primary key that lets independent registries pool results without ambiguity.

## Relationship to trust (do not confuse score with safety)

Federation merges **relevance-ranked** results. The `score` field (integer 0–100) on each result is **semantic relevance only**. Per §7.2 (normative MUST NOT):

> "It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."

When following referrals or consuming merged `auto` results, a client must still independently verify trust (extract the FQDN from the URN, confirm `trustManifest.identity` is bound to that domain, audit attestations, validate the detached JWS) before invoking anything. Federation decides *where to look*; trust is decided separately by the registry's curation and the client's verification.

## Worked end-to-end use (Integration Example)

The §9 Integration Example shows federation in practice for the prompt *"Book me a flight to Tokyo and file the travel expense report"*:

1. **Initial Registry Query** — the orchestrator queries the enterprise Agent Registry with `federation: "referrals"`.
2. **First Response** — the Registry returns an internal expense agent, plus referrals to other Registries.
3. **Federated Follow-up** — the orchestrator follows a referral to a public Agent Registry and queries it for flight-booking agents.
4. **Final Capability Invocation** — with both capabilities in hand, the orchestrator invokes each over its native protocol (A2A for booking, MCP for expense filing).

## See also

- [The ARD API](07-api.md) — `POST /search`, the request/response shapes, `score` and `source` fields.
- [Data Model](04-data-model.md) — catalog entries, the URN `identifier`, and `type` media types (including `application/ai-registry`).
- [Integration Example](09-integration-example.md) — the full federated walkthrough.
- [Identity & Trust](05-identity-and-trust.md) — why `score` is not a trust rating and how clients verify referrals.
- [Discovery](06-discovery.md) — how registries find and ingest the catalogs they later federate over.
