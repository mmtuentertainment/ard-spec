---
id: normative-statements
title: Quotable Normative Statements
keywords:
  - normative statements
  - must
  - must not
  - should
  - required
  - optional
  - rfc 2119
  - rfc 8141
  - conformance
  - quotable lines
  - score is not trust
  - mutually exclusive keys
  - domain-anchored urn
  - web ingestion
  - 501 not implemented
  - protocol wrappers
  - schema.org
  - filter key
  - rfc 8141 urn
answers:
  - What are the exact MUST / MUST NOT / SHOULD / MAY lines an expert should be able to cite from the ARD spec?
  - Where in the spec does each normative requirement live?
  - What does the spec say verbatim about the search score not being a trust or safety rating?
  - Which requirements are real capitalized RFC 2119 keywords versus lowercase prose?
  - What is the single most-cited normative line in ARD?
  - What MUST a conformant Agent Registry expose?
related:
  - overview
  - design-principles
  - data-model
  - identity-and-trust
  - api
  - discovery
  - federation
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Quotable Normative Statements

> **Answers questions like:**
> - What are the exact MUST / MUST NOT / SHOULD / MAY lines an expert should be able to cite from the ARD spec?
> - Where in the spec does each normative requirement live (which section)?
> - What does the spec say verbatim about the search `score` not being a trust, compliance, or safety rating?
> - Which requirements are capitalized RFC 2119 keywords and which are ambiguous lowercase prose?
> - What is the single most-cited normative line in ARD?
> - What MUST a conformant Agent Registry expose, and what is OPTIONAL?

This page is a curated, citation-ready list of the normative statements in the Agentic Resource Discovery (ARD) Specification — the lines an expert should be able to quote verbatim with their spec location. Quotations are reproduced exactly as they appear in the spec. Each is tagged with its section.

