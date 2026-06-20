---
id: ecosystem-positioning
title: Ecosystem Positioning
keywords:
  - ecosystem positioning
  - mcp
  - model context protocol
  - a2a
  - agent2agent
  - llms.txt
  - robots.txt
  - sitemaps
  - nanda
  - agntcy
  - agent directory
  - mcp registry
  - agent registry
  - ai catalog
  - linux foundation
  - ai catalog working group
  - r.v. guha
  - rv guha
  - schema.org
  - rss
  - rdf
  - nlweb
  - ans
  - agent name service
  - acp
  - agent client protocol
  - federated overlay
  - superset
  - discovery protocol
  - envelope
  - reception
  - synscribe
  - cisco
  - outshift
answers:
  - How does ARD relate to MCP and A2A?
  - Is ARD a replacement for existing MCP or agent registries?
  - How is ARD different from llms.txt, robots.txt, and sitemaps?
  - What is the relationship between ARD and the parent AI Catalog standard?
  - Who governs the AI Catalog standard and what is the Linux Foundation AI Catalog Working Group?
  - Why does R.V. Guha's involvement matter for ARD?
  - How does ARD relate to NANDA, AGNTCY, ANS, NLWeb, and ACP?
  - How was ARD received at launch?
related:
  - overview
  - data-model
  - api
  - federation
  - identity-and-trust
  - discovery
  - reference-implementations
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Ecosystem Positioning

> **Answers questions like:**
> - How does ARD relate to MCP, A2A, and existing agent registries?
> - Is ARD trying to replace other registries, or unify them?
> - How is ARD different from llms.txt, robots.txt, and sitemaps?
> - What is ARD's relationship to the parent AI Catalog standard, and who governs it?
> - Why does R.V. Guha's involvement (RSS / RDF / Schema.org / NLWeb) matter?
> - How does ARD relate to NANDA, AGNTCY, ANS, and NLWeb, and how was it received at launch?

## The one-line thesis

ARD positions itself as a **superset / federated overlay** over the existing agent and tool ecosystem — *"not a replacement for other registries; rather, it acts as a federated overlay that unites them."* It is a **discovery protocol (an "envelope")**, **not an execution mechanism**. ARD answers *"what agentic resource can help with this task, and where do I find it?"*; the underlying protocols (MCP, A2A, OpenAPI/REST) answer *"how do I invoke it?"*

This single distinction — discovery vs. invocation — is the lens through which every comparison below should be read. ARD sits *before* invocation and never executes anything itself.

## ARD vs. other standards

The following table maps ARD's relationship to each neighbouring standard. The IANA media types referenced (`application/mcp-server+json`, `application/a2a-agent-card+json`, `application/ai-catalog+json`, `application/ai-registry+json`) are the four `type` values the spec uses to wrap heterogeneous artifacts in a single catalog. See [Data Model](04-data-model.md) for the full `type` field definition.

