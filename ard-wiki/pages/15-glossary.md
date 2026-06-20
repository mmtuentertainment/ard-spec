---
id: glossary
title: Glossary
keywords:
  - glossary
  - ard terms
  - agentic resource
  - catalog entry
  - capability manifest
  - ai catalog
  - agent registry
  - discovery service
  - agent finder
  - trust manifest
  - attestation
  - provenance link
  - relevance score
  - representative queries
  - federation
  - referral
  - media type
  - urn identifier
  - well-known uri
  - host info object
  - ans
  - publisher
  - ai client
  - definitions
  - terminology
answers:
  - What does "agentic resource" mean in ARD?
  - What is the difference between a capability manifest, a catalog entry, and an agent registry?
  - What is a trust manifest, an attestation, and a provenance link?
  - What does the search "score" actually mean?
  - What is the difference between an Agent Registry and an Agent Finder?
  - What is the URN identifier format and what is the well-known URI?
  - What are the federation modes and what is a referral?
related:
  - overview
  - data-model
  - identity-and-trust
  - discovery
  - api
  - federation
  - ecosystem-positioning
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Glossary

> **Answers questions like:**
> - What does "agentic resource" mean in ARD, and how is it different from a catalog entry?
> - What is the difference between a capability manifest, an Agent Registry, and an Agent Finder?
> - What is a trust manifest, an attestation, and a provenance link?
> - What does the search `score` actually mean (and what does it *not* mean)?
> - What is the URN identifier format, and what is the well-known URI?
> - What are the three federation modes, and what is a referral?

This page collects every key term in the Agentic Resource Discovery (ARD) Specification (v0.9 Draft, Proposal, 2026-05-28) with a faithful definition drawn from the spec body and the formal schemas. Where a term has a precise field shape or a normative rule attached, it is shown verbatim. Many entries link to the dedicated page that covers the concept in full.

---

## Core concepts

### Agentic resource

Any external capability an AI client can call: an agent, an MCP server, a Skill, an API, a workflow, an AI Catalog entry, or similar. The "agentic resource" is the *thing being discovered* — ARD itself never executes it. ARD is a discovery layer that sits **before** invocation.

### ARD (Agentic Resource Discovery)

The open discovery protocol: how resources describe themselves, how clients ask "what agentic resource can help with this task?", and how discovery services answer — all **before** invocation. ARD is a discovery **envelope**, not an execution mechanism.

| Property | Value |
|----------|-------|
| Status | v0.9, "Draft," Status: Proposal, dated 2026-05-28 (announced 2026-06-17) |
| Normativity | Explicitly "NOT a normative standard yet." |
| Authors | Junjie Bu (Google), R.V.Guha (Microsoft), Shaun Smith (Hugging Face) |
| License | Apache-2.0 |
| Built on | The AI Catalog standard (Linux Foundation AI Catalog Working Group) |

### AI Catalog

The base, artifact-agnostic manifest standard that ARD builds on — the `ai-catalog.json` format. AI Catalog provides "the base artifact-agnostic data model, progressive trust layer, and verification rules"; ARD adds discovery fields (`representativeQueries`, `capabilities`), the inline `data` alternative, the mandated federated REST registry layer, filter syntax, error codes, URN naming, and federation on top. AI Catalog is a separate **normative v1.0** spec governed by a Technical Steering Committee (Google, Microsoft, Anthropic, PulseMCP).

### AI client

An orchestrator, agent, or harness that discovers resources via ARD and invokes the selected resources over their native mechanisms. The client is responsible for trust verification (the registry does not certify trust). A client characteristically: holds a configured allow-list of discovery endpoints, turns a task into a search, ranks/optionally federates, **verifies trust before using anything**, then connects.

### Publisher

Whoever hosts an `ai-catalog.json` manifest. The `<publisher>` segment of the URN identifier is a **verifiable fully-qualified domain name (FQDN)** that acts as the organizational trust anchor. Publishers retain **publishing sovereignty** — there is no central registration; "each service decides for itself" whether to index a published catalog.

---

## Data-model terms

See the [Data Model](04-data-model.md) page for full field tables.

### Capability manifest

Another name for the hosted `ai-catalog.json` file — the static JSON document that lists a publisher's available artifacts. It is served at the well-known path:

```
https://{domain}/.well-known/ai-catalog.json
```

Root structure:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `specVersion` | String | Required | Literal `"1.0"` (enforced as `enum:["1.0"]` in JSON Schema; `"1.0"` literal in CDDL). |
| `host` | Object | Optional (per formal schemas) | Host Info Object. |
| `entries` | Array | Required | Array of one-or-more Catalog Entry Objects. |

