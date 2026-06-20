---
id: open-questions-and-caveats
title: Open Questions & Draft Caveats
keywords:
  - draft
  - v0.9
  - proposal
  - not normative
  - informative
  - optional
  - pending
  - iana registration
  - media types
  - aws inconsistency
  - version split
  - specversion
  - openapi 0.5.0
  - conformance cli
  - document bugs
  - gaps
  - verification corrections
  - r.v.guha
  - score caveat
  - cryptographic trust
answers:
  - Is the ARD specification a finished standard?
  - Which parts of ARD are explicitly draft, informative, optional, or pending?
  - Are the ARD media types registered with IANA?
  - Why does AWS appear in the contributor list but not the organization block?
  - Why are there three different version numbers across ARD artifacts?
  - What document bugs and internal inconsistencies exist in the v0.9 draft?
  - What did fact-checking correct (four media types, the cryptographic score caveat, the R.V.Guha spelling)?
related:
  - overview
  - design-principles
  - data-model
  - identity-and-trust
  - the-ard-api
  - ecosystem-positioning
  - formal-schemas
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Open Questions & Draft Caveats

> **Answers questions like:**
> - Is ARD a finished, normative standard I can rely on?
> - Which parts of the spec are explicitly draft, informative, optional, or pending?
> - Are the `application/mcp-server+json` and `application/a2a-agent-card+json` media types actually registered with IANA?
> - Why does AWS show up among contributors but not in the official organization coalition?
> - Why do I see three different version numbers ("v0.9", "0.5.0", "1.0") across ARD's artifacts?
> - What known document bugs and inconsistencies should I watch for when implementing against v0.9?
> - What did the fact-check correct about the media types, the score caveat, and the author spelling?

ARD is a **moving target.** This page consolidates everything the specification itself marks as draft, informative, optional, or pending, every internal inconsistency catalogued during fact-checking, and the corrections that the verification pass applied. Read it as a stability map: it tells you which parts of ARD are safe to build on today and which are likely to shift.

## Status: this is a v0.9 Draft, not a standard

The single most important caveat is the spec's own status line:

> **v0.9, "Draft," Status: Proposal, dated May 28, 2026** (publicly announced June 17, 2026).

The specification explicitly states it is **"NOT a normative standard yet."** Treat every field name, endpoint, media type, and normative keyword on this wiki as provisional until the working group ratifies a 1.0.

The downstream **AI Catalog** standard that ARD builds on is itself a temporary working repository maintained by the Linux Foundation; its final adoption pends a joint **A2A + MCP steering-committee vote**.

## Explicitly draft / informative / pending

These are the items the spec text itself flags as non-final.

| Item | Section | What the spec says |
|------|---------|--------------------|
| The whole specification | (Status) | "v0.9 Draft / Proposal — NOT a normative standard yet." |
| Two media types not yet IANA-registered | §3.3 | `application/a2a-agent-card+json` and `application/mcp-server+json` are "de-facto community standards tracking towards formal registration"; full registration is "pending working group joint submission and the format may change." |
| Query Processing and Resolution | §7.2.1 | Marked **Informative** (non-normative): LLM query interpretation, dense vector embeddings, federated routing over a DHT / DNS-AID. |
| Protocol Wrappers request format | §7.5 | The request format for the optional MCP Tool / A2A Skill wrappers is "**pending further definition**." |
| AI Catalog appendices & Security Considerations | (parent spec) | OCI / MCP Registry / Claude Plugins appendices and the Security Considerations are **Informative / non-normative**; AI Catalog finalization pends an A2A + MCP vote. |

### The IANA media-type registration uncertainty (the key instability flag)

The single biggest source of future churn is the **`type` field's media types.** From the §3.3 NOTE:

> The types `application/a2a-agent-card+json` and `application/mcp-server+json` are "de-facto community standards tracking towards formal registration." Full type registrations are "pending working group joint submission and the format may change."

By contrast, the well-known path `/.well-known/agent-card.json` is described as an "officially registered permanent entry." The spec's own interim guidance is conservative:

