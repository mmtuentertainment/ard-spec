---
id: appendices-and-schemas
title: Appendices & Formal Schemas
keywords:
  - appendix a
  - appendix b
  - appendix c
  - appendix d
  - filter expression syntax
  - ebnf filter
  - standard error codes
  - error codes
  - invalid_argument
  - unauthenticated
  - not_found
  - rate_limit_exceeded
  - internal_error
  - 501 not implemented
  - urn format
  - rfc 8141
  - cddl
  - rfc 8610
  - json schema
  - draft 2020-12
  - openapi
  - openapi 3.1.0
  - conformance testing tool
  - conformance cli
  - ajv-cli
  - formal schemas
answers:
  - What does Appendix A (Filter Expression Syntax) actually define, and is there a real EBNF grammar?
  - What are the standard ARD error codes and their HTTP statuses?
  - What is the exact ARD URN format and which RFC governs it?
  - Which formal schemas does ARD ship (CDDL, JSON Schema, OpenAPI) and where do they live?
  - How do I validate an ai-catalog.json manifest or test a registry for conformance?
  - Why is 501 Not Implemented missing from the Appendix B error table?
related:
  - data-model
  - identity-and-trust
  - the-ard-api
  - federation
  - publishing-and-clients
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Appendices & Formal Schemas

> **Answers questions like:**
> - What does Appendix A (Filter Expression Syntax) actually define, and is there a real grammar?
> - What are the standard ARD error codes and their HTTP statuses?
> - What is the exact ARD URN identifier format and which RFC governs it?
> - Which machine-readable schemas does ARD ship — CDDL, JSON Schema, OpenAPI — and where are they?
> - How do I validate an `ai-catalog.json` manifest or run the official conformance tool against a registry?

This page consolidates the normative reference material in the back matter of the ARD specification: **Appendix A** (Filter Expression Syntax), **Appendix B** (Standard Error Codes), **Appendix C** (URN Identifier Format), and **Appendix D** (Formal Schema Definitions + the official conformance testing tool). Where the appendices are thinner than their headings imply, that is flagged explicitly — the appendices contain several documented gaps in the v0.9 draft.

---

## Appendix A — Filter Expression Syntax

### What Appendix A actually contains

Despite an "EBNF-like" framing in the surrounding prose, **Appendix A contains no formal BNF / ABNF / EBNF grammar, no operator-symbol table, no precedence rules, and no example expressions.** It provides only a field table plus a single composition rule. The grammar that the `GET /agents` `filter` parameter is described as using is **not reproduced anywhere in the spec** — this is a documented draft gap.

There are, in practice, **two distinct things called "filter" in ARD**, and Appendix A describes the second:

| Where | Shape | Used by |
|-------|-------|---------|
| §7.1 Query Model `query.filter` | **Object** (dot-separated field paths → arrays of values) | `POST /search`, `POST /explore` |
| §7.4 / Appendix A `filter` | **String** (EBNF-style expression) | `GET /agents` (the deterministic List endpoint) |

This page covers the Appendix A **string** filter. For the Object filter used by `/search` and `/explore`, see [The ARD API](07-api.md).

### Appendix A field table

| Filter Field | Type | Description |
|--------------|------|-------------|
| `displayName` | String | Case-insensitive name filter. |
| `type` | String | Comma-separated media types (OR logic). |
| `publisherId` | String | Comma-separated publisher IDs (OR logic). |
| `createdAfter` | String | ISO 8601 timestamp. |
| `updatedAfter` | String | ISO 8601 timestamp. |

### Composition / operator semantics

The only normative composition rule given is:

> "Logical AND across different parameters; OR within a single parameter (comma-separated)."

- **Across different parameters → AND.** All supplied filter fields must be satisfied.
- **Within a single parameter → OR.** Comma-separated values inside one field (e.g. multiple media types in `type`) are an OR set.
- Field paths are **dot-separated** for nested fields.

### The implied EBNF string (illustrative, not printed in the spec)

The `GET /agents` `filter` query parameter is described as an EBNF expression. A representative example of the *kind* of string it accepts is:

```
type = 'application/mcp-server-card+json' AND createdAfter > '2026-01-01'
```

The actual grammar for this string is **not printed anywhere** in the specification — treat the above only as an illustration of the form. The decision to keep these EBNF string filters **out of** `/search` (which uses the structured Object filter instead) is recorded in **ADR 0004**.