| Standard | Relationship to ARD |
|----------|---------------------|
| **MCP (Model Context Protocol)** | ARD *wraps* MCP servers as catalog entries (`type: application/mcp-server+json`). MCP defines **how you invoke** (JSON-RPC); ARD defines **how you find** the server. ARD supersedes informal MCP-server manifest discovery conventions. |
| **A2A (Agent2Agent)** | A2A agents become catalog entries (`type: application/a2a-agent-card+json`). A2A's own discovery is point-to-point Agent Cards; ARD adds **federated, cross-domain search** over many cards. |
| **OpenAPI / REST APIs** | A traditional API gets a catalog card and is invoked per its OpenAPI/REST description *after* discovery. |
| **llms.txt** | The closest conceptual sibling — both ask you to publish a structured file under your own domain. The key difference: ARD is for **callable capabilities**, not content. (Note: Google's John Mueller has publicly expressed skepticism that LLMs can usefully consume llms.txt-style files.) |
| **robots.txt / sitemaps** | ARD *reuses* `robots.txt` via the `Agentmap:` directive; the well-known `/.well-known/ai-catalog.json` manifest is the capabilities analogue of a sitemap. See [Discovery](06-discovery.md). |
| **NANDA / internet-of-agents / AGNTCY** | **No source could confirm a direct ARD↔NANDA mapping** (the Cisco/Outshift article failed to fetch and is a known gap). What *is* confirmed: Cisco's AI Catalog deploys the **AGNTCY Agent Directory** as a reference implementation of ARD (`https://ai-catalog.outshift.io`, `dir.agntcy.org`). |
| **ACP (Agent Client Protocol)** | ACP registries are "structurally close" to AI Catalog and can export directory manifests as `ai-catalog.json` feeds. |
| **Existing registries / plugin directories** (MCP/A2A registries, Open Plugins, platform catalogs) | Centralized today; ARD turns them into composable **ARD discovery services** — *"no central gatekeeper, no per-collection re-registration."* |
| **ANS (Agent Name Service)** | Complementary, not competing. ARD = **task discovery**; ANS = **secure naming/identity** (DNS-inspired, PKI/X.509). An entry's `trustManifest.identity` can reference ANS identities. The slogan: *"find the resource with ARD, and trust the name behind it with ANS."* |
| **NLWeb** (Guha's prior work) | Conceptual predecessor; ARD is the discovery layer over NLWeb/MCP endpoints. |
| **Built-in client tool search** | A client's built-in tool search is itself a scoped form of discovery; ARD generalizes and decouples it. They compose. |

### Why "overlay" and not "replacement"

ARD's [Artifact-Agnostic Envelope](03-design-principles.md) principle is what makes the overlay framing coherent: ARD never defines the internal schema of an MCP server, an A2A agent card, or an API. It only carries a `type` (an IANA media type) plus enough metadata to find and rank the artifact, then delegates the artifact-specific detail to that protocol's own spec. Because of this, an MCP registry, an A2A directory, and a plugin catalog can all be exposed *through* ARD without re-encoding their contents — they remain authoritative for their own artifacts while becoming jointly searchable.

The federation layer completes the picture: because every conforming registry **MUST** expose the same `POST /search` interface, registry-to-registry routing is "a simple HTTP operation," and previously-siloed registries compose into one searchable surface. See [Federation](08-federation.md).

## Relationship to the parent AI Catalog standard

ARD is *"built directly on top of the ai-catalog specification."* The division of labour:

| Layer | What it provides |
|-------|------------------|
| **AI Catalog (base)** | The artifact-agnostic envelope itself — the well-known manifest at `/.well-known/ai-catalog.json`, the root fields, the core catalog-entry fields, and the per-entry `trustManifest` (the "progressive trust layer" and verification rules). |
| **ARD (on top)** | The discovery-specific additions — the `representativeQueries` and `capabilities` fields, the inline `data` alternative, the mandated **federated REST registry layer**, the filter syntax, the error codes, the URN naming scheme, and federation. |

AI Catalog is described as a **normative v1.0** specification (note: the manifest `specVersion` literal is `"1.0"`, distinct from ARD's own v0.9 document version). It is governed by a **Technical Steering Committee comprising Google, Microsoft, Anthropic, and PulseMCP**, hosted in *"a temporary working repo maintained by the Linux Foundation"* — the **Linux Foundation AI Catalog Working Group**. Final adoption of AI Catalog pends an **A2A + MCP steering-committee vote**.

- Canonical AI Catalog repo: `github.com/Agent-Card/ai-catalog` (site `https://agent-card.github.io/ai-catalog/`).
- Canonical ARD repo (source of truth): `github.com/ards-project/ard-spec`.

> **Known cross-spec drift (flagged in the dossier).** ARD and its parent AI Catalog do not yet agree on every detail. The most consequential divergences: ARD uses the entry key **`type`** where AI Catalog uses **`mediaType`**; ARD uses the media type **`application/mcp-server+json`** where AI Catalog/the schemas use **`application/mcp-server-card+json`**; and ARD **requires/centers** the well-known URI (and mandates web ingestion of it) while AI Catalog makes it **MAY/optional**. These are tracked in AI Catalog ADRs and may be reconciled before either spec is finalized. See [Open Questions and Caveats](17-open-questions-and-caveats.md).

## Why R.V. Guha's involvement matters

ARD is co-authored by **Junjie Bu (Google)**, **R.V.Guha (Microsoft)**, and **Shaun Smith (Hugging Face)**. Guha's track record is the single strongest signal for understanding ARD's design philosophy and its credibility claim.

Guha authored — or co-authored — the lineage:

```
MCF  →  RDF  →  RSS  →  Schema.org  →  NLWeb  →  ARD
```

Each of these is the same recurring pattern: **publish structured data at your own domain so machines can consume it, with no central authority.** ARD reuses exactly that playbook for *callable capabilities* rather than for *content*:

- a domain-anchored, publish-once `/.well-known/` manifest (the [Discovery](06-discovery.md) mechanism),
- optional **Schema.org vocabulary** in descriptive fields (*"Catalog entries MAY use Schema.org vocabulary"* — directly Guha's prior standard, now reused as filterable dimensions),
- federation instead of a registry gatekeeper.

Two further points reinforce the significance:

1. **Cross-vendor coalition precedent.** Schema.org succeeded because Guha united Google, Bing, and Yahoo behind one vocabulary. ARD's multi-org backing — a coalition of design-and-support organizations including Cisco, Databricks, GitHub, GoDaddy, Google, Hugging Face, Microsoft, Nvidia, Salesforce, ServiceNow, and Snowflake — parallels that, lending credibility to the *"robots.txt / Schema.org of the agentic web"* thesis.
2. **RFC-grade rigor.** The standards-body discipline shows in ARD's choices: a **CDDL (RFC 8610)** authoritative schema, **RFC 8141** URNs for identifiers, JSON Schema (Draft 2020-12), and OpenAPI 3.1.0 — reflecting Guha's long standards background rather than an ad-hoc product spec.

## Launch and reception notes

- **Dating.** ARD is **v0.9, "Draft," Status: Proposal, dated May 28, 2026**, publicly announced **June 17, 2026**. The spec explicitly states it is *"NOT a normative standard yet."*
- **Coordinated launch coverage.** Announcement blogs were published by Google (`developers.googleblog.com`), Microsoft (`commandline.microsoft.com`), Hugging Face (`huggingface.co/blog/agentic-resource-discovery-launch`), Snowflake (`snowflake.com/.../agentic-resource-discovery-specification/`), and a GitHub changelog (`github.blog/changelog/2026-06-17-...`). Google's framing: registries are *"search engines for the agentic web."* See [Reference Implementations](14-reference-implementations.md).
- **Reference deployments at launch.** GitHub Agent Finder, Hugging Face Discover (`hf-discover`), and Cisco's AI Catalog (the AGNTCY Agent Directory) shipped as working ARD discovery services.
- **Grassroots reception is thin.** No substantial Hacker News / Reddit reaction was surfaced in the research.
- **The notable critique — Synscribe.** The one substantive public critique found argues that *"ARD starts at step 5."* The claim: ARD standardizes only the **registry/discovery step** and misses the earlier surfaces an agent actually uses to find capabilities — training-data priors, the web-search surface, environment files (e.g. `AGENTS.md`), directive docs, and scaffolder injection. Synscribe also observes that publishing an `ai-catalog.json` is becoming *"table stakes"* regardless.

## Cross-references and confirmed gaps

- The **NANDA↔ARD mapping is an explicit research gap**: the Cisco/Outshift article that would have carried the NANDA/AGNTCY comparison is a JS-rendered SPA that failed to extract (twice). What is confirmed is AGNTCY's role as an ARD reference implementation via Cisco, not a normative ARD↔NANDA crosswalk.
- The **full normative AI Catalog text** (complete field schema, the deprecated `collections` field, the complete `trustManifest`, JWS algorithm) lives in `github.com/Agent-Card/ai-catalog` and was only partially captured.

## See also

- [Overview](01-overview.md) — what ARD is and the discovery-before-invocation mental model.
- [Design Principles](03-design-principles.md) — the Artifact-Agnostic Envelope and Universal Baseline for Federation.
- [Data Model](04-data-model.md) — the `type` field, IANA media types, and the catalog entry.
- [Identity and Trust](05-identity-and-trust.md) — the `trustManifest`, ANS interplay, and the "score is relevance, not trust" rule.
- [Discovery](06-discovery.md) — the well-known URI, `Agentmap:` directive, and `robots.txt`/sitemap analogues.
- [API](07-api.md) — `POST /search` as the universal baseline that makes federation possible.
- [Federation](08-federation.md) — `auto` / `referrals` / `none` and registry-to-registry routing.
- [Reference Implementations](14-reference-implementations.md) — GitHub Agent Finder, HF Discover, Cisco/AGNTCY.
- [Open Questions and Caveats](17-open-questions-and-caveats.md) — version tracks and ARD-vs-AI-Catalog drift.
