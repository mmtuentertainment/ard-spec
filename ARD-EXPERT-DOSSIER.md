# The Agentic Resource Discovery (ARD) Specification â€” Expert Reference Dossier

> Compiled from the official specification (`agenticresourcediscovery.org/spec/`), the full site, the formal schemas (CDDL/JSON Schema/OpenAPI in `ards-project/ard-spec`), the parent `Agent-Card/ai-catalog` standard, and ecosystem research. Where sources conflict or could not be confirmed, this is flagged explicitly. The single source of truth is `spec/ard.md` in `github.com/ards-project/ard-spec`, rendered at `agenticresourcediscovery.org/spec/`.

---

## 1. Executive Summary

**What it is.** ARD (Agentic Resource Discovery) is an open specification that defines how "agentic resources" â€” MCP servers, A2A agents, Skills, APIs, workflows, and other callable services â€” are cataloged, discovered, and searched across federated networks, so an AI client can dynamically find the right capability for a task instead of having it pre-installed or hardcoded. It is a **discovery layer that sits *before* invocation**; it never executes anything itself.

**Status.** **v0.9, "Draft," Status: Proposal, dated May 28, 2026** (publicly announced June 17, 2026). The spec explicitly states it is "NOT a normative standard yet." (Note the version split across artifacts â€” see Â§15.)

**Authors & backing.** Authored by **Junjie Bu (Google)**, **R.V. Guha (Microsoft)**, and **Shaun Smith (Hugging Face)**. Repo license **Apache-2.0**. Backed by a coalition of (per the Contributors page) **11 "ARD Design and Support Organizations": Cisco, Databricks, GitHub, GoDaddy, Google, Hugging Face, Microsoft, Nvidia, Salesforce, ServiceNow, Snowflake** (AWS contributors appear in the per-person list but AWS is *not* in the org block â€” flagged inconsistency). Built on top of the **AI Catalog** standard from the AI Catalog Working Group under the Linux Foundation.

**Elevator pitch (verbatim, Google):** *"Just as the open web democratized information, ARD democratizes AI resource discovery."* ARD lets a client ask one question â€” *"what agentic resource can help with this task?"* â€” and get back matching capabilities: what each does, who provides it, where it lives, and how to reach it.

---

## 2. The Problem & The Mental Model

**The "install/hardcode" problem.** The prevailing model requires users or developers to explicitly *"install"* or hardcode each agent before use (the "mobile app store paradigm"). The site frames discovery â€” not invocation â€” as the bottleneck: *"The bottleneck is no longer invocation. It is discovery."* Manual wiring (find â†’ judge usefulness/trust â†’ connect â†’ keep it current) works for a handful of tools and breaks when every product, team, vendor, and org publishes its own.

**The context-window problem.** Most LLMs select tools by injecting **all** tool descriptions into the context window, *"which does not scale."* ARD moves the selection problem **outside** the LLM into a dedicated search service, where richer signals (representative queries, publisher identity, compliance metadata, usage patterns) can be leveraged **without consuming context-window tokens**. The FAQ says a search returns only the top ~2â€“3 relevant schemas, shrinking context from thousands of candidates to a handful.

**Search-first discovery.** Capabilities are discovered *dynamically through search* the moment they are published; registries maintain a *"shared, continuously updated index."* Discovery can happen at **build time** (wiring tools into an agent) or **run time** (looking one up mid-task), over a corpus that is **wide open** (the web) or **tightly curated** (enterprise-approved) â€” *"anything in between."* Enterprises are expected to prefer the curated case.

**The best analogy.** The strongest analogy is **search engines for agents** â€” Google's blog calls registries *"search engines for the agentic web. They crawl published catalogs, index their contents, and make them searchable."* Secondarily, it borrows the **robots.txt / sitemap / `.well-known`** publish-once-discover-by-many model of the open web (ARD literally reuses a `robots.txt` `Agentmap:` directive and a `/.well-known/` path). The DNS analogy applies to **identity/uniqueness** (domain-anchored URNs leverage DNS's global uniqueness). Note: the spec's *conceptual* pages do not state these analogies explicitly â€” they are drawn from the launch blogs and design.

---

## 3. Core Design Principles (all six)

| # | Principle | Definition | Rationale |
|---|-----------|------------|-----------|
| 3.1 | **Search-First Discovery** | Agents are discovered dynamically through search rather than pre-installed (rejecting the "mobile app store paradigm"). Registries maintain a "shared, continuously updated index." | Capabilities become discoverable "the moment they are published"; avoids per-agent manual install. |
| 3.2 | **Scalability Beyond Context Windows** | Move the selection problem out of the LLM into a dedicated search service using "information retrieval techniques." | Injecting all descriptions "does not scale"; enables scaling to "thousands or millions of capabilities" without consuming context tokens. |
| 3.3 | **Artifact-Agnostic Envelope** | ARD does not define/constrain the internal schema of agent types (MCP, A2A, etc.). It is a "clean envelope" using a `type` field (an IANA Media Type) to identify what an artifact is, delegating artifact-specific metadata to the respective protocol specs. | Maximum interoperability; future-proof ("whatever comes next"). |
| 3.4 | **Strict Value-or-Reference** | A catalog entry "must contain exactly one of two mutually exclusive keys": `url` (remote reference) **XOR** `data` (embedded JSON object). | "Safe parsing and predictable behavior in enterprise environments." |
| 3.5 | **Universal Baseline for Federation** | "An Agent Registry **MUST** expose a standard HTTP REST search interface." Specialized protocols may be used for execution, but discovery requires a universal HTTP-accessible baseline. | Any system can participate "regardless of its execution stack." |
| 3.6 | **Separation of Concerns** | **Authentication is delegated** to the specific artifact protocol (not the discovery layer). **Distribution is infrastructure** â€” physical delivery (OCI, npm) is left to backend implementation and "not part of the discovery record." | "Maintain a clean and implementable standard." |

**Â§3.3 IANA registration NOTE (the key draft/instability flag):** the types `application/a2a-agent-card+json` and `application/mcp-server+json` are *"de-facto community standards tracking towards formal registration."* Full type registrations are *"pending working group joint submission and the format may change."* The well-known path `/.well-known/agent-card.json` is an "officially registered permanent entry." Interim guidance: *"omit strict verification of these types by intermediaries."*

**Normative keyword note:** Only **Â§3.5's MUST** is a capitalized RFC-2119 keyword in Â§Â§1â€“3 as rendered; Â§3.4's "must" and Â§3.3's "should"/"may" are lowercase prose (ambiguous whether formally normative).

---

## 4. Data Model

### 4.1 The Capability Manifest (`ai-catalog.json`)