### Known Appendix A inconsistency

The `createdAfter` filter field has **no corresponding `createdAt` (or `createdAfter`) field defined on the `catalogEntry`** — the only timestamp field on a catalog entry is `updatedAt`. So `createdAfter` filters against a property the data model does not formally define. This is a flagged draft inconsistency.

---

## Appendix B — Standard Error Codes

Errors are returned with an `Error` body shaped as `{ errorCode, message }`.

| HTTP | Error Code | Description |
|------|-----------|-------------|
| 400 | `INVALID_ARGUMENT` | Malformed query or invalid filter syntax. |
| 401 | `UNAUTHENTICATED` | Invalid or missing credentials. |
| 404 | `NOT_FOUND` | Non-existent agent or registry. |
| 429 | `RATE_LIMIT_EXCEEDED` | Too many requests. |
| 500 | `INTERNAL_ERROR` | Internal server failure. |

```json
{
  "errorCode": "INVALID_ARGUMENT",
  "message": "Malformed query or invalid filter syntax."
}
```

### Notes and the missing 501

- **`501 Not Implemented` is referenced but omitted from Appendix B.** A registry that does not implement `POST /explore` "returns a `501 Not Implemented` HTTP status code" (§7.3), and `501` is present in the OpenAPI definition for the `exploreRegistry` operation — but it does **not** appear in the Appendix B table. This is a flagged inconsistency in the draft. Implementers should expect a `501` from `/explore` on registries that omit it even though the appendix does not list it.
- **401 with no auth scheme.** A `401 UNAUTHENTICATED` can be returned even though the OpenAPI document defines **no `securitySchemes`** — authentication is *delegated* to the artifact protocol, not the discovery layer (a Separation-of-Concerns design choice). See [Identity & Trust](05-identity-and-trust.md).
- **400 on unsupported filter paths.** A registry **MAY** reject an unsupported filter key path with **400** `INVALID_ARGUMENT`; registries **SHOULD** support filtering on common standard fields.

---

## Appendix C — URN Identifier Format

### Exact format

```
urn:ai:<publisher>:<namespace>:<agent-name>
```

The `identifier` field of every catalog entry:

> "MUST follow a standardized, domain-anchored URN format complying with **IETF RFC 8141**."

> "MUST use a domain-anchored URN namespace format (`urn:ai:<publisher>:<namespace>:<agent-name>`) where `<publisher>` is a verifiable domain name."

### Components

| Component | Required? | Definition (verbatim) |
|-----------|-----------|------------------------|
| `urn` | Mandatory | "Prefix indicating a Uniform Resource Name." |
| `ai` | Mandatory | "The Namespace Identifier (NID), designating the AI artifact and agent discovery ecosystem." |
| `<publisher>` | Mandatory | NSS root. "MUST be a fully qualified domain name (FQDN)... organizational trust anchor... MUST be verifiable against the cryptographic workload identity in the `trustManifest`." |
| `<namespace>` | **Optional** | "Optional hierarchical segments separated by `:` (e.g., `finance:trading`)." Multiple segments allowed. |
| `<agent-name>` | Mandatory | "Terminal segment representing the specific, logical short name (e.g., `assistant`, `pptx-creator`)." |

Examples: `urn:ai:acme.com:agent:assistant`, `urn:ai:acme.com:finance:trading:advisor`, `urn:ai:example.com:weather-server`.

### The two regexes (they differ)

Two regular expressions appear across the artifacts and they are **not identical** — implementers should be aware of which one a given tool enforces:

```text
# JSON Schema (ai-catalog.schema.json) — Draft 2020-12
^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$

# Conformance testing tool
^urn:ai:([a-zA-Z0-9.-]+)(?::([a-zA-Z0-9._:-]+))?:([a-zA-Z0-9._-]+)$
```

The conformance-tool regex makes the optional `<namespace>` group explicit (capture group 2 may be absent and may itself contain `:` segments), whereas the JSON Schema pattern simply requires `urn:ai:` followed by one-or-more `:`-delimited segments.

### Why URNs and not arbitrary URIs — the five-point rationale

Appendix C justifies restricting `identifier` to domain-anchored URNs rather than arbitrary URIs:

1. **Nomenclature Stability (Immutable Noun vs Mutable Location).** HTTP URLs conflate logical identity with physical location, so migrations break them. The `urn:ai:` identifier is an "abstract, permanent contract (the 'noun')"; transport bindings live in `url` / `data`, so infrastructure can evolve without breaking discovery, indexing, or orchestration.
2. **Strict Separation of Concerns.** Federated registries need a stable primary key; zero-trust runtimes need dynamic cryptographic tokens (SPIFFE / DIDs / X.509). The URN decouples the *searchable handle* from the *security principal*.
3. **Decentralized Trust & Authority Binding.** Mandating `<publisher>` be a valid FQDN establishes a verifiable authority anchor. Registries extract the domain and cross-reference it with `trustManifest.identity`; without a valid cryptographic attestation issued by that domain the capability is rejected — "zero-trust verification without requiring a centralized naming committee."
4. **Search & Discovery Ergonomics (The @ Resolution Pattern).** Structured hierarchy lets engines parse components deterministically and resolve intuitive handles like `Assistant@Acme` (with a "verified Acme shield").
5. **Cross-Network Uniqueness & Federation Scalability.** Domain-anchored URNs guarantee global uniqueness via the DNS root, eliminating collision risk when merging catalogs across registries in `auto` / `referrals` federation modes.

(The full URN treatment — including its relationship to the `trustManifest` and the FQDN verification flow — is mirrored in the [Data Model](04-data-model.md) and [Identity & Trust](05-identity-and-trust.md) pages.)

---

## Appendix D — Formal Schema Definitions

ARD ships **three** formal, machine-readable schemas plus an official conformance tool. The schemas live in `spec/schemas/` in the source-of-truth repo `github.com/ards-project/ard-spec`.

| Sub-appendix | Artifact | Standard | File |
|--------------|----------|----------|------|
| D.1 | CDDL | RFC 8610 | `spec/schemas/ard.cddl` |
| D.2 | JSON Schema | Draft 2020-12 | `spec/schemas/ai-catalog.schema.json` |
| D.3 | OpenAPI | OpenAPI 3.1.0 | `spec/schemas/ard.openapi.yaml` |
| D.4 | Conformance Testing Tool | — | `conformance/bin/conformance-test` |

> **None of the machine-readable schemas carry RFC-2119 prose.** Their constraints are purely *structural* — the normativity is enforced by shape, enums, and cardinalities, not by capitalized MUST/SHOULD keywords.

### D.1 — CDDL (RFC 8610)

The CDDL file (`spec/schemas/ard.cddl`) is the **"authoritative, abstract structural syntax definition"** and applies to both JSON and CBOR encodings. Root rule: `start = ai-catalog-manifest`.

Key structural encodings:

```cddl
start = ai-catalog-manifest

ai-catalog-manifest = {
  specVersion: "1.0",          ; literal
  ? host: host-info,
  entries: [+ catalog-entry]
}

; url XOR data — the strict value-or-reference rule
content-delivery = (
    url: tstr
  // data: { * tstr => any }
)

; representativeQueries: 2 to 5 strings
representativeQueries = [2*5 tstr]

identityType = "spiffe" / "did" / "https" / "other"
relation     = "derivedFrom" / "publishedFrom" / "copiedFrom"
federation   = "auto" / "referrals" / "none"
score        = 0..100
; registry-referral.type
registry-referral-type = "application/ai-registry" / "application/ai-registry+json"
```

The CDDL also defines `search-request`, `explore-request` / `explore-response`, `search-response`, `list-response`, and `error-response`. The `//` operator expresses the `url`-XOR-`data` group choice; the `0..100` range bounds `score`.

### D.2 — JSON Schema (Draft 2020-12)

The JSON Schema (`spec/schemas/ai-catalog.schema.json`, title `AICatalogManifest`):