Nesting is recursive: a `data` object can itself be a full manifest (`specVersion` + `entries`).

### Catalog entry

A single resource description — the unit inside the manifest's `entries[]` array. The spec lead-in is: **"Each object in the `entries` array MUST contain:"**

Required fields: `identifier` (a URN), `displayName`, `type` (an IANA media type), and **exactly one of** `url` **XOR** `data` ("Exactly one of the following MUST be present"). Optional fields include `description`, `tags`, `capabilities`, `representativeQueries`, `version`, `updatedAt`, `metadata`, and `trustManifest`.

```json
{
  "identifier": "urn:ai:acme.com:travel:concierge",
  "displayName": "Corporate Travel Concierge",
  "type": "application/a2a-agent-card+json",
  "url": "https://api.acme.com/agents/concierge.json"
}
```

### Host Info Object

"Describes the operator of the catalog." Carried in the manifest's `host` field.

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `displayName` | String | Required | "Human-readable name of the host." |
| `identifier` | String | Optional | "Verifiable identifier (DID or domain)." (e.g., `did:web:acme.com`) |
| `documentationUrl` | String | Optional | "URL to documentation." |
| `logoUrl` | String | Optional | "URL to logo." |
| `trustManifest` | Object | Optional | "Trust metadata for the host." |

### Value-or-reference (strict)

The design rule that a catalog entry "must contain exactly one of two mutually exclusive keys": `url` (a remote reference) **XOR** `data` (the embedded artifact document inline). Never both, never neither. Enforced by JSON Schema `oneOf` (with `not`) and by the CDDL `content-delivery` group choice.

> **Document bug note:** one §4.4 example uses a key named `"inline"` instead of `"data"`. The canonical key is `data`; `inline` is non-conformant.

### `url`

"URL to retrieve the full artifact." One of the two mutually exclusive content-delivery keys (a remote reference).

### `data`

"The complete artifact document inline." The other content-delivery key (an embedded JSON object). Because nesting is recursive, a `data` object may itself be a full manifest.

### `type` field

"Type of the AI artifact," formatted as an **IANA Media Type**. The four media types named by the spec are:

| Media type | Identifies |
|------------|-----------|
| `application/mcp-server+json` | An MCP server |
| `application/a2a-agent-card+json` | An A2A agent card |
| `application/ai-catalog+json` | A nested catalog / bundle |
| `application/ai-registry+json` | A dynamic search endpoint (a registry) |

The `application/a2a-agent-card+json` and `application/mcp-server+json` types are "de-facto community standards tracking towards formal registration"; their full registration is "pending working group joint submission and the format may change."

### Media type

The IANA media type that appears in an entry's `type` field (see above).

### Capabilities

An optional array of "strings representing specific skills or tools (e.g., `["WeatherTool"]`) to enable fast discovery database filtering without full artifact lookup."

### Description vocabulary

"Catalog entries **MAY** use Schema.org vocabulary (or comparable structured schemas) in their descriptive fields." Any such markup can be "leveraged as filter dimensions in the Search API" — so "new attributes become filterable without changes to this specification."

---

## Identifier and naming terms

### URN identifier

The globally unique logical identifier of a catalog entry, used for discovery. It "**MUST use a domain-anchored URN namespace format**" complying with **IETF RFC 8141**:

```
urn:ai:<publisher>:<namespace>:<agent-name>
```

| Component | Required? | Meaning |
|-----------|-----------|---------|
| `urn` | Mandatory | Prefix indicating a Uniform Resource Name. |
| `ai` | Mandatory | The Namespace Identifier (NID) for the AI artifact / agent discovery ecosystem. |
| `<publisher>` | Mandatory | NSS root. MUST be a fully qualified domain name (FQDN) — the organizational trust anchor; MUST be verifiable against the cryptographic workload identity in the `trustManifest`. |
| `<namespace>` | **Optional** | Optional hierarchical segments separated by `:` (e.g., `finance:trading`). Multiple segments allowed. |
| `<agent-name>` | Mandatory | Terminal segment — the specific, logical short name (e.g., `assistant`, `pptx-creator`). |

JSON Schema regex: `^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$`. The identifier is an "abstract, permanent contract (the 'noun')" — transport bindings live separately in `url`/`data`, so infrastructure can move without breaking discovery.

### Publisher (URN segment) / `publisherId`

The `<publisher>` segment of the URN — a verifiable FQDN trust anchor. In the Search API, `publisher` is **derived** from the URN `<publisher>` segment, not a stored field. (`publisherId` appears as a comparable filter field in the Appendix A `GET /agents` filter table.)

