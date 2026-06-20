---
id: reference-implementations
title: Reference Implementations & Repos
keywords:
  - reference implementations
  - repos
  - github
  - ards-project
  - ard-spec
  - agent-card
  - ai-catalog
  - connectors
  - apache-2.0
  - license
  - conformance tooling
  - conformance-test cli
  - github agent finder
  - hugging face discover
  - hf-discover
  - cisco ai catalog
  - agntcy agent directory
  - google cloud agent registry
  - sdk
  - governance
  - standardization
  - feedback
  - issue tracker
  - linux foundation
  - technical steering committee
answers:
  - What reference implementations and SDKs exist for ARD?
  - Where is the ARD specification source code hosted?
  - What license is the ARD spec released under?
  - What are the GitHub repos for ARD and AI Catalog?
  - How do I run the ARD conformance testing tool?
  - Which Agent Finder services are shipped (GitHub, Hugging Face)?
  - How do I give feedback or file issues against ARD?
  - Who governs ARD and the parent AI Catalog spec, and what is the standardization intent?
related:
  - data-model
  - api
  - connecting-assistants
  - ecosystem-positioning
  - open-questions
  - discovery
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Reference Implementations & Repos

> **Answers questions like:**
> - What reference implementations, SDKs, and tools ship with ARD, and what language/repo is each?
> - Where does the source of truth live, and under what license?
> - How do I run the official conformance testing tool?
> - Which Agent Finder products already exist (GitHub, Hugging Face, Cisco, Google)?
> - How do I give feedback or open an issue against the spec?
> - Who governs ARD and the AI Catalog base spec, and where is standardization headed?

ARD (Agentic Resource Discovery) is an open specification, **v0.9 "Draft," Status: Proposal, dated 2026-05-28** (announced 2026-06-17). It is explicitly **"NOT a normative standard yet."** This page catalogs every reference implementation, SDK, tool, and repo named in the spec and ecosystem, plus the license, the conformance tooling path, how to send feedback, and the governance/standardization intent.

## Source of Truth & Core Repos

The single source of truth is **`spec/ard.md`** in `github.com/ards-project/ard-spec`, rendered at `agenticresourcediscovery.org/spec/`. The spec is built directly on top of the **AI Catalog** base standard (`github.com/Agent-Card/ai-catalog`).

| Item | URL | Notes |
|------|-----|-------|
| Official site / rendered spec | `https://agenticresourcediscovery.org/` , `/spec/` | Human-readable spec rendering. |
| **ARD spec repo (source of truth)** | `https://github.com/ards-project/ard-spec` | Apache-2.0. Contains `spec/ard.md`, schemas in `spec/schemas/`, `adr/`, and `conformance/`. |
| **Parent AI Catalog spec** | `https://github.com/Agent-Card/ai-catalog` | Site `https://agent-card.github.io/ai-catalog/`. The base artifact-agnostic data model + trust layer that ARD extends. |
| Connectors repo | `https://github.com/ards-project/connectors` | Ships the `agentfinder` Skill/MCP connectors and the user-extensible `agent-finders.json`. |
| Issue tracker / feedback | `https://github.com/ards-project/docs/issues` | Where to file feedback (see "Feedback" below). |
| CDDL / JSON Schema / OpenAPI (raw) | `.../ards-project/ard-spec/main/spec/schemas/ard.cddl` , `ai-catalog.schema.json` , `ard.openapi.yaml` | Formal machine-readable schemas. |

> **Provenance note (draft caveat):** `ai-catalog.schema.json` self-identifies via its `$id` as `Agent-Card/agentfinder` even though it is served from `ards-project/ard-spec`. Neither repo carries git tags or releases yet.

## License

- **ARD spec repo (`ards-project/ard-spec`):** **Apache-2.0** (clean).
- **AI Catalog (`Agent-Card/ai-catalog`):** license shows as GitHub **"NOASSERTION"** (unconfirmed) — flagged inconsistency. This is the parent/base spec, governed separately (see Governance).

## Formal Schemas (Appendix D)

ARD ships three formal, machine-readable schema artifacts plus an official conformance tool. The **CDDL file is the authoritative structural definition.**