A static JSON manifest hosted at **`/.well-known/ai-catalog.json`** lists available artifacts. Root structure:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `specVersion` | String | **Required** | Literal `"1.0"` in all examples and enforced as `enum:["1.0"]` in JSON Schema / literal `"1.0"` in CDDL. |
| `host` | Object | Optional (CDDL/JSON Schema); shown in every example | Host Info Object (Â§4.3). *Note: Â§6/ecosystem notes describe it as "required"; the formal schemas mark it optional.* |
| `entries` | Array | **Required** | Array of one-or-more Catalog Entry Objects. |

Nesting is recursive â€” a `data` object can itself be a full manifest (`specVersion` + `entries`). Distinct `type` values seen across the spec: `application/a2a-agent-card+json`, `application/mcp-server+json`, `application/ai-catalog+json` (nested catalog/bundle), `application/ai-registry+json` (dynamic search endpoint), `application/parquet` (dataset), `application/ai-skill`, `application/ai-skill+md`.

### 4.2 Catalog Entry Object

Lead-in: **"Each object in the `entries` array MUST contain:"**

**Required fields:**

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `identifier` | String | "Globally unique logical identifier for discovery. **MUST use a domain-anchored URN namespace format** (`urn:ai:<publisher>:<namespace>:<agent-name>`) where `<publisher>` is a verifiable domain name." |
| `displayName` | String | "Human-readable name." |
| `type` | String | "Type of the AI artifact." (Definition does *not* say "IANA" â€” that is inferred from examples; see caveat.) |

**Value-or-Reference â€” "Exactly one of the following MUST be present":**

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `url` | String | "URL to retrieve the full artifact." |
| `data` | Object | "The complete artifact document inline." |

> **Document bug:** the first Â§4.4 "Solo Developer" example uses a key named `"inline"` instead of `"data"`. The canonical key is **`data`** (confirmed by Â§3.4, the Â§4.2 table, the JSON Schema `oneOf`, and CDDL `content-delivery`). The client guide also mentions reading "inline `data`." Treat `data` as canonical; `inline` is non-conformant.

**Optional fields:**

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `description` | String | "Short description." |
| `tags` | Array | "Keywords for filtering." |
| `capabilities` | Array | "Strings representing specific skills or tools (e.g., `["WeatherTool"]`) to enable fast discovery database filtering without full artifact lookup." |
| `representativeQueries` | Array | "Sample natural-language queries... Used by registries to build semantic vector embeddings for search ranking. **SHOULD contain 2â€“5 examples.**" (Enforced as `minItems:2, maxItems:5` in JSON Schema; `[2*5 tstr]` in CDDL.) |
| `version` | String | "Version of the artifact." |
| `updatedAt` | String | "ISO 8601 timestamp." (`format: date-time`.) |
| `metadata` | Map | "Custom metadata key-value pairs." (JSON Schema constrains values to string/number/boolean/null.) |
| `trustManifest` | Object | "Verifiable identity and trust metadata." (Â§5.) |

### 4.2.1 / Appendix C â€” URN Identifier Format & Full Rationale

**Exact format:** `urn:ai:<publisher>:<namespace>:<agent-name>` â€” "MUST follow a standardized, domain-anchored URN format complying with **IETF RFC 8141**." JSON Schema regex: `^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$`.

| Component | Required? | Definition (verbatim) |
|-----------|-----------|------------------------|
| `urn` | Mandatory | "Prefix indicating a Uniform Resource Name." |
| `ai` | Mandatory | "The Namespace Identifier (NID), designating the AI artifact and agent discovery ecosystem." |
| `<publisher>` | Mandatory | NSS root. "MUST be a fully qualified domain name (FQDN)... organizational trust anchor... MUST be verifiable against the cryptographic workload identity in the `trustManifest`." |
| `<namespace>` | **Optional** | "Optional hierarchical segments separated by `:` (e.g., `finance:trading`)." Multiple segments allowed. |
| `<agent-name>` | Mandatory | "Terminal segment representing the specific, logical short name (e.g., `assistant`, `pptx-creator`)." |

**Appendix C â€” the five-point rationale for restricting to URNs (vs arbitrary URIs):**

1. **Nomenclature Stability (Immutable Noun vs Mutable Location).** HTTP URLs conflate logical identity with physical location; migrations break URLs. The `urn:ai:` identifier is an "abstract, permanent contract (the 'noun')"; transport bindings live in `url`/`data`, so infrastructure can evolve without breaking discovery/indexing/orchestration.
2. **Strict Separation of Concerns.** Federated registries need a stable primary key; zero-trust runtimes need dynamic cryptographic tokens (SPIFFE/DIDs/X.509). The URN decouples the searchable handle from the security principal.
3. **Decentralized Trust & Authority Binding.** Mandating `<publisher>` be a valid FQDN establishes a verifiable authority anchor. Registries extract the domain and cross-reference it with `trustManifest.identity`; without a valid cryptographic attestation issued by that domain, the capability is rejected â€” *"zero-trust verification without requiring a centralized naming committee."*
4. **Search & Discovery Ergonomics (The @ Resolution Pattern).** Structured hierarchy lets engines parse components deterministically and resolve intuitive handles like `Assistant@Acme` (with a "verified Acme shield").
5. **Cross-Network Uniqueness & Federation Scalability.** Domain-anchored URNs guarantee global uniqueness via the DNS root, eliminating collision risk when merging catalogs across registries in `auto`/`referrals` modes.

### 4.3 Host Info Object

"Describes the operator of the catalog."

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `displayName` | String | **Required** | "Human-readable name of the host." |
| `identifier` | String | Optional | "Verifiable identifier (DID or domain)." (e.g., `did:web:acme.com`.) |
| `documentationUrl` | String | Optional | "URL to documentation." |
| `logoUrl` | String | Optional | "URL to logo." |
| `trustManifest` | Object | Optional | "Trust metadata for the host." |

### The `type` field / IANA media types

The `type` value is formatted as an **IANA Media Type** (inferred from examples + the CDDL/JSON Schema comments; the Â§4.2 prose definition itself omits "IANA"). Observed values: `application/a2a-agent-card+json`, `application/mcp-server+json` (NB: the parent AI Catalog and the schemas use `application/mcp-server-card+json` â€” see Â§13/Â§15 drift), `application/ai-catalog+json`, `application/ai-registry+json` / `application/ai-registry`, `application/ai-skill`, `application/ai-skill+md`, `application/parquet`. These are "de-facto community standards tracking towards formal IANA registration."

### Strict value-or-reference rule

`url` and `data` are **mutually exclusive â€” exactly one present**. JSON Schema enforces via `oneOf` with `not`; CDDL via the `content-delivery` group choice (`//`).

### 4.5 Description Vocabulary

"Catalog entries **MAY** use Schema.org vocabulary (or comparable structured schemas) in their descriptive fields." Any Schema.org markup can be "leveraged as filter dimensions in the Search API" (pricing, geographic coverage, supported languages, certifications). "New attributes become filterable without changes to this specification."