### Well-known URI

The canonical static-discovery path for a capability manifest:

```
https://<domain>/.well-known/ai-catalog.json
```

It should be served over HTTPS with `Content-Type: application/json` and `Access-Control-Allow-Origin: *` ("crucial for crawlers").

### Agentmap directive

A line in a site's `robots.txt` that points crawlers to a catalog, reusing the open-web publish-once model:

```
Agentmap: https://example.com/catalog.json
```

### ANS (Agent Name Service)

A **complementary** secure-naming / identity layer (DNS-inspired, PKI/X.509). ARD handles *task discovery*; ANS handles *secure naming/identity*. A `trustManifest.identity` can reference ANS identities — "find the resource with ARD, and trust the name behind it with ANS."

---

## Service terms

See the [API](07-api.md) and [Federation](08-federation.md) pages for full behavior.

### Agent Registry / Registry / Discovery service

A service that indexes catalogs and exposes the standard REST search interface. **"Agent Registry" / "registry" is the formal term; "Discovery service" is informal.** Registries are described as "search engines for the agentic web": they crawl published catalogs, index their contents, and make them searchable, maintaining a "shared, continuously updated index." A registry **MUST** expose a standard HTTP REST search interface (`POST /search`) and **MUST** support Web Ingestion of `ai-catalog.json` files.

### Agent Finder

A **product** — a discovery service built on ARD — explicitly *not* the spec itself. Examples: the **GitHub Agent Finder** (`https://agentfinder.github.com/api/v1/search`) and **Hugging Face Discover** (`https://huggingface-hf-discover.hf.space/search`). Once connected via MCP, the universal tool name is `search`.

### Static Discovery

The decentralized layer: static JSON manifests (`ai-catalog.json`) hosted at well-known paths, discoverable via the well-known URI, the `Agentmap:` directive, the `<link rel="ai-catalog">` HTML tag, or DNS service-binding records.

### Dynamic Discovery

The active layer: searchable Registries that index static catalogs and expose dynamic search endpoints (e.g., `POST /search`).

### Web Ingestion

The **required** ingestion pipeline: "Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations **MUST** support this." Registries **MAY** additionally support scanning git repositories, npm registries, or OCI registries.

---

## Search and API terms

### Query model

The shared request shape for `/search` and `/explore`: a `query` object containing an optional `text` (natural-language need) and an optional `filter` (an object whose keys are **dot-separated field paths** into the entry, with array values). Composition: an entry matches if it satisfies `text` AND every `filter` constraint; **within a single key → OR; across keys → AND**.

### Relevance score (`score`)

An integer **0–100** attached to each search result, denoting **semantic relevance ranking** computed by the registry. It is the single most-cited normative line in the spec:

> "It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating. Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer." (§7.2)

The FAQ reinforces: "Safety is not computable by a discovery protocol." Trust is the registry's (curation) and the client's (verification) decision — never the `score`.

### `source`

The base URL of the registry that returned a given result; appears alongside `score` on each item in a `/search` response.

### Representative queries (`representativeQueries`)

An optional array of "Sample natural-language queries ... Used by registries to build semantic vector embeddings for search ranking." Normatively: **"SHOULD contain 2–5 examples"** (enforced as `minItems:2, maxItems:5` in JSON Schema; `[2*5 tstr]` in CDDL).

### Explore (facets)

The optional `POST /explore` endpoint returns an **aggregation (facets)** over the matched set rather than ranked entries. A registry that does not implement Explore "returns a `501 Not Implemented` HTTP status code." Explore does not federate.

### List (`GET /agents`)