| Schema | Standard | File | Role |
|--------|----------|------|------|
| **CDDL** | RFC 8610 | `spec/schemas/ard.cddl` | The "authoritative, abstract structural syntax definition" (covers JSON + CBOR). Root `start = ai-catalog-manifest`. No RFC-2119 prose — all constraints are structural. |
| **JSON Schema** | Draft 2020-12 | `spec/schemas/ai-catalog.schema.json` | Title `AICatalogManifest`. Root `required: [specVersion, entries]`, `additionalProperties: false`; `oneOf` enforces `url` XOR `data`. |
| **OpenAPI** | 3.1.0 | `spec/schemas/ard.openapi.yaml` | `info.title: Agentic Resource Discovery Registry API`, `info.version: 0.5.0`. Defines `POST /search`, `POST /explore`, `GET /agents`; 12 component schemas; no `securitySchemes`. |

The CDDL encodes the load-bearing invariants: `specVersion: "1.0"` literal; `content-delivery = (url: tstr // data: {* tstr => any})` (the `url` XOR `data` group choice); `representativeQueries: [2*5 tstr]`; `federation` enum `auto/referrals/none`; `score: 0..100`; and the `registry-referral.type` enum `application/ai-registry` / `application/ai-registry+json`.

## Conformance Testing Tool (Appendix D.4)

The official conformance tool lives in the ARD spec repo at **`conformance/bin/conformance-test`**. It is written in **Python** and is **zero-dependency** (optional `jsonschema`). Banner: *"Agentic Resource Discovery Conformance CLI v0.5.0."* Exit code `0` = pass, `1` = fail or bad command.

### Modes

| Command | Validates |
|---------|-----------|
| `conformance-test manifest <path-or-url>` | Strict JSON Schema + semantic checks: RFC 8141 URN format, exactly-one `url`/`data`, `representativeQueries` count 2–5, `trustManifest` structure; flags the deprecated `collections` field. |
| `conformance-test registry <base-url>` | Probes `GET /agents` (404/501 OK), `POST /search` (mandatory), `POST /explore` (optional). |

A companion script `conformance/bin/run-conformance-demo` and sample inputs under `conformance/examples/` are included.

### Validating a manifest with JSON Schema directly

You can also validate an `ai-catalog.json` manifest against the JSON Schema using `ajv`:

```bash
npx ajv-cli validate -s spec/schemas/ai-catalog.schema.json -d path/to/ai-catalog.json
```

## Reference Implementations & Agent Finder Products

An **Agent Finder** is a *product* — a discovery service built on ARD — explicitly distinct from the spec itself. The named implementations span Google, Microsoft, Cisco, and Hugging Face.

| Implementation | Language / Stack | Endpoints & Repos |
|----------------|------------------|-------------------|
| **GitHub Agent Finder** | Hosted service | Service `https://agentfinder.github.com/api/v1` (search `/search`, MCP `/mcp`); org `https://github.com/agentfinder`. |
| **Hugging Face Discover** (`hf-discover`) | **Python** | Repo `https://github.com/huggingface/hf-discover`; CLI shipped in `huggingface_hub` (`hf discover search ...`); REST `https://huggingface-hf-discover.hf.space/search`, MCP `/mcp`; catalog `https://huggingface.co/.well-known/ai-catalog.json`. |
| **Cisco AI Catalog** | Deploys the **AGNTCY Agent Directory** reference implementation of ARD | `https://ai-catalog.outshift.io` (with `/.well-known/ai-catalog.json`); `https://dir.agntcy.org`. |
| **Google Cloud Agent Registry** | Hosted, in the **Gemini Enterprise Agent Platform** | Supports namespaced URNs, egress policies, and trust manifests. |

### Connector Skills & MCP servers (shipped in the connectors repo)

The `ards-project/connectors` repo ships the **`agentfinder` Skill** and **remote MCP connectors** that give assistants a native `search` tool. Connectors are **client-side only — nothing is installed automatically.** Two Agent Finders are wired by default — **GitHub Agent Finder** (`https://agentfinder.github.com/api/v1/search`, MCP `/api/v1/mcp`) and **Hugging Face Discover** (`https://huggingface-hf-discover.hf.space/search`) — and the list is user-extensible via `agent-finders.json`. The universal MCP tool name once connected is **`search`**. See [Connecting Assistants](12-connecting-assistants.md) for per-client setup (Claude, ChatGPT, GitHub Copilot, Microsoft Copilot, Gemini).

