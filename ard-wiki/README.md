# ARD Wiki — Agentic Resource Discovery Knowledge Base

A structured, query-oriented knowledge base for the **Agentic Resource Discovery (ARD)** specification, built for both humans and AI agents.

## What this is

This wiki distills the ARD specification into 17 focused, cross-linked pages covering everything from the problem statement and design principles through the data model, API, federation, trust, and the formal schemas. It is designed so an agent can answer almost any ARD question by loading one machine index and then reading exactly one page.

## Provenance

Every page is built from the verified **`ARD-EXPERT-DOSSIER.md`** (one directory up from this wiki). The dossier was fact-checked, and **all 12 load-bearing claims were confirmed**, including the corrections folded into the source:

- There are exactly **four** canonical ARD IANA media types.
- The score caveat carries the word **"cryptographic"** ("MUST NOT be interpreted ... as a cryptographic trust, compliance, or safety rating").
- The author is rendered **"R.V.Guha"** (no space).

Where the dossier flags an inconsistency, ambiguity, or gap in the underlying v0.9 draft, the wiki preserves that flag rather than smoothing it over.

## File map

| Path | What it is |
|------|------------|
| `pages/` | The 17 content pages (`01-overview.md` … `17-open-questions-and-caveats.md`). |
| `INDEX.json` | A query-oriented **machine index** for agents: one object per page with `id`, `file`, `title`, `summary`, `keywords`, `answers`, `anchors`, and `related`. |
| `.well-known/ai-catalog.json` | A self-describing **dogfood** ARD manifest that publishes this wiki as an ARD-discoverable resource (see below). |
| `README.md` | This file. |

## How an agent should use this KB

1. **Load `INDEX.json`.** It is small and lists all pages with their keywords and the natural-language questions each page answers.
2. **Match your task to a page** by scanning each page's `keywords` and `answers` arrays for the closest fit (use `related` to hop between adjacent topics).
3. **Read only that page** from `pages/`. Each page is self-contained and ends with a "See also" section linking related pages. Use the `anchors` list in the index to jump to the right section within a long page.

This keeps context usage minimal: load one index, read one page, answer.

## The dogfood `ai-catalog.json`

`.well-known/ai-catalog.json` is a working example of ARD eating its own dog food: it is a **schema-faithful ARD capability manifest** (top-level `specVersion: "1.0"`, a `host` object, and an `entries` array of Catalog Entry Objects) that publishes this very wiki as an ARD-discoverable resource.

- Each wiki page is one catalog entry, identified by a domain-anchored URN in the `urn:ai:agenticresourcediscovery:ard-wiki:<slug>` format, referenced by relative `url` (strict value-or-reference: exactly one of `url` XOR `data`).
- A final **illustrative** entry shows how a *real* agentic resource — an MCP server — would be cataloged, using the canonical `application/mcp-server+json` media type, so the file doubles as a worked `ai-catalog.json` example.
- The `host._note` field explains the dogfood intent inline.

(Note: the documentation pages use `text/markdown` for their `type`, which is pragmatic and **not** one of the four canonical ARD IANA media types. The MCP-server entry uses a canonical type. See the manifest's `_note` for details.)

## Spec status caveat

ARD is a **v0.9 Draft / Proposal** (dated 2026-05-28, announced 2026-06-17). It is **NOT a normative standard yet**. The media types are not yet IANA-registered, version numbers differ across artifacts, and several areas are explicitly draft, informative, optional, or pending. Treat everything here as documentation of a moving proposal, not a ratified standard. See `pages/17-open-questions-and-caveats.md` for the full list of caveats.

## Page directory

| # | Page | File |
|---|------|------|
| 01 | Overview & Status | [pages/01-overview.md](pages/01-overview.md) |
| 02 | The Problem & Mental Model | [pages/02-problem-and-mental-model.md](pages/02-problem-and-mental-model.md) |
| 03 | Core Design Principles | [pages/03-design-principles.md](pages/03-design-principles.md) |
| 04 | Data Model | [pages/04-data-model.md](pages/04-data-model.md) |
| 05 | Identity & Trust | [pages/05-identity-and-trust.md](pages/05-identity-and-trust.md) |
| 06 | Discovery | [pages/06-discovery.md](pages/06-discovery.md) |
| 07 | The ARD API | [pages/07-api.md](pages/07-api.md) |
| 08 | Federation | [pages/08-federation.md](pages/08-federation.md) |
| 09 | Integration Example | [pages/09-integration-example.md](pages/09-integration-example.md) |
| 10 | Appendices & Formal Schemas | [pages/10-appendices-and-schemas.md](pages/10-appendices-and-schemas.md) |
| 11 | Publishing & Building Clients | [pages/11-publishing-and-clients.md](pages/11-publishing-and-clients.md) |
| 12 | Connecting Assistants | [pages/12-connecting-assistants.md](pages/12-connecting-assistants.md) |
| 13 | Ecosystem Positioning | [pages/13-ecosystem-positioning.md](pages/13-ecosystem-positioning.md) |
| 14 | Reference Implementations & Repos | [pages/14-reference-implementations.md](pages/14-reference-implementations.md) |
| 15 | Glossary | [pages/15-glossary.md](pages/15-glossary.md) |
| 16 | Quotable Normative Statements | [pages/16-normative-statements.md](pages/16-normative-statements.md) |
| 17 | Open Questions & Draft Caveats | [pages/17-open-questions-and-caveats.md](pages/17-open-questions-and-caveats.md) |
