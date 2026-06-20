---
id: overview
title: Overview & Status
keywords:
  - ard
  - agentic resource discovery
  - overview
  - status
  - proposal
  - v0.9 draft
  - elevator pitch
  - authors
  - junjie bu
  - r.v. guha
  - shaun smith
  - linux foundation
  - ai catalog working group
  - design and support organizations
  - apache-2.0
  - discovery layer
answers:
  - What is the Agentic Resource Discovery (ARD) specification?
  - What is the status of ARD and is it a normative standard?
  - When was ARD published and announced?
  - Who authored ARD and which organizations back it?
  - What is the relationship between ARD and the Linux Foundation AI Catalog Working Group?
  - What is the one-line elevator pitch for ARD?
related:
  - problem-and-mental-model
  - design-principles
  - data-model
  - ecosystem-positioning
  - api
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Overview & Status

> **Answers questions like:**
> - What is the Agentic Resource Discovery (ARD) specification, in two or three sentences?
> - Is ARD a finished, normative standard yet?
> - When was ARD dated, and when was it publicly announced?
> - Who wrote ARD and which companies/organizations stand behind it?
> - How does ARD relate to the AI Catalog standard and the Linux Foundation working group?
> - What is the one-line elevator pitch?

## What ARD Is

ARD (Agentic Resource Discovery) is an open specification that defines how **"agentic resources"** — MCP servers, A2A agents, Skills, APIs, workflows, and other callable services — are cataloged, discovered, and searched across federated networks, so an AI client can **dynamically find the right capability for a task** instead of having it pre-installed or hardcoded.

ARD is a **discovery layer that sits *before* invocation** — it never executes anything itself. It lets a client ask one question — *"what agentic resource can help with this task?"* — and get back matching capabilities: **what each does, who provides it, where it lives, and how to reach it.**

## Status

| Attribute | Value |
|-----------|-------|
| Version | **v0.9** |
| Maturity label | **"Draft"** |
| Status | **Proposal** |
| Dated | **May 28, 2026** |
| Publicly announced | **June 17, 2026** |
| License (ARD spec repo) | **Apache-2.0** |

> The spec explicitly states it is **"NOT a normative standard yet."**

Note the **version split across artifacts** (a draft-instability flag): the spec body is **v0.9**, the OpenAPI document and conformance CLI are **0.5.0**, and the manifest field `specVersion` is the literal **`"1.0"`**. These are three distinct version tracks and should not be conflated. See [Versioning & Caveats](17-open-questions-and-caveats.md) for the full list of draft caveats and inconsistencies.

## Authors

ARD is authored by three engineers from three different organizations:

| Author | Organization |
|--------|--------------|
| Junjie Bu | Google |
| R.V.Guha | Microsoft |
| Shaun Smith | Hugging Face |

The cross-vendor authorship mirrors R.V.Guha's prior track record (Schema.org united Google, Bing, and Yahoo) and lends credibility to the "robots.txt / Schema.org of the agentic web" thesis. See [Ecosystem Positioning](13-ecosystem-positioning.md) for the significance of Guha's MCF → RDF → RSS → Schema.org → NLWeb → ARD lineage.

## Backing Organizations

Per the Contributors page, ARD is backed by a coalition of **11 "ARD Design and Support Organizations":**

- Cisco
- Databricks
- GitHub
- GoDaddy
- Google
- Hugging Face
- Microsoft
- Nvidia
- Salesforce
- ServiceNow
- Snowflake

> **Flagged inconsistency:** AWS contributors appear in the *per-person* contributor list, but **AWS is *not* in the organization block** of 11. Treat the 11-org list above as the canonical "Design and Support Organizations" set.

## Relationship to the AI Catalog Working Group / Linux Foundation

ARD is **built on top of the AI Catalog standard** produced by the **AI Catalog Working Group under the Linux Foundation**.

- **AI Catalog (base layer):** provides the artifact-agnostic data model, the envelope hosted at `/.well-known/ai-catalog.json`, the root and core entry fields, and the per-entry `trustManifest`. It is a **normative v1.0** spec governed by a **Technical Steering Committee (Google, Microsoft, Anthropic, PulseMCP)**, currently in "a temporary working repo maintained by the Linux Foundation." Final adoption pends an **A2A + MCP steering-committee vote**.
- **ARD (on top):** adds the discovery-specific fields (`representativeQueries`, `capabilities`), the inline `data` alternative, the mandated federated REST registry layer, the filter syntax, error codes, URN naming, and federation.

Canonical repos: ARD lives at `github.com/ards-project/ard-spec`; the parent AI Catalog spec lives at `github.com/Agent-Card/ai-catalog`. See [Data Model](04-data-model.md) and [Ecosystem Positioning](13-ecosystem-positioning.md) for the division of responsibilities between the two specs.

## The Elevator Pitch

> *"Just as the open web democratized information, ARD democratizes AI resource discovery."* — Google launch blog (verbatim)

The core framing throughout the launch material: *"The bottleneck is no longer invocation. It is discovery."* ARD's strongest working analogy is **search engines for agents** — registries *"crawl published catalogs, index their contents, and make them searchable."* See [Problem & Mental Model](02-problem-and-mental-model.md) for the full set of analogies and the "install/hardcode" problem ARD is designed to solve.

## See also

- [Problem & Mental Model](02-problem-and-mental-model.md)
- [Core Design Principles](03-design-principles.md)
- [Data Model](04-data-model.md)
- [The ARD API](07-api.md)
- [Ecosystem Positioning](13-ecosystem-positioning.md)
- [Versioning & Caveats](17-open-questions-and-caveats.md)