> "omit strict verification of these types by intermediaries."

In other words: do not have crawlers or proxies hard-reject an entry just because its `type` value is not yet an IANA-registered media type — the strings are expected to move.

## What is REQUIRED vs OPTIONAL (what you may safely skip)

Much of the API surface is optional. Only the floor is mandatory. A conformant registry can implement just `POST /search` and Web Ingestion.

| Capability | Status |
|------------|--------|
| `POST /search` | **REQUIRED** (the conformance floor / "floor for interoperability") |
| `POST /explore` | OPTIONAL (return `501 Not Implemented` if unimplemented) |
| `GET /agents` | OPTIONAL |
| Protocol Wrappers (MCP Tool / A2A Skill) | OPTIONAL (and request format pending — see above) |
| Web Ingestion (crawling `ai-catalog.json`) | **REQUIRED** — "All ARD implementations MUST support this." |
| Git / npm / OCI ingestion pipelines | OPTIONAL ("Registries MAY support...") |
| `host` object in the manifest | Optional in CDDL / JSON Schema (but §6 / ecosystem notes describe it as "required" — flagged below) |
| `trustManifest` object | OPTIONAL on every entry |
| `<namespace>` segment of the URN | OPTIONAL |
| Schema.org vocabulary in descriptive fields | **MAY** use (§4.5) |

## Version & provenance inconsistencies

### Three version tracks across artifacts

ARD does not carry a single version number. Three different numbers are correct simultaneously, each scoped to a different artifact — do not "reconcile" them:

| Number | Where it appears | What it versions |
|--------|------------------|------------------|
| **v0.9** | The spec body / prose ("Draft, Proposal") | The human-readable specification document |
| **0.5.0** | `ard.openapi.yaml` `info.version`; the conformance CLI banner ("Conformance CLI v0.5.0") | The API definition and tooling |
| **"1.0"** | Manifest `specVersion` field (literal, enforced `enum:["1.0"]` in JSON Schema, literal in CDDL) | The on-the-wire manifest format |

So a perfectly valid v0.9-draft manifest contains the literal string `"specVersion": "1.0"`. This is by design, not a typo — the manifest format is versioned independently of the prose spec.

### Other provenance inconsistencies

- **Schema `$id` mismatch:** `ai-catalog.schema.json` self-identifies as belonging to `Agent-Card/agentfinder`, even though it is served from `ards-project/ard-spec`.
- **No releases:** there are no git tags or releases on either repository.
- **License ambiguity (parent):** the AI Catalog repo shows GitHub "NOASSERTION" (unconfirmed) for its license, whereas ARD itself is clean **Apache-2.0**.

## The AWS-in-people-list-vs-not-in-orgs inconsistency

A frequently-noticed discrepancy in the backing coalition:

- The Contributors page lists **11 "ARD Design and Support Organizations": Cisco, Databricks, GitHub, GoDaddy, Google, Hugging Face, Microsoft, Nvidia, Salesforce, ServiceNow, Snowflake.**
- **AWS contributors appear in the per-person contributor list, but AWS is NOT in the organization block.**

So when summarizing "who backs ARD," AWS should not be counted among the named sponsoring organizations even though individuals affiliated with AWS appear as contributors. This is a flagged inconsistency in the source material, not a confirmed statement of AWS's organizational position.

## Cross-spec field/value drift (ARD vs parent AI Catalog)

Because ARD layers on top of the AI Catalog standard, several fields/values differ between the two specs. These are real divergences that can break interop if you mix the two:

| Topic | ARD uses | Parent AI Catalog uses |
|-------|----------|------------------------|
| Type-field key | `type` | `mediaType` |
| MCP media type | `application/mcp-server+json` | `application/mcp-server-card+json` (ADRs 0008/0010) |
| Well-known URI | **Requires** it (and MUST web-ingest it) | Makes it **MAY / optional** (ADR 0011) — potential conflict |
| `collections` field | **Deprecated / removed** (the ARD conformance tool flags it) | Deprecated per AI Catalog ADRs 0003/0004 |

