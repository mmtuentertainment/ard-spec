---
id: design-principles
title: Core Design Principles
keywords:
  - design principles
  - search-first discovery
  - scalability beyond context windows
  - context window
  - artifact-agnostic envelope
  - clean envelope
  - strict value-or-reference
  - url xor data
  - universal baseline for federation
  - http rest search interface
  - separation of concerns
  - authentication delegation
  - distribution infrastructure
  - iana media type
  - type field
  - iana registration caveat
  - mobile app store paradigm
  - rfc 2119
answers:
  - What are the six core design principles of ARD?
  - Why does ARD use search instead of pre-installing agents?
  - How does ARD scale beyond LLM context windows?
  - What is the artifact-agnostic envelope and the type field?
  - Why must a catalog entry contain exactly one of url or data?
  - Why must an Agent Registry expose an HTTP REST search interface?
  - How does ARD handle authentication and distribution (separation of concerns)?
  - Are the ARD media types registered with IANA yet?
related:
  - overview
  - problem-and-mental-model
  - data-model
  - the-ard-api
  - federation
  - identity-and-trust
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Core Design Principles

> **Answers questions like:**
> - What are the six core design principles behind the Agentic Resource Discovery (ARD) specification?
> - Why does ARD discover capabilities through search rather than pre-installing or hardcoding them?
> - How does moving tool selection out of the LLM let ARD scale to thousands or millions of capabilities?
> - What does the "artifact-agnostic envelope" mean, and why is `type` an IANA Media Type?
> - Why must a catalog entry carry exactly one of `url` or `data` (never both)?
> - Why must every Agent Registry expose a standard HTTP REST search interface?
> - How does ARD keep authentication and distribution out of the discovery layer?
> - Are `application/mcp-server+json` and `application/a2a-agent-card+json` actually registered with IANA yet?

ARD is built on **six core design principles** (dossier §3). Together they define ARD as a *discovery layer that sits before invocation* — it catalogs, indexes, and searches "agentic resources" (MCP servers, A2A agents, Skills, APIs, workflows) but never executes anything itself. Each principle is given below with its definition and its rationale, exactly as drawn from the specification, followed by the important IANA-registration caveat that qualifies the `type` field.

## Summary table

| # | Principle | Definition | Rationale |
|---|-----------|------------|-----------|
| 3.1 | **Search-First Discovery** | Agents are discovered dynamically through search rather than pre-installed (rejecting the "mobile app store paradigm"). Registries maintain a "shared, continuously updated index." | Capabilities become discoverable "the moment they are published"; avoids per-agent manual install. |
| 3.2 | **Scalability Beyond Context Windows** | Move the selection problem out of the LLM into a dedicated search service using "information retrieval techniques." | Injecting all descriptions "does not scale"; enables scaling to "thousands or millions of capabilities" without consuming context tokens. |
| 3.3 | **Artifact-Agnostic Envelope** | ARD does not define/constrain the internal schema of agent types (MCP, A2A, etc.). It is a "clean envelope" using a `type` field (an IANA Media Type) to identify what an artifact is, delegating artifact-specific metadata to the respective protocol specs. | Maximum interoperability; future-proof ("whatever comes next"). |
| 3.4 | **Strict Value-or-Reference** | A catalog entry "must contain exactly one of two mutually exclusive keys": `url` (remote reference) **XOR** `data` (embedded JSON object). | "Safe parsing and predictable behavior in enterprise environments." |
| 3.5 | **Universal Baseline for Federation** | "An Agent Registry **MUST** expose a standard HTTP REST search interface." Specialized protocols may be used for execution, but discovery requires a universal HTTP-accessible baseline. | Any system can participate "regardless of its execution stack." |
| 3.6 | **Separation of Concerns** | **Authentication is delegated** to the specific artifact protocol (not the discovery layer). **Distribution is infrastructure** — physical delivery (OCI, npm) is left to backend implementation and "not part of the discovery record." | "Maintain a clean and implementable standard." |

## 3.1 Search-First Discovery

**Definition.** Agentic resources are discovered *dynamically through search* rather than pre-installed or hardcoded. The principle explicitly rejects the **"mobile app store paradigm"** in which a user or developer must "install" each agent before it can be used. Instead, registries maintain a **"shared, continuously updated index"** of published capabilities.