> **Draft caveat (read first):** ARD v0.9 explicitly states it is **"NOT a normative standard yet."** The status is *Draft / Proposal* (2026-05-28). The keyword inventory below is therefore "normative-in-intent." See [Keyword caveats](#keyword-caveats) for which lines are genuine capitalized RFC 2119 keywords versus lowercase prose, and note that the machine-readable schemas (CDDL / JSON Schema / OpenAPI) carry **no** RFC 2119 prose at all — their normativity is purely structural.

## The single most-cited line

If you remember one normative statement from ARD, remember this one (§7.2), because it is the design's central safety guardrail:

> **§7.2 — MUST NOT:** *"It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."*

Full surrounding context (§7.2, normative):

> *"The `score` parameter denotes **semantic relevance ranking** (0-100) computed by the search registry... It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating. Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer."*

The FAQ reinforces the principle: *"Safety is not computable by a discovery protocol."* See [Identity & Trust](05-identity-and-trust.md) for how trust is actually evaluated (registry curation + client verification), entirely decoupled from `score`.

## MUST statements

| # | Section | Verbatim statement |
|---|---------|--------------------|
| 1 | §3.5 / §7 | *"An Agent Registry MUST expose a standard HTTP REST search interface."* |
| 2 | §4.2 | (catalog entry lead-in) *"Each object in the `entries` array MUST contain:"* the required fields `identifier`, `displayName`, `type`. |
| 3 | §4.2 / §4.2.1 | The `identifier` *"MUST use a domain-anchored URN namespace format"* / *"MUST follow a standardized, domain-anchored URN format complying with IETF RFC 8141."* |
| 4 | §4.2.1 (Appendix C) | The `<publisher>` segment *"MUST be a fully qualified domain name (FQDN)"* and *"MUST be verifiable against the cryptographic workload identity in the `trustManifest`."* |
| 5 | §5.1 | *"The cryptographic trust domain inside this identity MUST align with the authority domain root embedded in the discovery identifier namespace."* |
| 6 | §6.2 | (Web Ingestion) *"Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations MUST support this."* |
| 7 | §7.3 | A registry that does not implement Explore *"returns a 501 Not Implemented HTTP status code."* |
| 8 | §7.5 | *"The return response from these protocol-specific wrappers MUST follow the same catalog entry format."* |
| 9 | FAQ | *"A registry MUST verify that a manifest is actually hosted on — or cryptographically bound (via `did:web`/SPIFFE) to — the domain it claims, so a manifest on `untrusted.com` cannot pose as `urn:ai:google.com:...`."* |

## MUST NOT statements

| # | Section | Verbatim statement |
|---|---------|--------------------|
| 1 | §7.2 | *"It is strictly an informational relevance metric and MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating."* (the most-cited line; full context [above](#the-single-most-cited-line)). |
| 2 | §7.3 | The facet cutoff / score *"MUST NOT be interpreted as a trust, compliance, or safety judgment"* (the same guardrail applied to Explore facets). |

## REQUIRED / "exactly one" statements

The strict value-or-reference rule is among the most-quoted requirements because it is what makes parsing predictable. It is stated in two places that must be read together (§3.4 and §4.2):

| # | Section | Verbatim statement |
|---|---------|--------------------|
| 1 | §3.4 | A catalog entry *"must contain exactly one of two mutually exclusive keys"* (`url` XOR `data`). |
| 2 | §4.2 | *"Exactly one of the following MUST be present"* — `url` (URL to retrieve the full artifact) or `data` (the complete artifact document inline). |

The same constraint is enforced structurally in the formal schemas: JSON Schema via `oneOf` + `not`; CDDL via the `content-delivery` group choice (`url: tstr // data: {...}`). It is never legal to supply both `url` and `data`, and never legal to supply neither. See [Data Model](04-data-model.md).

> **Document bug worth knowing:** one §4.4 "Solo Developer" example uses a key named `"inline"` instead of `"data"`. The canonical key is **`data`** (confirmed by §3.4, the §4.2 table, the JSON Schema `oneOf`, and the CDDL `content-delivery` group). Treat `inline` as non-conformant.

## SHOULD statements

| # | Section | Verbatim statement |
|---|---------|--------------------|
| 1 | §4.2 | `representativeQueries` *"SHOULD contain 2–5 examples."* (Enforced structurally as `minItems:2, maxItems:5` in JSON Schema and `[2*5 tstr]` in CDDL.) |
| 2 | §7.1 | *"Registries SHOULD support filtering on common standard fields."* |
| 3 | §7.3 | Each facet bucket carries `value` and **SHOULD** carry `count` (a registry **MAY** omit `count` where it cannot be computed efficiently). |

## MAY / OPTIONAL statements

| # | Section | Verbatim statement |
|---|---------|--------------------|
| 1 | §4.5 | *"Catalog entries MAY use Schema.org vocabulary"* (or comparable structured schemas) in their descriptive fields. |
| 2 | §6.2 | *"Registries MAY support scanning git repositories, npm registries, or OCI registries as indicated by their configuration"* (additional ingestion pipelines are optional; only Web Ingestion is required). |
| 3 | §7.1 | *"Any attribute present in a catalog entry MAY be used as a filter key."* |
| 4 | §7.1 | A registry **MAY** reject an unsupported filter path with a **400**. |
| 5 | §7.5 | *"A Registry MAY additionally expose its search capability natively via an MCP Tool or an A2A Skill."* |

## Endpoint conformance keywords (the API floor)

The conformance "floor" is itself a normative statement: only `POST /search` is mandatory. This is the practical test of whether something is an ARD registry at all. See [The ARD API](07-api.md).

| Endpoint | Keyword | Source |
|----------|---------|--------|
| `POST /search` | **REQUIRED** | §7.2 — *"the REST API is mandated as the floor for interoperability."* |
| `POST /explore` | **OPTIONAL** | §7.3 — unimplemented Explore returns **501 Not Implemented**. |
| `GET /agents` | **OPTIONAL** | §7.4 — deterministic browsing for developer portals. |
| Protocol Wrappers (MCP Tool / A2A Skill) | **OPTIONAL** | §7.5 — request format is *"pending further definition."* |

The corresponding `query.text` rule: in `POST /search`, `text` is **required** and `filter` is **optional**; in `POST /explore`, both are optional (both absent → aggregate the entire registry).

## Federation parameter values (closed enum)

The `federation` request parameter is a closed set; an expert should be able to recite all three values and the default. Encoded as an enum in CDDL and JSON Schema.

| Value | Status | Behavior (verbatim) |
|-------|--------|---------------------|
| `auto` | **default** | *"The Registry queries upstream registries automatically, merges their results with its own, and returns a unified response."* |
| `referrals` | — | *"The Registry returns its results plus catalog entries for other Registries the client may query. The client decides which to follow."* |
| `none` | — | *"The Registry searches only its own index."* |

See [Federation](08-federation.md).

## Verbatim JSON: the score field in a search result

Where the `score` MUST NOT rule applies, the field looks like this in a `results[]` item (§7.2). The value is an integer in the inclusive range `0..100` (CDDL `score: 0..100`; OpenAPI `score (0–100)`):

```json
{
  "identifier": "urn:ai:acme.com:agent:assistant",
  "displayName": "Corporate Assistant (A2A)",
  "type": "application/a2a-agent-card+json",
  "url": "https://api.acme.com/agents/assistant.json",
  "score": 95,
  "source": "https://registry.acme.com/api/v1/"
}
```

`score` is **semantic relevance only**; per §7.2 it **MUST NOT** be read as a trust, compliance, or safety rating.

## Verbatim CDDL: the structural constraints

The CDDL schema (RFC 8610) is described as the *"authoritative, abstract structural syntax definition."* It carries no RFC 2119 prose — the requirements are expressed structurally. The lines most worth citing:

```cddl
; specVersion is the literal "1.0"
specVersion: "1.0"

; url XOR data — exactly one (the §3.4 / §4.2 rule)
content-delivery = (url: tstr // data: {* tstr => any})

; representativeQueries SHOULD be 2–5 (here: enforced as a hard 2..5)
representativeQueries: [2*5 tstr]

; federation closed enum
federation = "auto" / "referrals" / "none"

; relevance score range
score: 0..100

; provenance relation closed enum
relation = "derivedFrom" / "publishedFrom" / "copiedFrom"
```

## Keyword caveats

Not every lowercase "must/should/may" in the prose is a formal RFC 2119 keyword. The dossier flags the following precisely:

- In §§1–3 as rendered, **only §3.5's MUST** appears as a capitalized RFC 2119 keyword. §3.4's *"must contain exactly one..."* and §3.3's *"should"*/*"may"* are **lowercase prose** — ambiguous as to formal normativity (even though the §4.2 table re-states the §3.4 rule with a capitalized **MUST**).
- The formal schemas — **CDDL (RFC 8610)**, **JSON Schema (Draft 2020-12)**, and **OpenAPI 3.1.0** — contain **no RFC 2119 prose at all**. Their normativity is **purely structural** (enums, `oneOf`/`not`, `minItems`/`maxItems`, literal values, integer ranges).
- The whole specification is **v0.9 Draft / Proposal** and self-describes as *"NOT a normative standard yet."* Several media types (`application/a2a-agent-card+json`, `application/mcp-server+json`) are *"de-facto community standards tracking towards formal IANA registration"* and *"the format may change"*; interim guidance is to *"omit strict verification of these types by intermediaries."*
- The `501 Not Implemented` status (referenced in §7.3 and the OpenAPI) is **missing from Appendix B's error-code table** — a flagged internal inconsistency. Do not assume `501` is in the canonical error list even though it is normatively required behavior.

## Formal standards an expert should cite by RFC number

These normative anchors recur across the statements above:

| Subject | Standard |
|---------|----------|
| URN identifier format | **IETF RFC 8141** (`identifier` MUST comply) |
| Authoritative structural schema | **CDDL — RFC 8610** |
| JSON validation schema | **JSON Schema — Draft 2020-12** |
| API description | **OpenAPI 3.1.0** |
| Detached JWS signature (deferred to parent ai-catalog) | **RFC 7515** over **RFC 8785 (JCS)**-canonicalized manifest |

## See also

- [Overview](01-overview.md) — what ARD is and its draft status.
- [Design Principles](03-design-principles.md) — where §3.4 (value-or-reference) and §3.5 (REST baseline) come from.
- [Data Model](04-data-model.md) — the `url` XOR `data` rule, URN format, and `representativeQueries`.
- [Identity & Trust](05-identity-and-trust.md) — why `score` MUST NOT be read as trust, and the §5.1 alignment MUST.
- [The ARD API](07-api.md) — the `POST /search` REQUIRED floor and Explore's 501.
- [Discovery](06-discovery.md) — the §6.2 Web Ingestion MUST and optional pipelines.
- [Federation](08-federation.md) — the `auto` / `referrals` / `none` enum.