> Note the MCP media-type drift: ARD's prose uses `application/mcp-server+json`, but the parent AI Catalog and the formal schemas use `application/mcp-server-card+json`. When validating, match the artifact you are validating against.

## Internal document bugs & inconsistencies

These are mistakes inside the v0.9 document itself — useful to know so you do not treat a typo as authoritative.

| Bug | Detail | Canonical / correct form |
|-----|--------|--------------------------|
| `"inline"` vs `"data"` key | The first §4.4 "Solo Developer" example uses a key named `"inline"` instead of `"data"`. | **`data`** is canonical (confirmed by §3.4, the §4.2 table, the JSON Schema `oneOf`, and the CDDL `content-delivery` group). `inline` is non-conformant. |
| Duplicate section number 7.3 | The spec body numbers two sections "7.3" (Explore **and** Protocol Wrappers). | The repo TOC renumbers Protocol Wrappers as **§7.5**. |
| `501` missing from error table | `501 Not Implemented` (Explore not implemented) is referenced in §7.3 and the OpenAPI, but is **omitted from Appendix B** (Standard Error Codes). | `501` is a real, expected status; Appendix B is simply incomplete. |
| `createdAfter` has no backing field | Appendix A's `filter` field `createdAfter` has no corresponding `createdAt`/`createdAfter` field in `catalogEntry` — only `updatedAt` exists. | Filter on `updatedAt` / `updatedAfter`; `createdAfter` is unsupported by the data model. |
| `filter` is overloaded | `filter` is an **Object** in §7.1 (the `/search` query model) but a **String EBNF expression** in §7.4 (`GET /agents`). | They are two different things sharing one name. |
| `QueryModel.filter` type mismatch | Prose says values may be "arrays or scalar values," but the schema permits only arrays of strings. | Trust the schema: arrays of strings. |
| `host` required vs optional | §6 / ecosystem notes describe `host` as "required"; the formal CDDL / JSON Schema mark it **optional**. | The machine-readable schemas win: `host` is optional. |
| AWS coalition mismatch | AWS in contributor list but not the "Design and Support Organizations" block (see above). | — |
| Federation referral inconsistency | §8's referral example is internally inconsistent: identifier `urn:ai:blweb.ai:registry:public` vs URL `finder.nlweb.ai` (`blweb`≠`nlweb`), violating ARD's URN-publisher-binds-to-domain rule. Still present in the live spec (verified 2026-06-19). | Not provable which host the authors meant; this wiki canonicalizes examples to `nlweb.ai` (URL tiebreaker + the real NLWeb project). Host is illustrative, not normative. |

## Under-specified / deferred gaps

Things the spec mentions but does not fully define — areas where you must look elsewhere or wait for a later draft:

- **DNS "Service Binding records"** lack a concrete record type / RFC in the spec body. No SVCB / HTTPS / TXT / SRV is named. The **publishing guide** concretely uses a `TXT` record at `_catalog._agents.yourdomain.com` (`"url=https://...ai-catalog.json"`) and an `SRV` record at `_search._agents.yourdomain.com` (port 443). Treat the publishing-guide TXT/SRV as the current concrete guidance.
- **No EBNF grammar is actually printed.** Despite the "EBNF-like" framing, Appendix A contains no formal BNF/ABNF/EBNF grammar, no operator-symbol table, no precedence rules, and no example expressions. The `GET /agents` `filter` param is described as an EBNF string but the grammar is never reproduced.
- **JWS details deferred.** The signature algorithm, canonicalization, hash algorithm, and key resolution are all deferred to the parent ai-catalog spec; ARD §5 does not specify them. (The parent spec specifies a detached JWS per RFC 7515 over the JCS-canonicalized — RFC 8785 — manifest excluding `signature`.)
- **No transport conventions in the API spec.** No required HTTP `Content-Type`, HTTP version, base-URL convention, or `securitySchemes` (despite 401 responses — auth is delegated per §3.6). Examples use `/api/v1/` and `content-type: application/json`.
- **`source` field undefined.** The `source` field appears in `/search` results (the registry base URL) but has no field-table definition anywhere in §7.