**Rationale.** Capabilities become discoverable **"the moment they are published,"** which removes the per-agent manual-install / hardcoding step. This reframes the bottleneck of the agentic web: *"The bottleneck is no longer invocation. It is discovery."* Manual wiring (find → judge usefulness/trust → connect → keep it current) works for a handful of tools and breaks when every product, team, vendor, and org publishes its own.

Search-first discovery can happen at **build time** (wiring tools into an agent) or at **run time** (looking one up mid-task), over a corpus ranging from **wide open** (the web) to **tightly curated** (enterprise-approved) — "anything in between." Enterprises are expected to prefer the curated case.

## 3.2 Scalability Beyond Context Windows

**Definition.** The capability-selection problem is moved **out of the LLM** and into a **dedicated search service** that uses "information retrieval techniques" (semantic ranking, filtering, richer publisher/compliance/usage signals).

**Rationale.** The prevailing model selects tools by injecting **all** tool descriptions into the context window, **"which does not scale."** By delegating selection to a search service, ARD enables scaling to **"thousands or millions of capabilities"** without consuming context-window tokens. A search returns only the top ~2–3 relevant schemas, shrinking the working set from thousands of candidates down to a handful that actually enter the LLM's context.

> This principle is the practical link between ARD and the search ranking machinery: each entry's `representativeQueries` (SHOULD contain 2–5 examples) are used by registries to build semantic vector embeddings for ranking — see [Data Model](04-data-model.md) and [The ARD API](07-api.md).

## 3.3 Artifact-Agnostic Envelope

**Definition.** ARD does **not** define or constrain the *internal* schema of any agent type (MCP, A2A, Skills, APIs, etc.). It is a **"clean envelope"**: a `type` field — formatted as an **IANA Media Type** — identifies *what* an artifact is, while all artifact-specific metadata is delegated to the respective protocol specifications.

**Rationale.** This maximizes interoperability and keeps ARD **future-proof** — the envelope can carry **"whatever comes next"** without changing the discovery standard. Any structured schema (e.g. Schema.org vocabulary) placed in an entry's descriptive fields can be leveraged as filter dimensions in the Search API, so "new attributes become filterable without changes to this specification."

**The four IANA Media Types used by the spec** (carried in the entry `type` field):

| `type` value | Identifies |
|--------------|-----------|
| `application/mcp-server+json` | An MCP (Model Context Protocol) server |
| `application/a2a-agent-card+json` | An A2A (Agent2Agent) Agent Card |
| `application/ai-catalog+json` | A nested catalog / bundle (recursive manifest) |
| `application/ai-registry+json` | A dynamic search endpoint (used for `referrals[]`) |

> Other `type` values observed across spec examples include `application/parquet` (datasets), `application/ai-skill`, and `application/ai-skill+md`. The `application/ai-registry` value also appears without the `+json` suffix. The four media types above are the ones the spec centers on.

### IANA registration caveat (§3.3) — the key draft/instability flag

The `type` field's media types are **not yet formally registered**. The specification flags this explicitly:

- The types `application/a2a-agent-card+json` and `application/mcp-server+json` are **"de-facto community standards tracking towards formal registration."**
- Full type registrations are **"pending working group joint submission and the format may change."**
- By contrast, the well-known path `/.well-known/agent-card.json` is described as an **"officially registered permanent entry."**
- **Interim guidance (verbatim):** *"omit strict verification of these types by intermediaries."*

Note also a cross-spec drift: ARD uses `application/mcp-server+json`, whereas the parent AI Catalog standard and the formal schemas use `application/mcp-server-card+json`. Treat the ARD value as canonical *within ARD*, but expect the registered form to settle during working-group submission.

## 3.4 Strict Value-or-Reference

**Definition.** A catalog entry **"must contain exactly one of two mutually exclusive keys"**:

- **`url`** — a remote reference (a URL to retrieve the full artifact), **XOR**
- **`data`** — the complete artifact document embedded inline as a JSON object.

It is **never both, never neither.** The §4.2 lead-in states: **"Exactly one of the following MUST be present."**

```json
{
  "identifier": "urn:ai:example.com:weather-server",
  "displayName": "Global Weather Service",
  "type": "application/mcp-server+json",
  "url": "https://weather.example.com/mcp"
}
```

