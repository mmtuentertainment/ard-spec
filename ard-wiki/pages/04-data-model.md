---
id: data-model
title: Data Model
keywords:
  - ai-catalog.json
  - capability manifest
  - specversion
  - host info object
  - catalog entry object
  - urn
  - urn:ai
  - identifier
  - domain-anchored urn
  - rfc 8141
  - value-or-reference
  - url xor data
  - type field
  - iana media type
  - representativequeries
  - schema.org
  - description vocabulary
  - entries
  - fqdn
answers:
  - What fields are at the root of an ai-catalog.json manifest?
  - What does a Catalog Entry Object contain?
  - What is the urn:ai identifier format and why are only URNs allowed?
  - Why does ARD restrict identifiers to domain-anchored URNs instead of arbitrary URLs?
  - What is the strict value-or-reference rule (url XOR data)?
  - Which IANA media types does the type field use?
  - What is the Host Info Object?
  - Can catalog entries use Schema.org vocabulary?
related:
  - overview
  - identity-and-trust
  - discovery
  - api
  - design-principles
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Data Model

> **Answers questions like:**
> - What fields make up an `ai-catalog.json` manifest at its root?
> - What is the full field set of a Catalog Entry Object?
> - What is the `urn:ai:<publisher>:<namespace>:<agent-name>` format, and why does ARD restrict identifiers to URNs rather than arbitrary URIs?
> - What is the strict value-or-reference rule (`url` XOR `data`)?
> - Which four IANA media types does the `type` field use?
> - What is the Host Info Object, and can entries use Schema.org vocabulary?

ARD's data model is built directly on top of the parent **AI Catalog** specification. AI Catalog supplies the artifact-agnostic envelope (`/.well-known/ai-catalog.json`, the root fields, the core entry fields, and the per-entry `trustManifest`); ARD adds the discovery-specific fields (`representativeQueries`, `capabilities`), the inline `data` alternative, the URN naming rules, and the federated registry layer. This page covers the on-disk/on-the-wire **data structures**: the manifest root, the Catalog Entry Object, the URN identifier, the Host Info Object, value-or-reference, the `type` field, and description vocabulary.

The authoritative structural definition is the **CDDL** schema (RFC 8610); it is mirrored by the **JSON Schema** (Draft 2020-12) and exercised by the **OpenAPI 3.1.0** document. The CDDL/JSON Schema/OpenAPI carry no RFC-2119 prose — their normativity is purely structural.

---

## The Capability Manifest (`ai-catalog.json`)

A static JSON manifest, called the **Capability Manifest**, lists a publisher's available artifacts. It is hosted at the well-known path:

```
https://{domain}/.well-known/ai-catalog.json
```