## Thin / failed sources (low-confidence areas)

The dossier flags areas where independent corroboration was weak or unavailable — exercise extra caution citing these:

- **FAILED:** Cisco/Outshift's launch article is a JS-rendered SPA whose body could not be extracted, so Cisco's enterprise framing and **any NANDA / AGNTCY comparison could not be captured.** No source could confirm a direct ARD↔NANDA mapping.
- **Thin reception:** no Hacker News / Reddit grassroots reception surfaced. The only substantive critique found is **Synscribe** ("ARD starts at step 5" — argues ARD standardizes only the registry step and misses training-data priors, web-search surface, environment files like `AGENTS.md`, directive docs, and scaffolder injection).
- The **canonical ai-catalog normative text** (full field schema, `collections`, complete `trustManifest`, JWS algorithm) lives in `github.com/Agent-Card/ai-catalog` and was only partially captured.

## Verification corrections (what the fact-check fixed)

The verification pass against the live spec corrected three things that earlier drafts of this knowledge base (and casual summaries) commonly get wrong. Preserve these exactly:

### 1. There are exactly FOUR media types

The `type` field is an **IANA Media Type**, and the spec uses exactly **four**:

```
application/mcp-server+json
application/a2a-agent-card+json
application/ai-catalog+json
application/ai-registry+json
```

(Other strings such as `application/parquet`, `application/ai-skill`, and `application/ai-skill+md` appear in scattered examples, but the four above are the canonical, verified set for the discovery model. Note also the parent-spec drift to `application/mcp-server-card+json` documented above.)

### 2. The score caveat carries the word "cryptographic"

The most-cited normative line (§7.2, **MUST NOT**) must be quoted with its full qualifier — the word **"cryptographic"** is load-bearing:

> "The `score` parameter denotes **semantic relevance ranking** (0-100) computed by the search registry... It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a **cryptographic trust, compliance, or safety rating.** Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer."

Do not paraphrase this as merely "not a trust rating." The score is a 0–100 semantic relevance value, and the prohibition is specifically against reading it as a **cryptographic trust, compliance, or safety** rating. The FAQ reinforces: "Safety is not computable by a discovery protocol."

### 3. The author is rendered "R.V.Guha" (no space)

The three authors are:

- **Junjie Bu** (Google)
- **R.V.Guha** (Microsoft) — rendered **"R.V.Guha" with no space** on this page
- **Shaun Smith** (Hugging Face)

(R.V. Guha authored the lineage MCF → RDF → RSS → Schema.org → NLWeb → ARD; his involvement is why ARD reuses the "publish structured data at your own domain" playbook for callable capabilities.)

## Bottom line

ARD v0.9 is a **proposal**, not a ratified standard. Build against the **REQUIRED floor** (`POST /search`, Web Ingestion, the strict url-XOR-data rule, RFC 8141 URNs, the literal `specVersion: "1.0"`), treat media-type strings and protocol-wrapper request formats as likely to change, defer JWS/signature details to the parent ai-catalog spec, and expect the three version numbers to stay split. Watch the document bugs above so a typo in the draft does not become a bug in your implementation.

## See also

- [Overview](01-overview.md) — what ARD is and its draft status
- [Design Principles](03-design-principles.md) — the §3.3 artifact-agnostic envelope and the IANA NOTE
- [Data Model](04-data-model.md) — manifest fields, the `data`/`inline` bug, `specVersion: "1.0"`
- [Identity & Trust](05-identity-and-trust.md) — the trustManifest, JWS deferral, and the score caveat
- [The ARD API](07-api.md) — REQUIRED vs OPTIONAL endpoints and the 501 inconsistency
- [Ecosystem Positioning](13-ecosystem-positioning.md) — ARD vs the parent AI Catalog and cross-spec drift
- [Formal Schemas](10-appendices-and-schemas.md) — CDDL, JSON Schema, OpenAPI 3.1.0, and the `$id` mismatch