The optional deterministic-browsing endpoint for developer portals: highly cacheable, strict database filtering, no relevance sort. Its `filter` parameter is an **EBNF string** (distinct from the query model's object filter).

### Protocol wrappers

The optional capability for a Registry to "additionally expose its search capability natively via an **MCP Tool** or an **A2A Skill**." The return response "MUST follow the same catalog entry format"; the request format is "pending further definition."

---

## Federation terms

See the [Federation](08-federation.md) page for the full behavior and worked example.

### Federation

How registries draw on each other to satisfy a search. The client controls it via the `federation` query parameter, whose three values are:

| Mode | Behavior |
|------|----------|
| `auto` (default) | The registry queries upstream registries automatically, merges their results with its own, and returns a single unified result set. |
| `referrals` | The registry returns its own results plus catalog entries for *other* registries the client may query; the client decides which to follow. |
| `none` | The registry searches only its own index. |

"You control the topology."

### Referral

A search-response entry pointing to another discovery service the client may query. Referrals appear in the response's `referrals[]` array as `{ identifier, displayName, type, url }` (no `score`), where `type` is `application/ai-registry` or `application/ai-registry+json`. In `referrals` mode the client re-issues the same search to each trusted referral `url` and merges client-side.

---

## Identity and trust terms

See the [Identity and Trust](05-identity-and-trust.md) page for full field tables and the verification flow.

### Trust manifest (`trustManifest`)

The **optional** object on a catalog entry (or host) carrying "Verifiable identity and trust metadata." It consolidates identity binding, attestations, provenance, and signatures, keeping the core entry lightweight while providing an enterprise-compliance hook "entirely separate from the artifact's native operational metadata."

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `identity` | String | Required | "Globally unique cryptographic workload identifier (e.g., a SPIFFE ID, DID, or HTTPS FQDN URI)." The cryptographic trust domain inside this identity **MUST align** with the authority domain root embedded in the discovery identifier namespace. |
| `identityType` | String | Optional | Type hint; enum `spiffe`/`did`/`https`/`other`. |
| `attestations` | Array | Optional | List of Attestation objects. |
| `provenance` | Array | Optional | List of Provenance Link objects. |
| `signature` | String | Optional | "Detached JWS signature computed over the Trust Manifest content." |

### Identity (`identity`)

The "Globally unique cryptographic workload identifier" inside the trust manifest. It accepts a **SPIFFE ID, a DID, or an HTTPS FQDN URI** (open list). It is decoupled from the entry's discovery identifier (the URN), but its cryptographic trust domain **MUST align** with the URN's authority domain root.

### Attestation

A verifiable compliance claim (e.g., SOC2, HIPAA, GDPR) referenced at a URI and optionally hashed.

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `type` | String | Required | "Attestation type (e.g., `SOC2-Type2`, `HIPAA-Audit`)." |
| `uri` | String | Required | "Location of the attestation document." |
| `mediaType` | String | Required (in schemas) | "Format of the attestation document (e.g. `application/pdf`)." |
| `digest` | String | Optional | "Cryptographic hash for integrity verification" (sha256 per JSON Schema). |

### Provenance link

A lineage record relating an artifact to a source.

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `relation` | String | Required | "Relationship type." Enum: `derivedFrom` / `publishedFrom` / `copiedFrom`. |
| `sourceId` | String | Required | "Identifier of the source artifact or data." |
| `sourceDigest` | String | Optional | "Digest of the source for verification." |

### Signature (detached JWS)

The optional `signature` field — "a detached JWS signature computed over the Trust Manifest content." ARD defers the algorithm, canonicalization, and key resolution to the parent AI Catalog spec, which specifies a detached JWS (RFC 7515) over the JCS-canonicalized (RFC 8785) manifest excluding `signature`.

---

## Formal-schema vocabulary

These are the three normative schema languages used by ARD; see the [Formal Schemas](10-appendices-and-schemas.md) page if available.

| Term | Meaning |
|------|---------|
| **CDDL (RFC 8610)** | The "authoritative, abstract structural syntax definition" (`spec/schemas/ard.cddl`), covering both JSON and CBOR. Root `start = ai-catalog-manifest`. |
| **JSON Schema (Draft 2020-12)** | `spec/schemas/ai-catalog.schema.json` (title `AICatalogManifest`); enforces the URN pattern, `oneOf` url-XOR-data, and `representativeQueries` 2–5. |
| **OpenAPI 3.1.0** | `spec/schemas/ard.openapi.yaml` (`info.version 0.5.0`); defines `POST /search`, `POST /explore`, `GET /agents`. |

> **Three version tracks** coexist: the spec body is **v0.9**, the OpenAPI/conformance CLI is **0.5.0**, and the manifest `specVersion` is the literal **"1.0"**.

---

## See also

- [Overview](01-overview.md) — what ARD is and the problem it solves
- [Data Model](04-data-model.md) — the manifest, catalog entry, host info, and `type` field in full
- [Identity and Trust](05-identity-and-trust.md) — trust manifest, attestations, provenance, and verification
- [Discovery](06-discovery.md) — static vs dynamic discovery and ingestion pipelines
- [API](07-api.md) — `POST /search`, `/explore`, `GET /agents`, and the query model
- [Federation](08-federation.md) — `auto` / `referrals` / `none` and referrals
- [Ecosystem Positioning](13-ecosystem-positioning.md) — MCP, A2A, AI Catalog, ANS, and other standards