### Manifest root fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `specVersion` | String | **Required** | The literal `"1.0"` in all examples; enforced as `enum: ["1.0"]` in JSON Schema and as the literal `"1.0"` in CDDL. |
| `host` | Object | Optional in the formal schemas (CDDL / JSON Schema); shown in every example | A [Host Info Object](#host-info-object) describing the operator of the catalog. Note: §6/ecosystem notes describe `host` as "required," but the formal schemas mark it optional. |
| `entries` | Array | **Required** | An array of one-or-more [Catalog Entry Objects](#catalog-entry-object). |

> Note the three version tracks across artifacts: the spec body is **v0.9**, the OpenAPI / conformance CLI is **0.5.0**, but the manifest's own `specVersion` is the literal **`"1.0"`**. The `specVersion` value on the wire is always `"1.0"`.

### Recursive nesting

Nesting is **recursive** — a `data` object can itself be a full manifest (i.e., it can contain `specVersion` + `entries`). This is how a single entry of `type` `application/ai-catalog+json` embeds a nested catalog/bundle inline.

### Minimal manifest skeleton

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
      "representativeQueries": [
        "book me a flight to Tokyo",
        "plan a business trip itinerary"
      ]
    }
  ]
}
```

---

## Catalog Entry Object

Each object in the `entries` array describes a single agentic resource. The normative lead-in is:

> **"Each object in the `entries` array MUST contain:"**

### Required fields

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `identifier` | String | "Globally unique logical identifier for discovery. **MUST use a domain-anchored URN namespace format** (`urn:ai:<publisher>:<namespace>:<agent-name>`) where `<publisher>` is a verifiable domain name." |
| `displayName` | String | "Human-readable name." |
| `type` | String | "Type of the AI artifact." (The §4.2 prose definition does *not* say "IANA"; that the value is an IANA Media Type is inferred from the examples and the CDDL/JSON Schema comments — see [The `type` field](#the-type-field-and-the-four-iana-media-types).) |

### Value-or-reference fields — exactly one MUST be present

> **"Exactly one of the following MUST be present"**

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `url` | String | "URL to retrieve the full artifact." |
| `data` | Object | "The complete artifact document inline." |

See [Strict value-or-reference](#strict-value-or-reference-url-xor-data) below.

### Optional fields

| Field | Type | Description (verbatim) |
|-------|------|------------------------|
| `description` | String | "Short description." |
| `tags` | Array | "Keywords for filtering." |
| `capabilities` | Array | "Strings representing specific skills or tools (e.g., `["WeatherTool"]`) to enable fast discovery database filtering without full artifact lookup." |
| `representativeQueries` | Array | "Sample natural-language queries... Used by registries to build semantic vector embeddings for search ranking. **SHOULD contain 2–5 examples.**" (Enforced as `minItems: 2, maxItems: 5` in JSON Schema; `[2*5 tstr]` in CDDL.) |
| `version` | String | "Version of the artifact." |
| `updatedAt` | String | "ISO 8601 timestamp." (`format: date-time`.) |
| `metadata` | Map | "Custom metadata key-value pairs." (JSON Schema constrains values to string/number/boolean/null.) |
| `trustManifest` | Object | "Verifiable identity and trust metadata." (See [Identity & Trust](05-identity-and-trust.md).) |

> **Document bug to be aware of:** the first "Solo Developer" example in the spec uses a key named `"inline"` instead of `"data"`. The canonical key is **`data`** — confirmed by the value-or-reference principle, the §4.2 table, the JSON Schema `oneOf`, and the CDDL `content-delivery` group. Treat `data` as canonical; `inline` is non-conformant.

> **Schema note:** in JSON Schema the `catalogEntry` object does **not** set `additionalProperties: false`, so extra (custom) properties on an entry are allowed. This is what makes arbitrary Schema.org fields and `metadata.*` usable as filter dimensions.

---

## The URN identifier format

### Exact format

```
urn:ai:<publisher>:<namespace>:<agent-name>
```

The `identifier` **"MUST follow a standardized, domain-anchored URN format complying with IETF RFC 8141."** The JSON Schema regex is:

```
^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$
```

The conformance tool uses a component-capturing variant:

```
^urn:ai:([a-zA-Z0-9.-]+)(?::([a-zA-Z0-9._:-]+))?:([a-zA-Z0-9._-]+)$
```

### URN components

| Component | Required? | Definition (verbatim) |
|-----------|-----------|------------------------|
| `urn` | Mandatory | "Prefix indicating a Uniform Resource Name." |
| `ai` | Mandatory | "The Namespace Identifier (NID), designating the AI artifact and agent discovery ecosystem." |
| `<publisher>` | Mandatory | NSS root. "MUST be a fully qualified domain name (FQDN)... organizational trust anchor... MUST be verifiable against the cryptographic workload identity in the `trustManifest`." |
| `<namespace>` | **Optional** | "Optional hierarchical segments separated by `:` (e.g., `finance:trading`)." Multiple segments are allowed. |
| `<agent-name>` | Mandatory | "Terminal segment representing the specific, logical short name (e.g., `assistant`, `pptx-creator`)." |

Examples: `urn:ai:acme.com:agent:assistant`, `urn:ai:example.com:weather-server`, `urn:ai:acme.com:travel:concierge`, `urn:ai:acme.com:finance:trading:reconciler`.

### Why ARD restricts identifiers to URNs (the five-point rationale)

ARD deliberately rejects arbitrary URIs/URLs as identifiers in favor of domain-anchored URNs. Appendix C gives five reasons:

1. **Nomenclature Stability (Immutable Noun vs Mutable Location).** HTTP URLs conflate logical identity with physical location, so migrations break URLs. The `urn:ai:` identifier is an "abstract, permanent contract (the 'noun')"; transport bindings live in `url`/`data`, so infrastructure can evolve without breaking discovery, indexing, or orchestration.
2. **Strict Separation of Concerns.** Federated registries need a stable primary key; zero-trust runtimes need dynamic cryptographic tokens (SPIFFE/DIDs/X.509). The URN decouples the searchable handle from the security principal.
3. **Decentralized Trust & Authority Binding.** Mandating that `<publisher>` be a valid FQDN establishes a verifiable authority anchor. Registries extract the domain and cross-reference it with `trustManifest.identity`; without a valid cryptographic attestation issued by that domain, the capability is rejected — "zero-trust verification without requiring a centralized naming committee."
4. **Search & Discovery Ergonomics (The @ Resolution Pattern).** A structured hierarchy lets engines parse components deterministically and resolve intuitive handles like `Assistant@Acme` (with a "verified Acme shield").
5. **Cross-Network Uniqueness & Federation Scalability.** Domain-anchored URNs guarantee global uniqueness via the DNS root, eliminating collision risk when merging catalogs across registries in `auto`/`referrals` federation modes.

The standard underpinning the format is **IETF RFC 8141**. The `<publisher>` segment doubles as the trust anchor: it **"MUST be verifiable against the cryptographic workload identity in the `trustManifest`,"** and (per §5.1) "the cryptographic trust domain inside this identity MUST align with the authority domain root embedded in the discovery identifier namespace." This is what stops a manifest hosted on `untrusted.com` from posing as `urn:ai:google.com:...`.

---

## Strict value-or-reference (`url` XOR `data`)

A catalog entry **"must contain exactly one of two mutually exclusive keys"**: `url` (a remote reference) **XOR** `data` (an embedded JSON object). Never both, never neither. The design rationale is "safe parsing and predictable behavior in enterprise environments."

- `url` — points to where the full artifact lives; the client fetches it.
- `data` — contains the complete artifact document inline; because nesting is recursive, a `data` object may itself be a full manifest (`specVersion` + `entries`).

This is enforced structurally:

- **JSON Schema** enforces it via `oneOf` with `not`.
- **CDDL** enforces it via the `content-delivery` group choice:

```cddl
content-delivery = (
    url: tstr
//
    data: { * tstr => any }
)
```

Example using a remote reference:

```json
{
  "identifier": "urn:ai:example.com:weather-server",
  "displayName": "Global Weather Service",
  "type": "application/mcp-server+json",
  "url": "https://weather.example.com/mcp",
  "capabilities": ["WeatherTool"]
}
```

Example using inline `data`:

```json
{
  "identifier": "urn:ai:acme.com:tools:pptx-creator",
  "displayName": "PPTX Creator",
  "type": "application/mcp-server+json",
  "data": {
    "name": "pptx-creator",
    "version": "2.1.0"
  }
}
```

---

## The `type` field and the four IANA media types

The `type` value is formatted as an **IANA Media Type**. (The §4.2 prose definition itself omits the word "IANA"; it is inferred from the examples and the CDDL/JSON Schema comments.) The `type` field is what makes ARD an **artifact-agnostic envelope**: ARD does not define or constrain the internal schema of each artifact type — it only labels what an artifact *is* and delegates the artifact-specific metadata to the respective protocol spec.

The spec uses **four** core media types:

| Media type | What it labels |
|------------|----------------|
| `application/mcp-server+json` | An MCP (Model Context Protocol) server. (NB: the parent AI Catalog and the formal schemas use `application/mcp-server-card+json` — a known cross-spec drift.) |
| `application/a2a-agent-card+json` | An A2A (Agent2Agent) Agent Card. |
| `application/ai-catalog+json` | A nested catalog / bundle (recursive manifest). |
| `application/ai-registry+json` | A dynamic search endpoint (an Agent Registry); used by `referrals[]`. |

Additional `type` values observed across the spec's examples (beyond the four core types) include `application/ai-registry` (the bare form alongside `application/ai-registry+json`), `application/ai-skill`, `application/ai-skill+md`, and `application/parquet` (a dataset).

> **Draft / instability flag (§3.3 IANA NOTE):** the types `application/a2a-agent-card+json` and `application/mcp-server+json` are "de-facto community standards tracking towards formal registration." Full type registrations are "pending working group joint submission and the format may change." Interim guidance: "omit strict verification of these types by intermediaries." (By contrast, the well-known path `/.well-known/agent-card.json` is described as an "officially registered permanent entry.")

---

## Host Info Object

The `host` object "describes the operator of the catalog."

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `displayName` | String | **Required** | "Human-readable name of the host." |
| `identifier` | String | Optional | "Verifiable identifier (DID or domain)." (e.g., `did:web:acme.com`.) |
| `documentationUrl` | String | Optional | "URL to documentation." |
| `logoUrl` | String | Optional | "URL to logo." |
| `trustManifest` | Object | Optional | "Trust metadata for the host." |

Example:

```json
"host": {
  "displayName": "Acme Corp",
  "identifier": "did:web:acme.com",
  "documentationUrl": "https://acme.com/docs",
  "logoUrl": "https://acme.com/logo.png"
}
```

---

## Description vocabulary

Catalog entries **MAY** use **Schema.org** vocabulary (or comparable structured schemas) in their descriptive fields:

> "Catalog entries **MAY** use Schema.org vocabulary."

Any Schema.org markup present can be "leveraged as filter dimensions in the Search API" — for example pricing, geographic coverage, supported languages, or certifications. The key payoff:

> "New attributes become filterable without changes to this specification."

Because the `catalogEntry` schema does not set `additionalProperties: false`, these extra descriptive attributes coexist with the standard fields and become available as dot-separated filter keys in the [Search API](07-api.md).

---

## See also

- [Overview](01-overview.md) — what ARD is and the mental model.
- [Design Principles](03-design-principles.md) — the artifact-agnostic envelope and strict value-or-reference principles.
- [Identity & Trust](05-identity-and-trust.md) — the `trustManifest`, attestations, provenance, and how the URN `<publisher>` binds to a cryptographic identity.
- [Discovery](06-discovery.md) — how `ai-catalog.json` manifests are published and ingested.
- [The ARD API](07-api.md) — how `type`, `tags`, `metadata.*`, and Schema.org fields are used as filters in `POST /search`.