---

## 5. Identity & Trust

Identity binding, attestations, provenance, and signatures are consolidated into the **optional** `trustManifest` object (defined in the ai-catalog spec). This keeps the core entry lightweight while providing an enterprise-compliance hook, "entirely separate from the artifact's native operational metadata."

### 5.1 Trust Manifest Object

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `identity` | String | **Required** | "Globally unique cryptographic workload identifier (e.g., a SPIFFE ID, DID, or HTTPS FQDN URI). Decoupled from the entry's discovery identifier. The cryptographic trust domain inside this identity **MUST align** with the authority domain root embedded in the discovery identifier namespace." |
| `identityType` | String | Optional | "Type hint... (e.g., `did`, `spiffe`, `https`)." CDDL/JSON Schema enum: `spiffe`/`did`/`https`/`other`. |
| `attestations` | Array | Optional | "List of Attestation objects providing verifiable claims." |
| `provenance` | Array | Optional | "List of Provenance Link objects recording lineage." |
| `signature` | String | Optional | "Detached JWS signature computed over the Trust Manifest content." |

*(JSON Schema also defines an optional `trustSchema` sub-object: required `identifier` + `version`; optional `governanceUri`, `verificationMethods[]` e.g. `['did','x509','dns-01']`. This is richer in the parent AI Catalog spec.)*

### 5.2 Attestation Object

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `type` | String | **Required** | "Attestation type (e.g., `SOC2-Type2`, `HIPAA-Audit`)." |
| `uri` | String | **Required** | "Location of the attestation document." |
| `mediaType` | String | Required (in CDDL/JSON Schema; absent from Â§5.2 prose table) | "Format of the attestation document (e.g. `application/pdf`)." |
| `digest` | String | Optional | "Cryptographic hash for integrity verification" (sha256 per JSON Schema). |

### 5.3 Provenance Link Object

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `relation` | String | **Required** | "Relationship type." CDDL/JSON Schema enum: `derivedFrom`/`publishedFrom`/`copiedFrom`. |
| `sourceId` | String | **Required** | "Identifier of the source artifact or data." |
| `sourceDigest` | String | Optional | "Digest of the source for verification." |

"For full verification procedures (signature checking, key resolution), refer to the core ai-catalog specification."

### SPIFFE / DIDs / JWS â€” what is signed

- **`identity`** accepts a SPIFFE ID, a DID, or an HTTPS FQDN URI (open list, not closed). `identityType` hints which.
- **JWS:** the `signature` is a **detached JWS computed over the Trust Manifest content** (optional). The parent AI Catalog spec specifies it as a **detached JWS (RFC 7515) over the JCS-canonicalized (RFC 8785) manifest excluding `signature`**. ARD Â§5 defers algorithm, canonicalization, and key resolution to the ai-catalog spec (gap in ARD itself).
- **Client verification flow (from the build-a-client guide):** (1) extract the FQDN from the URN; (2) fetch the manifest and confirm `trustManifest.identity` (SPIFFE/`did:web`) is bound to that domain; (3) audit `attestations` (SOC2/HIPAA/GDPR); (4) validate the detached JWS.

### The critical "score is relevance, NOT trust/safety" rule

From Â§7.2 (normative, MUST NOT) â€” *"The `score` parameter denotes **semantic relevance ranking** (0-100) computed by the search registry... It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating. Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer."* The FAQ reinforces: *"Safety is not computable by a discovery protocol."* Trust is the **registry's** (curation) and **client's** (verification) decision.

---

## 6. Discovery

Two operational layers: **Static Discovery** (decentralized static JSON manifests) and **Dynamic Discovery** (active, searchable Registries that index static catalogs and expose dynamic search endpoints).

### 6.1 Discovery Mechanisms

| # | Mechanism | Exact form |
|---|-----------|-----------|
| 1 | **Well-Known URI** | `https://{domain}/.well-known/ai-catalog.json` |
| 2 | **Agentmap Directive** (in `robots.txt`) | `Agentmap: https://example.com/catalog.json` |
| 3 | **HTML Link Tag** (in `<head>`) | `<link rel="ai-catalog" href="...">` |
| 4 | **DNS Service Binding records** | `_catalog._agents.example.com` â†’ static manifest; `_search._agents.example.com` â†’ dynamic Agent Registry search endpoint |

**DNS record-type ambiguity:** Â§6 says "Service Binding records" but specifies **no concrete DNS record type** (no SVCB/HTTPS/TXT/SRV, no RFC). However, the **publishing guide** concretely uses: a **`TXT`** record at `_catalog._agents.yourdomain.com` with value `"url=https://...ai-catalog.json"`, and an **`SRV`** record at `_search._agents.yourdomain.com` (port 443, target host). Ecosystem notes cite RFC 2782 (SRV). Treat the publishing-guide TXT/SRV as the concrete, current guidance; the spec body is under-specified here.

### 6.2 Ingestion Pipelines

| Pipeline | Status | Detail |
|----------|--------|--------|
| **Web Ingestion** | **Required** | "Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations **MUST** support this." |
| **Additional Pipelines** | **Optional** | "Registries **MAY** support scanning **git repositories, npm registries, or OCI registries** as indicated by their configuration." |

---

## 7. The ARD API

Mandated transport: HTTP REST. Formalized in OpenAPI **3.1.0** (`ard.openapi.yaml`, `info.title: Agentic Resource Discovery Registry API`, `info.version: 0.5.0`). **Only `POST /search` is mandatory for conformance** ("the REST API is mandated as the floor for interoperability"). No `securitySchemes` are defined despite 401 responses (auth is delegated, Â§3.6).

> **Source defect:** the spec body numbers two sections "7.3" (Explore *and* Protocol Wrappers). The repo TOC renumbers Protocol Wrappers as **Â§7.5**. This dossier uses Â§7.5 for Protocol Wrappers.

### Conformance matrix

| Endpoint | Status | `text` | `filter` |
|----------|--------|--------|----------|
| `POST /search` | **REQUIRED** | required | optional |
| `POST /explore` | OPTIONAL | optional | optional (both absent â†’ aggregate entire registry) |
| `GET /agents` | OPTIONAL | n/a | uses EBNF string `filter` |
| Protocol Wrappers (MCP Tool / A2A Skill) | OPTIONAL | protocol-specific | protocol-specific |

### 7.1 The Query Model (shared by /search and /explore)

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