- Root `required: [specVersion, entries]`, with root-level `additionalProperties: false`.
- `specVersion` enforced as `enum: ["1.0"]`.
- URN `pattern: ^urn:ai:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$`.
- `url` XOR `data` enforced via `oneOf` (with `not`).
- `representativeQueries`: `minItems: 2`, `maxItems: 5`.
- **`catalogEntry` does NOT set `additionalProperties: false`** — extra/custom properties are permitted on entries (consistent with §7.1's "any attribute MAY be used as a filter key").
- `metadata` values constrained to string / number / boolean / null.
- Attestation `digest` is sha256; `provenance.relation` enum `derivedFrom` / `publishedFrom` / `copiedFrom`; `identityType` enum `spiffe` / `did` / `https` / `other`.

**Validate a manifest** with `ajv-cli`:

```bash
npx ajv-cli validate \
  -s spec/schemas/ai-catalog.schema.json \
  -d path/to/ai-catalog.json
```

> **Provenance ambiguity:** the JSON Schema's `$id` points at `Agent-Card/agentfinder` even though the file is served from `ards-project/ard-spec`. Flagged as a draft provenance inconsistency.

### D.3 — OpenAPI 3.1.0

The OpenAPI document (`spec/schemas/ard.openapi.yaml`):

- `info.title: Agentic Resource Discovery Registry API`, `info.version: 0.5.0`.
- Paths and operations:

| Path | operationId | Status | Documented responses |
|------|-------------|--------|----------------------|
| `POST /search` | `searchAgents` | **REQUIRED** | 200 / 400 / 401 / 429 / 500 |
| `POST /explore` | `exploreRegistry` | OPTIONAL | adds **501** |
| `GET /agents` | `listAgents` | OPTIONAL | — |

- **12 component schemas** in total.
- `SearchResultItem = allOf [catalogEntry] + score (0–100) + source (uri)`.
- **No `securitySchemes` are defined**, despite the 401 response — auth is delegated (§3.6).

### D.4 — Conformance Testing Tool

The official conformance CLI lives at `conformance/bin/conformance-test`. It is written in **Python, zero-dependency** (with an optional `jsonschema` dependency for stricter validation). Banner: **"Agentic Resource Discovery Conformance CLI v0.5.0."**

```bash
# Validate a static manifest (file path or URL)
conformance-test manifest <path-or-url>

# Probe a live registry's REST endpoints
conformance-test registry <base-url>
```

**`manifest` mode** runs strict JSON Schema validation plus semantic checks:

- RFC 8141 URN format (using the conformance-tool regex above).
- Exactly one of `url` / `data` present.
- `representativeQueries` count is 2–5.
- `trustManifest` structure.
- Flags the **deprecated `collections`** field.

**`registry` mode** probes the REST surface:

- `GET /agents` — `404` or `501` is acceptable (it is OPTIONAL).
- `POST /search` — **mandatory** (this is the conformance floor).
- `POST /explore` — OPTIONAL (a `501 Not Implemented` is acceptable).

A companion runner `conformance/bin/run-conformance-demo` and example fixtures in `conformance/examples/` ship alongside. **Exit codes:** `0` = pass; `1` = fail or bad command.

---

## Cross-Appendix Caveats (v0.9 Draft)

These are the appendix-level inconsistencies an implementer should know about:

- **Appendix A prints no grammar** — the "EBNF-like" `GET /agents` filter string has no published BNF/ABNF/EBNF.
- **Appendix A `createdAfter`** filters a field (`createdAt`) that the `catalogEntry` data model never defines; only `updatedAt` exists.
- **Appendix B omits `501`** even though `/explore` returns it and the OpenAPI lists it.
- **Three version tracks** coexist across the artifacts: spec body **v0.9**, OpenAPI / conformance CLI **0.5.0**, and the manifest `specVersion` literal **"1.0"**.
- **Two URN regexes** (JSON Schema vs conformance tool) differ in how they express the optional `<namespace>`.
- **Schema `$id` mismatch** — `ai-catalog.schema.json` self-identifies under `Agent-Card/agentfinder` but is served from `ards-project/ard-spec`.

---

## See also

- [Data Model](04-data-model.md) — catalog entry fields, the URN format in context, and the `url` XOR `data` rule.
- [Identity & Trust](05-identity-and-trust.md) — `trustManifest`, FQDN verification, and why `score` is not a trust rating.
- [The ARD API](07-api.md) — `POST /search`, `POST /explore`, `GET /agents`, and the §7.1 Object query filter.
- [Federation](08-federation.md) — the `auto` / `referrals` / `none` modes referenced by the schemas.
- [Publishing & Clients](11-publishing-and-clients.md) — using the conformance tool when publishing a manifest or building a registry.