```json
{
  "identifier": "urn:ai:acme.com:tools:calculator",
  "displayName": "Inline Calculator",
  "type": "application/mcp-server+json",
  "data": {
    "specVersion": "1.0",
    "entries": [ /* the complete artifact document inline */ ]
  }
}
```

**Rationale.** The strict either/or guarantees **"safe parsing and predictable behavior in enterprise environments"** — a parser always knows exactly where the artifact body lives. The rule is enforced in both formal schemas: JSON Schema (Draft 2020-12) uses a `oneOf` with `not`, and CDDL (RFC 8610) uses the `content-delivery` group choice (`url: tstr // data: {...}`).

> **Document bug to be aware of:** one §4.4 "Solo Developer" example mistakenly uses a key named `"inline"` instead of `"data"`. The canonical key is **`data`** (confirmed by §3.4, the §4.2 field table, the JSON Schema `oneOf`, and the CDDL `content-delivery` group). Treat `inline` as non-conformant. See [Data Model](04-data-model.md).

## 3.5 Universal Baseline for Federation

**Definition.** **"An Agent Registry MUST expose a standard HTTP REST search interface."** Specialized protocols may still be used for *execution*, but *discovery* requires a single, universally HTTP-accessible baseline.

**Rationale.** A common HTTP REST floor lets **any** system participate **"regardless of its execution stack."** Because the REST interface is mandated, registry-to-registry routing (federation) reduces to a simple HTTP operation, controlled by the client via the `federation` query parameter (`auto` | `referrals` | `none`).

> **Normative note:** Within §§1–3 of the spec as rendered, **§3.5's MUST is the only capitalized RFC-2119 keyword.** §3.4's "must" and §3.3's "should"/"may" appear as lowercase prose, which leaves their formal normativity ambiguous. The concrete conformance consequence of §3.5 lives in [The ARD API](07-api.md): `POST /search` is the single REQUIRED endpoint, while `POST /explore` and `GET /agents` are OPTIONAL. See also [Federation](08-federation.md).

## 3.6 Separation of Concerns

**Definition.** Two adjacent concerns are deliberately kept *out* of the discovery layer:

- **Authentication is delegated** to the specific artifact protocol — it is **not** handled by the discovery layer. (Consistent with this, the OpenAPI spec defines no `securitySchemes` despite returning 401 responses.)
- **Distribution is infrastructure** — physical delivery via mechanisms like **OCI** or **npm** is left to the backend implementation and is **"not part of the discovery record."**

**Rationale.** Excluding auth and distribution keeps ARD a **"clean and implementable standard."** Identity and trust are similarly factored into a separate, optional `trustManifest` object rather than baked into the core entry, which keeps the discovery record lightweight. See [Identity and Trust](05-identity-and-trust.md).

## How the principles reinforce each other

- **3.1 (Search-First)** creates the demand for a search service; **3.2 (Scalability)** explains *why* that service must live outside the LLM.
- **3.3 (Envelope)** keeps the searchable record small and protocol-neutral; **3.4 (Value-or-Reference)** makes that record unambiguous to parse.
- **3.5 (Universal Baseline)** guarantees the search service is reachable by anyone over HTTP REST, which is what makes federation a simple HTTP call.
- **3.6 (Separation of Concerns)** prevents the discovery layer from absorbing authentication and distribution, which would otherwise bloat it and couple it to specific execution stacks.

A consequence that spans several principles: a search result's `score` is a **0–100 semantic relevance** signal only. Per §7.2 (a normative MUST NOT): *"It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."* Relevance (the search service's job) and trust (the registry's curation and the client's verification job) are decoupled — a direct expression of separation of concerns. See [Identity and Trust](05-identity-and-trust.md) and [The ARD API](07-api.md).

## See also

- [Overview](01-overview.md) — what ARD is and its status (v0.9 Draft, Proposal)
- [Problem and Mental Model](02-problem-and-mental-model.md) — the install/hardcode and context-window problems these principles solve
- [Data Model](04-data-model.md) — the `ai-catalog.json` manifest, catalog entry fields, `url`/`data`, and the `type` field
- [The ARD API](07-api.md) — the mandated `POST /search` interface and the relevance `score`
- [Federation](08-federation.md) — `auto` / `referrals` / `none` modes enabled by the universal HTTP baseline
- [Identity and Trust](05-identity-and-trust.md) — the optional `trustManifest`, delegated authentication, and the relevance-not-trust rule