- `text` (String): natural-language need; narrows by semantic relevance.
- `filter` (Object): keys are **dot-separated field paths** into the entry; values are arrays (a bare scalar accepted as a single-element array).
- **Composition:** an entry matches if it satisfies `text` (when present) **AND** every `filter` constraint. **Within a single key â†’ OR; across keys â†’ AND.** Array-valued fields match if any element satisfies.
- **Extensibility:** "Any attribute present in a catalog entry **MAY** be used as a filter key" â€” standard fields, nested `trustManifest.*`/`host.*`, custom `metadata.*`, Schema.org fields. `publisher` is *derived* from the URN `<publisher>` segment, not a stored field.
- Normative: registries **SHOULD** support filtering on common standard fields; a registry **MAY** reject an unsupported filter path with **400**.

### 7.2 Search â€” `POST /search` (REQUIRED)

**Request** (additional root-level fields beyond `query`):

| Field | Type | Default / constraints |
|-------|------|------------------------|
| `query` | Object | Required. |
| `federation` | String | `auto` (default), `referrals`, `none`. |
| `pageSize` | Integer | Optional, root-level. **default 10, max 100.** |
| `pageToken` | String | Optional, root-level. Pagination cursor. |

**Response:**

```json
{
  "results": [
    { "identifier": "urn:ai:acme.com:agent:assistant", "displayName": "Corporate Assistant (A2A)",
      "type": "application/a2a-agent-card+json", "url": "https://api.acme.com/agents/assistant.json",
      "score": 95, "source": "https://registry.acme.com/api/v1/" },
    { "identifier": "urn:ai:example.com:weather-server", "displayName": "Global Weather Service",
      "type": "application/mcp-server+json", "url": "https://weather.example.com/mcp",
      "capabilities": ["WeatherTool"], "score": 88, "source": "https://finder.external.org/api/" }
  ],
  "referrals": [
    { "identifier": "urn:ai:nlweb.ai:registry:public", "displayName": "Public Agent Finder",
      "type": "application/ai-registry", "url": "https://finder.nlweb.ai/search" }
  ],
  "pageToken": "eyJwYWdlIjogMn0="
}
```

- `results[]`: full catalog entry **+ `score` (integer 0â€“100) + `source` (registry base URL)**.
- `referrals[]` (optional): `{ identifier, displayName, type, url }` (no score); `type` âˆˆ `application/ai-registry` / `application/ai-registry+json`.
- `pageToken` (optional, top-level).
- **`score`:** semantic relevance 0â€“100; **MUST NOT** be read as trust/compliance/safety (Â§5).

**Â§7.2.1 Query Processing and Resolution (Informative):** non-normative; describes LLM query interpretation, dense vector embeddings, and "Global Discovery via Federated Routing" over a DHT (extended IPFS Kademlia) or **DNS-AID**.

### 7.3 Explore â€” `POST /explore` (OPTIONAL)

Returns an **aggregation (facets)** over the matched set, not ranked entries. Both `text` and `filter` optional; both absent â†’ entire registry.

**Request:** adds `resultType` (Object, **Required**), with `facets[]` of `{ field (required), limit (default 20), minCount (default 1) }`.

**Response:** `{ resultType: "facets", facets: { <field>: { buckets: [{value, count}], otherCount } } }`.