## Launch Blogs

The launch was co-announced across the backing organizations:

| Org | URL |
|-----|-----|
| Google | `developers.googleblog.com/announcing-the-agentic-resource-discovery-specification/` |
| Microsoft | `commandline.microsoft.com/agentic-resource-discovery-specification-ard/` |
| Hugging Face | `huggingface.co/blog/agentic-resource-discovery-launch` |
| Snowflake | `snowflake.com/en/blog/agentic-resource-discovery-specification/` |
| GitHub (changelog) | `github.blog/changelog/2026-06-17-...` |

## How to Give Feedback

File feedback and issues against the docs issue tracker:

- **Issue tracker:** `https://github.com/ards-project/docs/issues`

Because ARD is a draft proposal, the spec invites correction. Several known gaps and document bugs are tracked in [Open Questions & Draft Caveats](17-open-questions-and-caveats.md) (e.g., the `inline` vs canonical `data` key, the duplicate "7.3" section number, and the missing `501` entry in Appendix B). Publishing an `ai-catalog.json` makes you discoverable but does **not** guarantee indexing — *"each service decides for itself."* Publishers retain **publishing sovereignty** (no central registration).

## Authors

ARD was authored by:

- **Junjie Bu** (Google)
- **R.V.Guha** (Microsoft)
- **Shaun Smith** (Hugging Face)

R.V.Guha authored the lineage **MCF → RDF → RSS → Schema.org → NLWeb → ARD**, repeatedly building the "publish structured data at your own domain so machines can consume it" pattern; ARD reuses exactly that playbook for *callable capabilities*.

## Governance & Standardization Intent

ARD is **backed by a coalition** of (per the Contributors page) **11 "ARD Design and Support Organizations": Cisco, Databricks, GitHub, GoDaddy, Google, Hugging Face, Microsoft, Nvidia, Salesforce, ServiceNow, Snowflake.** (AWS contributors appear in the per-person list but AWS is *not* in the org block — flagged inconsistency.)

### Relationship to the parent AI Catalog spec

ARD is *"built directly on top of the ai-catalog specification,"* which provides the base artifact-agnostic data model, progressive trust layer, and verification rules.

- **AI Catalog (base):** the envelope (`/.well-known/ai-catalog.json`), root fields, core entry fields, and the per-entry `trustManifest`.
- **ARD (on top):** discovery fields (`representativeQueries`, `capabilities`), the inline `data` alternative, the mandated federated REST registry layer, filter syntax, error codes, URN naming, and federation.

AI Catalog is a **normative v1.0** spec governed by a **Technical Steering Committee (Google, Microsoft, Anthropic, PulseMCP)** and is *"a temporary working repo maintained by the Linux Foundation."* Final adoption pends an **A2A + MCP steering-committee vote**. The AI Catalog appendices (OCI / MCP Registry / Claude Plugins) and Security Considerations are **Informative/non-normative**.

### Standardization status & version tracks

The whole spec remains **v0.9 Draft / Proposal — "NOT a normative standard yet."** Three distinct version tracks coexist across the artifacts:

| Track | Version |
|-------|---------|
| Spec body | **v0.9** |
| OpenAPI / conformance CLI | **0.5.0** |
| Manifest `specVersion` | literal **"1.0"** |

Additional draft caveats: the media types `application/a2a-agent-card+json` and `application/mcp-server+json` are **not yet IANA-registered** ("de-facto community standards tracking towards formal registration"; format may change; interim guidance is to "omit strict verification"), and the §7.5 Protocol Wrapper request format is *"pending further definition."*

## See also

- [Data Model](04-data-model.md) — the `ai-catalog.json` manifest and catalog entry the conformance tool validates.
- [The ARD API](07-api.md) — the OpenAPI 3.1.0 surface the `registry` conformance mode probes.
- [Connecting Assistants](12-connecting-assistants.md) — per-client setup for the shipped connector Skills/MCP servers.
- [Ecosystem Positioning](13-ecosystem-positioning.md) — ARD vs MCP/A2A and the parent AI Catalog relationship.
- [Discovery](06-discovery.md) — Web Ingestion (REQUIRED) and the discovery mechanisms publishers use.
- [Open Questions & Draft Caveats](17-open-questions-and-caveats.md) — version tracks, license ambiguity, and document bugs.