- Each bucket carries `value` and **SHOULD** carry `count` (registry **MAY** omit where counts can't be computed efficiently). `otherCount` = matches beyond `limit`.
- Facets computed over the **full matched set**, not a page; same relevance cutoff governs Search and Explore; cutoff/score **MUST NOT** be a trust/safety judgment.
- **Explore does not federate.** A registry not implementing Explore returns **`501 Not Implemented`**.

### 7.4 List â€” `GET /agents` (OPTIONAL)

"Deterministic browsing, designed for developer portals. Highly cacheable, relies on strict database filtering, no relevance sort." Query params: `filter` (String, **EBNF expression** â€” distinct from the Â§7.1 Object filter), `orderBy` (e.g. `name`, `created_at DESC` / `updatedAt DESC`), `pageSize` (**default 20, max 100**), `pageToken`. Response: `ListResponse` = `{ items: [catalogEntry] (no score/source), total?, pageToken? }`.

### 7.5 Protocol Wrappers (OPTIONAL)

"A Registry **MAY** additionally expose its search capability natively via an **MCP Tool** or an **A2A Skill**." "The return response... **MUST** follow the same catalog entry format." The **request format** is *"pending further definition"* (explicit draft gap).

**Protocol/transport gaps:** Â§7 defines no required `Content-Type`, HTTP version, or base-URL conventions (examples use `/api/v1/`). The minimal client example uses `content-type: application/json`.

---

## 8. Federation

"Because the REST API is mandated, Registry-to-Registry routing (federation) becomes a simple HTTP operation." The client controls it via the `federation` query parameter (default **`auto`** per the schemas).

| Mode | Behavior (verbatim) |
|------|---------------------|
| **`auto`** | "The Registry queries upstream registries automatically, merges their results with its own, and returns a unified response. The client gets a single merged result set." |
| **`referrals`** | "The Registry returns its results plus catalog entries for other Registries the client may query. The client decides which to follow." |
| **`none`** | "The Registry searches only its own index." |

**Referrals example (verbatim):**

Request: `{ "query": { "text": "find me a flight booking agent" }, "federation": "referrals" }`

Response: one `result` (`urn:ai:acme.com:agent:expense`, score 97, source `https://finder.internal.corp`) plus two `referrals` of type `application/ai-registry` (Public Agent Finder â†’ `https://finder.nlweb.ai/search`; Travel Agent Finder â†’ `https://travel.finder.example/search`). *(Source typo flagged: identifier `urn:ai:blweb.ai:registry:public` vs URL `finder.nlweb.ai` â€” "blweb" vs "nlweb".)*

In `referrals` mode the client re-issues the same search to each trusted referral `url` and merges client-side; `auto` pushes the merge onto the service; `none` stays local. "You control the topology."

---

## 9. Integration Example (spec Â§9)

Â§9 is a **conceptual narrative** (no JSON/HTTP payloads); it points to Â§7/Â§8 for structures. User prompt: *"Book me a flight to Tokyo and file the travel expense report."*

1. **Initial Registry Query** â€” the orchestrator queries the enterprise Agent Registry with `federation: "referrals"`.
2. **First Response** â€” the Registry returns an internal expense agent, plus referrals to other Registries.
3. **Federated Follow-up** â€” the orchestrator follows a referral to a public Agent Registry and queries it for flight-booking agents.
4. **Final Capability Invocation** â€” the orchestrator now has both capabilities and invokes them via their respective protocols (e.g., A2A for booking, MCP for expense filing).

**End-to-end walkthrough (publisher â†’ discovery â†’ search â†’ response â†’ invoke), assembled from the worked artifacts:**

- **Publish:** a publisher hosts `ai-catalog.json` at `https://acme.com/.well-known/ai-catalog.json` containing an entry like `urn:ai:acme.com:travel:concierge` (type `application/a2a-agent-card+json`, `url` to the agent card, `representativeQueries`, optional `trustManifest`).
- **Discover:** a registry crawls that well-known URL (Web Ingestion, REQUIRED) â€” also reachable via `robots.txt Agentmap:`, the `<link rel="ai-catalog">` tag, or DNS `_catalog._agents.acme.com`.
- **Search:** the client `POST /search`s `{"query":{"text":"book me a flight to Tokyo","filter":{"type":["application/mcp-server+json"]}},"federation":"referrals","pageSize":3}`.
- **Response:** ranked `results[]` (each with `score` 0â€“100, `source`) plus `referrals[]`.
- **Verify + Invoke:** the client extracts the FQDN from the URN, verifies `trustManifest.identity`/attestations/JWS, then fetches the `url` (or reads inline `data`) and connects over the resource's native mechanism â€” MCP via JSON-RPC, A2A via the agent card, a Skill by install/load, an API per its OpenAPI/REST description. Only the selected resource's schema is loaded into context.

---

## 10. Appendices

### Appendix A â€” Filter Expression Syntax

Despite the "EBNF-like" framing, **Appendix A contains no formal BNF/ABNF/EBNF grammar, no operator-symbol table, no precedence rules, and no example expressions.** It provides only this field table plus a composition rule. (The `GET /agents` `filter` param *is* an EBNF string, e.g. `type = 'application/mcp-server-card+json' AND createdAfter > '2026-01-01'`, but the grammar is not reproduced anywhere in the spec â€” flagged gap. ADR 0004 documents excluding EBNF filters from `/search`.)

| Filter Field | Type | Description |
|--------------|------|-------------|
| `displayName` | String | Case-insensitive name filter. |
| `type` | String | Comma-separated media types (OR logic). |
| `publisherId` | String | Comma-separated publisher IDs (OR logic). |
| `createdAfter` | String | ISO 8601 timestamp. |
| `updatedAfter` | String | ISO 8601 timestamp. |

**Composition:** "Logical AND across different parameters; OR within a single parameter (comma-separated)." Field paths are dot-separated for nested fields. *(Inconsistency: `createdAfter` has no corresponding `createdAt`/`createdAfter` field in `catalogEntry` â€” only `updatedAt` exists.)*

### Appendix B â€” Standard Error Codes

| HTTP | Error Code | Description |
|------|-----------|-------------|
| 400 | `INVALID_ARGUMENT` | Malformed query or invalid filter syntax. |
| 401 | `UNAUTHENTICATED` | Invalid or missing credentials. |
| 404 | `NOT_FOUND` | Non-existent agent or registry. |
| 429 | `RATE_LIMIT_EXCEEDED` | Too many requests. |
| 500 | `INTERNAL_ERROR` | Internal server failure. |

> **`501 Not Implemented`** (Explore not implemented) is referenced in Â§7.3 and the OpenAPI but is **omitted from Appendix B** â€” flagged inconsistency. The `Error` body shape is `{ errorCode, message }`.

### Appendix C â€” URN Format

See Â§4 above (format, components, five-point rationale). Standard: **IETF RFC 8141**. Conformance-tool regex: `^urn:ai:([a-zA-Z0-9.-]+)(?::([a-zA-Z0-9._:-]+))?:([a-zA-Z0-9._-]+)$`.

### Appendix D â€” Formal Schema Definitions

- **D.1 CDDL (RFC 8610)** â€” `spec/schemas/ard.cddl`, the "authoritative, abstract structural syntax definition" (JSON + CBOR). Root `start = ai-catalog-manifest`. Encodes: `specVersion: "1.0"` literal; `content-delivery = (url: tstr // data: {* tstr => any})` (url XOR data); `representativeQueries: [2*5 tstr]`; `identityType` enum `spiffe/did/https/other`; `provenance-link.relation` enum `derivedFrom/publishedFrom/copiedFrom`; `federation` enum `auto/referrals/none`; `score: 0..100`; `registry-referral.type` enum `application/ai-registry` / `application/ai-registry+json`. Includes `search-request`, `explore-request/response`, `search-response`, `list-response`, `error-response`. No RFC-2119 prose â€” all constraints are structural.
- **D.2 JSON Schema (Draft 2020-12)** â€” `spec/schemas/ai-catalog.schema.json` (title `AICatalogManifest`). Root `required: [specVersion, entries]`, `additionalProperties: false`. URN `pattern: ^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$`; `oneOf` enforces url XOR data; `representativeQueries` `minItems:2/maxItems:5`. **`catalogEntry` does *not* set `additionalProperties:false`** (extra props allowed). Validate: `npx ajv-cli validate -s spec/schemas/ai-catalog.schema.json -d path/to/ai-catalog.json`. **Provenance ambiguity:** the file's `$id` points at `Agent-Card/agentfinder` though served from `ards-project/ard-spec`.
- **D.3 OpenAPI 3.1.0** â€” `spec/schemas/ard.openapi.yaml`, `info.version 0.5.0`. Paths: `POST /search` (`searchAgents`; 200/400/401/429/500), `POST /explore` (`exploreRegistry`; adds **501**), `GET /agents` (`listAgents`). 12 component schemas. `SearchResultItem` = `allOf [catalogEntry] + score(0â€“100) + source(uri)`. No `securitySchemes`.
- **D.4 Conformance Testing Tool** â€” `conformance/bin/conformance-test`, official, **Python, zero-dependency** (optional `jsonschema`). Banner: "Agentic Resource Discovery Conformance CLI v0.5.0." Modes:
  - `conformance-test manifest <path-or-url>` â€” strict JSON Schema + semantic checks (RFC 8141 URN, exactly-one url/data, `representativeQueries` 2â€“5, `trustManifest` structure; flags deprecated `collections`).
  - `conformance-test registry <base-url>` â€” probes `GET /agents` (404/501 OK), `POST /search` (mandatory), `POST /explore` (optional).
  - Companion `conformance/bin/run-conformance-demo`; examples in `conformance/examples/`. Exit 0 = pass, 1 = fail/bad command.

---

## 11. Publishing & Building Clients

### For a publisher (three-step)

1. **Create the manifest** (`ai-catalog.json`): `specVersion: "1.0"`, `host`, and `entries[]` with required `identifier` (URN `urn:ai:<your-domain>:<namespace>:<agent-name>`), `displayName`, `type`, exactly one of `url`/`data`, plus optional `capabilities`, `description`, `representativeQueries` (**2â€“5**), `trustManifest`.
2. **Host it** at `https://<your-domain>/.well-known/ai-catalog.json`, served with **HTTPS**, `Content-Type: application/json`, and **`Access-Control-Allow-Origin: *`** ("crucial for crawlers").
3. **DNS discovery (optional)** if you can't use the well-known path: `TXT` at `_catalog._agents.yourdomain.com` = `"url=https://...ai-catalog.json"`; `SRV` at `_search._agents.yourdomain.com` (port 443) for a dynamic `POST /search` service.

Publishing makes you discoverable but does not guarantee indexing â€” "each service decides for itself." Inside enterprises, collection is often via internal registry/curated inventory/vendor feed rather than open crawling. You retain **publishing sovereignty** (no central registration).

### For a client / registry author (six steps)

A client does five things: (1) hold a configured allow-list of discovery endpoints; (2) turn the task into a search; (3) rank/optionally federate; (4) **verify trust before using anything**; (5) connect over the native mechanism.

1. **Configure endpoints** â€” keep a list (e.g. the connectors repo's `agent-finders.json`); "a client never invents where to look."
2. **Search** â€” `POST .../search` with `query.text` (required), `query.filter`, root `federation`, `pageSize`/`pageToken`.
3. **Read the response** â€” `results[]` (with `score`, `source`) + optional `referrals[]`. `score` **MUST NOT** be read as trust.
4. **Verify trust** â€” extract FQDN from URN â†’ confirm `trustManifest.identity` bound to domain â†’ audit `attestations` â†’ validate detached JWS.
5. **Federate** (optional) â€” follow trusted referrals or rely on `auto`.
6. **Connect & use** â€” fetch `url`/read `data`; MCPâ†’JSON-RPC, A2Aâ†’agent card, Skillâ†’install/load, APIâ†’OpenAPI/REST. **Load only the selected resource's schema into context.**

Minimal call:
```
curl -s https://your-discovery-service/search -H 'content-type: application/json' \
  -d '{"query":{"text":"summarize a PDF"},"pageSize":3}' \
  | jq '.results[] | {displayName, type, url, score}'
```

A **registry** must (per conformance) expose `POST /search`; `GET /agents` and `POST /explore` are optional (return 501 for unimplemented Explore); must support **Web Ingestion** of `ai-catalog.json`; may add git/npm/OCI ingestion and MCP/A2A wrappers.

---

## 12. Connecting Assistants

Two connection methods: a **Skill** (instruction bundle driving the flow over `POST /search`) or a **remote MCP connector** (gives the chatbot a native `search` tool). Connectors are **client-side only â€” nothing is installed automatically**. The shipped flow is "(a) find on request, then install on approval" â€” the most conservative of three autonomy levels, *"not something ARD requires."* The result list shows `name, type, description, publisher, endpoint, relevance score` (relevance only). Two shipped Agent Finders: **GitHub Agent Finder** (`https://agentfinder.github.com/api/v1/search`; MCP `/api/v1/mcp`) and **Hugging Face Discover** (`https://huggingface-hf-discover.hf.space/search`). User-extensible via `agent-finders.json`. Connectors repo: `github.com/ards-project/connectors`.

| Client | Skill mechanism | MCP connector | Notes |
|--------|-----------------|---------------|-------|
| **Claude** | `agentfinder` Skill â€” plugin (`/plugin marketplace add ards-project/connectors`, `/plugin install agentfinder@ard-connectors`) or copy to `~/.claude/skills/` (Claude Code only) | Settings â†’ Connectors â†’ Add custom connector; name `Agent Finder`, URL `https://agentfinder.github.com/api/v1/mcp`. Legacy Desktop: `mcp-remote` via `npx` in `claude_desktop_config.json` (`mcpServers`). | Shows finder menu, remembers choice in `~/.agentfinder/finders.json`; "switch agent finder" to change. |
| **ChatGPT** | Skill `agentfinder` added via workspace UI (Business/Enterprise/Edu/Team). Can't make network calls alone â€” pair with MCP or a custom **Action** (OpenAPI â†’ `POST .../search`). | Developer mode â†’ Create app; name `Agent Finder`, URL `/api/v1/mcp`; auth **No authentication** / **OAuth**. Transport HTTPS, Streamable HTTP/SSE. | Overview labels Skill "(beta)"; page says GA on those plans (discrepancy). |
| **GitHub Copilot** | `SKILL.md` (`github-copilot` skill) in `~/.copilot/skills/` or `.github/skills/<name>/`; also reads `~/.claude/skills/`. Invoke explicitly with `/agentfinder`. | `.vscode/mcp.json` top key **`servers`** (not `mcpServers`): `{server: agent-finder, type:"http", url:".../mcp"}`. | **Exception:** defaults to GitHub's Agent Finder (skips finder menu). |
| **Microsoft Copilot** | Declarative agent in **Copilot Studio** (paste `skills/copilot/` instructions). | Copilot Studio â†’ Tools â†’ Add a tool â†’ MCP â†’ custom connector, **Streamable** transport, URL `.../mcp`. | UI-driven only, no JSON config. |
| **Gemini** | A **Gem** created in the Gemini app UI (paste `skills/gemini/`). Consumer app can't call MCP/HTTP â€” needs Gemini CLI/API. | Gemini CLI `settings.json` (`mcpServers`): `{agent-finder: {httpUrl: ".../mcp"}}`. `httpUrl`=Streamable, `url`=SSE, `command`/`args`=stdio. | |

Universal MCP tool name once connected: **`search`**.

---

## 13. Ecosystem Positioning

ARD is positioned as a **superset / federated overlay** â€” *"not a replacement for other registries; rather, it acts as a federated overlay that unites them."* It is a **discovery protocol (an "envelope")**, **not an execution mechanism**.

| Standard | Relationship to ARD |
|----------|---------------------|
| **MCP (Model Context Protocol)** | ARD *wraps* MCP servers as entries (`application/mcp-server+json`). MCP = how you invoke (JSON-RPC); ARD = how you *find* the server. ARD supersedes informal MCP-server manifest discovery conventions. |
| **A2A (Agent2Agent)** | A2A agents are entries (`application/a2a-agent-card+json`). A2A discovery is point-to-point Agent Cards; ARD adds federated cross-domain search over many cards. |
| **OpenAPI / REST APIs** | A traditional API gets a card; invoked per its OpenAPI/REST description after discovery. |
| **llms.txt** | Closest conceptual sibling (publish a structured file under your domain). Differs: ARD is for **callable capabilities**, not content. (Note Google's John Mueller's public skepticism that LLMs can use llms.txt-style files.) |
| **robots.txt / sitemaps** | ARD *reuses* `robots.txt` via the `Agentmap:` directive; `/.well-known/ai-catalog.json` is the capabilities analogue of a sitemap. |
| **NANDA / internet-of-agents / AGNTCY** | **No source could confirm a direct ARDâ†”NANDA mapping** (the Cisco/Outshift article FAILED to fetch). Cisco's AI Catalog deploys the **AGNTCY Agent Directory** reference implementation of ARD (`https://ai-catalog.outshift.io`, `dir.agntcy.org`). |
| **ACP (Agent Client Protocol)** | ACP registries are "structurally close" to AI Catalog and can export directory manifests as `ai-catalog.json` feeds. |
| **Existing registries / plugin directories** (MCP/A2A registries, Open Plugins, platform catalogs) | Centralized today; ARD turns them into composable **ARD discovery services** â€” "no central gatekeeper, no per-collection re-registration." |
| **ANS (Agent Name Service)** | Complementary: ARD = task discovery; ANS = secure naming/identity (DNS-inspired, PKI/X.509). `trustManifest.identity` can reference ANS identities. *"find the resource with ARD, and trust the name behind it with ANS."* |
| **NLWeb** (Guha's prior work) | Conceptual predecessor; ARD is the discovery layer over NLWeb/MCP endpoints. |
| **Built-in client tool search** | A client's built-in tool search is itself scoped discovery; ARD generalizes and decouples it. They compose. |

**Relationship to the parent `ai-catalog` spec.** ARD is *"built directly on top of the ai-catalog specification,"* which provides "the base artifact-agnostic data model, progressive trust layer, and verification rules." **AI Catalog (base):** the envelope (`/.well-known/ai-catalog.json`), root fields, core entry fields, the per-entry `trustManifest`. **ARD (on top):** discovery fields (`representativeQueries`, `capabilities`), the inline `data` alternative, the mandated federated REST registry layer, filter syntax, error codes, URN naming, and federation. AI Catalog is a **normative v1.0** spec governed by a **Technical Steering Committee (Google, Microsoft, Anthropic, PulseMCP)**, "a temporary working repo maintained by the Linux Foundation"; final adoption pends an **A2A + MCP steering-committee vote**. Canonical repo: `github.com/Agent-Card/ai-catalog`.

**Significance of R.V. Guha's involvement.** Guha authored the lineage **MCF â†’ RDF â†’ RSS â†’ Schema.org â†’ NLWeb â†’ ARD** â€” repeatedly building the "publish structured data at your own domain so machines can consume it" pattern. ARD reuses exactly that playbook (domain-anchored `/.well-known/` manifest + optional Schema.org vocabulary + federation, no central authority) for *callable capabilities*. His cross-vendor track record (Schema.org united Google/Bing/Yahoo) parallels ARD's multi-org coalition, lending credibility to the "robots.txt/Schema.org of the agentic web" thesis, and the RFC-grade rigor (CDDL authoritative schema, RFC 8141 URNs) reflects his standards background.

---

## 14. Reference Implementations & Repos

| Item | URL |
|------|-----|
| Official site / rendered spec | `https://agenticresourcediscovery.org/` , `/spec/` |
| ARD spec repo (source of truth) | `https://github.com/ards-project/ard-spec` (Apache-2.0; `spec/ard.md`; schemas in `spec/schemas/`; `adr/`; `conformance/`) |
| Parent AI Catalog spec | `https://github.com/Agent-Card/ai-catalog` (site `https://agent-card.github.io/ai-catalog/`) |
| Connectors repo | `https://github.com/ards-project/connectors` |
| Issue tracker / feedback | `https://github.com/ards-project/docs/issues` |
| CDDL / JSON Schema / OpenAPI (raw) | `.../ards-project/ard-spec/main/spec/schemas/ard.cddl` , `ai-catalog.schema.json` , `ard.openapi.yaml` |
| **GitHub Agent Finder** | service `https://agentfinder.github.com/api/v1` (search `/search`, MCP `/mcp`); org `https://github.com/agentfinder` |
| **Hugging Face Discover** (`hf-discover`, Python) | `https://github.com/huggingface/hf-discover` ; CLI in `huggingface_hub` (`hf discover search ...`); REST `https://huggingface-hf-discover.hf.space/search`, MCP `/mcp`; catalog `https://huggingface.co/.well-known/ai-catalog.json` |
| **Cisco AI Catalog** (deploys AGNTCY Agent Directory) | `https://ai-catalog.outshift.io` ( `/.well-known/ai-catalog.json` ); `https://dir.agntcy.org` |
| **Google Cloud Agent Registry** | In Gemini Enterprise Agent Platform (namespaced URNs, egress policies, trust manifests) |
| Launch blogs | Google `developers.googleblog.com/announcing-the-agentic-resource-discovery-specification/`; Microsoft `commandline.microsoft.com/agentic-resource-discovery-specification-ard/`; HF `huggingface.co/blog/agentic-resource-discovery-launch`; Snowflake `snowflake.com/en/blog/agentic-resource-discovery-specification/`; GitHub changelog `github.blog/changelog/2026-06-17-...` |

---

## 15. Open Questions, Draft Caveats & Gaps

**Explicitly draft / informative / pending:**
- The whole spec is **v0.9 Draft / Proposal â€” "NOT a normative standard yet."**
- Â§3.3: media types `application/a2a-agent-card+json` & `application/mcp-server+json` are **not yet IANA-registered**; format may change; "omit strict verification."
- Â§7.2.1 (Query Processing) is **Informative**.
- Â§7.5 Protocol Wrappers: request format **"pending further definition."**
- AI Catalog appendices (OCI/MCP Registry/Claude Plugins) and Security Considerations are **Informative/non-normative**; AI Catalog finalization pends an A2A+MCP vote.

**Version & provenance inconsistencies:**
- **Three version tracks:** spec body **v0.9**, OpenAPI/conformance CLI **0.5.0**, manifest `specVersion` **"1.0"**.
- **Schema `$id` mismatch:** `ai-catalog.schema.json` self-identifies as `Agent-Card/agentfinder` though served from `ards-project/ard-spec`.
- No git tags/releases on either repo.
- AI Catalog license = GitHub "NOASSERTION" (unconfirmed); ARD = clean Apache-2.0.

**Cross-spec field/value drift (ARD vs parent AI Catalog):**
- Type-field key: ARD **`type`** vs AI Catalog **`mediaType`**.
- MCP media type: ARD **`application/mcp-server+json`** vs AI Catalog/schemas **`application/mcp-server-card+json`** (ADRs 0008/0010).
- Well-known URI: ARD **requires/centers** it (and MUST web-ingest); AI Catalog makes it **MAY/optional** (ADR 0011) â€” potential conflict.
- `collections` field: **deprecated/removed** (ARD conformance tool flags it; AI Catalog ADRs 0003/0004).

**Internal document bugs/inconsistencies:**
- `"inline"` vs canonical `"data"` key in one Â§4.4 example.
- Duplicate section number **7.3** (Explore & Protocol Wrappers).
- **`501`** referenced (Â§7.3/OpenAPI) but **missing from Appendix B**.
- Appendix A `filter` field `createdAfter` has no corresponding `catalogEntry` field (only `updatedAt`).
- `filter` is overloaded: Object (Â§7.1) vs String EBNF (Â§7.4).
- `QueryModel.filter` prose says "arrays or scalar values" but the schema permits only arrays of strings.
- AWS in contributor list but not the "Design and Support Organizations" block.
- Â§8 referral example "blweb.ai" vs "nlweb.ai" typo.

**Under-specified / deferred (gaps):**
- DNS "Service Binding records" lack a record type/RFC in the spec body (publishing guide concretely uses TXT + SRV).
- No EBNF grammar is actually printed (despite "EBNF-like" framing) for the `GET /agents` filter or Appendix A.
- JWS algorithm, canonicalization, hash algorithm, and key-resolution are deferred to the ai-catalog spec (ARD Â§5 does not specify them).
- No HTTP `Content-Type`/version/base-URL conventions or `securitySchemes` in the API spec; transport auth is delegated (Â§3.6).
- `source` field appears in Search results but has no field-table definition in Â§7.

**Sources that FAILED / are thin (per the extractions):**
- **FAILED:** `outshift.cisco.com/blog/.../agentic-resource-discover-specification-helps-agents-find-each-other` â€” JS-rendered SPA, body not extracted twice. Cisco's enterprise framing and any **NANDA/AGNTCY comparison could not be captured.** Needs a JS-capable fetch.
- **Thin:** no Hacker News/Reddit grassroots reception surfaced; the only substantive critique found is **Synscribe** ("ARD starts at step 5" â€” argues ARD standardizes only the registry step and misses training-data priors, web-search surface, environment files like `AGENTS.md`, directive docs, and scaffolder injection; and that publishing `ai-catalog.json` is becoming "table stakes").
- The **canonical ai-catalog normative text** (full field schema, `collections`, complete `trustManifest`, JWS algorithm) lives in `github.com/Agent-Card/ai-catalog` and was only partially captured via the descriptive site page + the JSON Schema.
- The full **JSON Schema and OpenAPI bodies** were ultimately retrieved verbatim from raw GitHub (an earlier pass had failed); they are reflected here.

---

## 16. Glossary

- **Agentic resource** â€” Any external capability an AI client can call: an agent, MCP server, Skill, API, workflow, AI Catalog entry, or similar.
- **ARD** â€” The open discovery protocol: how resources describe themselves, how clients ask, how discovery services answer â€” all *before* invocation.
- **AI Catalog** â€” The base, artifact-agnostic manifest standard ARD builds on; the `ai-catalog.json` format.
- **Capability manifest** â€” Another name for the hosted `ai-catalog.json`.
- **Catalog entry** â€” A single resource description (identifier, type, location, optional metadata).
- **Agent Registry / Registry / Discovery service** â€” A service that indexes catalogs and exposes the standard REST search interface. "Discovery service" is informal; "Agent Registry/registry" is the formal term.
- **Agent Finder** â€” A *product* (a discovery service built on ARD), e.g. GitHub's; explicitly not the spec.
- **AI client** â€” An orchestrator/agent/harness that discovers via ARD and invokes selected resources.
- **Publisher** â€” Whoever hosts an `ai-catalog.json`. The `<publisher>` URN segment is a verifiable FQDN trust anchor.
- **Trust manifest** â€” Optional verifiable identity/trust metadata on an entry (`identity`, `attestations`, `provenance`, `signature`).
- **Attestation** â€” A verifiable compliance claim (SOC2/HIPAA/GDPR) at a URI, optionally hashed.
- **Provenance link** â€” Lineage record (`derivedFrom`/`publishedFrom`/`copiedFrom`).
- **Relevance score** â€” `score` 0â€“100 on a search result; semantic relevance only, never trust/safety.
- **Representative queries** â€” 2â€“5 sample NL queries per entry used to build semantic search ranking.
- **Federation** â€” How registries draw on each other: `auto` / `referrals` / `none`.
- **Referral** â€” A search-response entry pointing to another discovery service the client may query.
- **Media type** â€” The IANA media type in an entry's `type` field.
- **URN identifier** â€” Domain-anchored logical id `urn:ai:<publisher>:<namespace>:<agent-name>`.
- **Well-known URI** â€” `https://<domain>/.well-known/ai-catalog.json`.
- **ANS (Agent Name Service)** â€” Complementary secure-naming/identity layer (PKI/X.509).

---

## 17. Most-Quoted Normative Statements

An expert should be able to cite these (verbatim, with section):

1. **Â§3.5 / Â§7 (MUST):** *"An Agent Registry MUST expose a standard HTTP REST search interface."*
2. **Â§3.4 / Â§4.2 (MUST):** *"a catalog entry must contain exactly one of two mutually exclusive keys"* â€” and *"Exactly one of the following MUST be present"* (`url` / `data`).
3. **Â§4.2 / Â§4.2.1 (MUST):** the `identifier` *"MUST use a domain-anchored URN namespace format"* / *"MUST follow a standardized, domain-anchored URN format complying with IETF RFC 8141"*; `<publisher>` *"MUST be a fully qualified domain name (FQDN)"* and *"MUST be verifiable against the cryptographic workload identity in the `trustManifest`."*
4. **Â§4.2 (SHOULD):** `representativeQueries` *"SHOULD contain 2â€“5 examples."*
5. **Â§5.1 (MUST):** *"The cryptographic trust domain inside this identity MUST align with the authority domain root embedded in the discovery identifier namespace."*
6. **Â§7.2 (MUST NOT) â€” the most-cited line:** *"It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."*
7. **Â§6.2 (MUST):** *"Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations MUST support this."*
8. **Â§7.3 (MUST):** a registry that does not implement Explore *"returns a 501 Not Implemented HTTP status code"*; and facet cutoff/score *"MUST NOT be interpreted as a trust, compliance, or safety judgment."*
9. **Â§7.5 (MUST / MAY):** *"a Registry MAY additionally expose its search capability natively via an MCP Tool or an A2A Skill"*; *"The return response from these protocol-specific wrappers MUST follow the same catalog entry format."*
10. **Â§4.5 (MAY):** *"Catalog entries MAY use Schema.org vocabulary."*
11. **Â§7.1 (SHOULD / MAY):** *"Registries SHOULD support filtering on common standard fields"*; *"Any attribute present in a catalog entry MAY be used as a filter key."*
12. **FAQ (MUST):** *"A registry MUST verify that a manifest is actually hosted on â€” or cryptographically bound (via `did:web`/SPIFFE) to â€” the domain it claims, so a manifest on `untrusted.com` cannot pose as `urn:ai:google.com:...`."*

> Note: in Â§Â§1â€“3 only Â§3.5's MUST is rendered as a capitalized RFC-2119 keyword; several other "must/should/may" instances appear lowercase in the prose and are ambiguous as to formal normativity. The machine-readable schemas (CDDL/JSON Schema/OpenAPI) carry no RFC-2119 prose â€” their normativity is purely structural.
