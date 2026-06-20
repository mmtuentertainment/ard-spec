---
id: problem-and-mental-model
title: The Problem & Mental Model
keywords:
  - install problem
  - hardcode problem
  - mobile app store paradigm
  - bottleneck is discovery
  - discovery not invocation
  - context window
  - context-window scaling
  - search-first discovery
  - build time
  - run time
  - open corpus
  - curated corpus
  - search engines for agents
  - robots.txt
  - sitemap
  - well-known
  - dns identity
  - agentmap
  - top-k schemas
answers:
  - Why does ARD exist? What problem is it solving?
  - What is the "install/hardcode" or "mobile app store" problem?
  - Why is discovery, not invocation, the bottleneck for AI agents?
  - How does ARD avoid blowing up the LLM context window with tool descriptions?
  - What does "search-first discovery" mean, and when does discovery happen (build time vs run time)?
  - What are the best analogies for understanding ARD (search engines for agents, robots.txt/sitemap, DNS)?
related:
  - executive-summary
  - design-principles
  - discovery
  - the-ard-api
  - ecosystem-positioning
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# The Problem & Mental Model

> **Answers questions like:**
> - Why does ARD exist, and what problem is it actually solving?
> - What is the "install/hardcode" (a.k.a. "mobile app store") problem?
> - Why does ARD claim the bottleneck is *discovery*, not *invocation*?
> - How does moving selection out of the LLM avoid the context-window scaling wall?
> - What does "search-first discovery" mean, and when does it happen — build time or run time?
> - What are the cleanest analogies for ARD — search engines for agents, robots.txt/sitemap/.well-known, or DNS?

ARD (Agentic Resource Discovery) is a **discovery layer that sits *before* invocation** — it never executes anything itself. Before you can understand the data model or the API, it helps to understand the three problems ARD was designed to dissolve and the mental models its designers use to explain it. This page covers the motivating problems (install/hardcode, the discovery bottleneck, context-window scaling), the "search-first discovery" model (build-time vs run-time, open vs curated corpus), and the analogies that make the design click.

## The "install / hardcode" problem (the mobile-app-store paradigm)

The prevailing model for connecting AI agents to tools requires users or developers to explicitly **"install"** or **hardcode** each agent before it can be used. The dossier names this the **"mobile app store paradigm"**: you go to a store, you install an app, and only then can the app do anything for you.

That manual-wiring loop looks like this:

1. **Find** a candidate tool/agent.
2. **Judge** its usefulness and trustworthiness.
3. **Connect** it (install, configure, wire credentials).
4. **Keep it current** as it changes.

This works fine for a handful of tools. It **breaks** when "every product, team, vendor, and org publishes its own" agentic resource. The number of callable capabilities is exploding, and a paradigm that depends on a human pre-selecting and pre-installing each one cannot keep up. ARD's first design principle, **Search-First Discovery**, exists specifically to reject this paradigm (see [Design Principles](03-design-principles.md)).

## "The bottleneck is no longer invocation. It is discovery."

The single sentence that frames the entire spec, quoted verbatim from the project site:

> **"The bottleneck is no longer invocation. It is discovery."**

The argument: protocols for *invoking* a capability are now mature and plentiful — MCP (JSON-RPC), A2A (agent cards), plain OpenAPI/REST, Skills, and so on. Once you know *which* resource you want and *where* it lives, calling it is a solved problem. What is **not** solved is the step before that: out of a vast, constantly growing, federated universe of capabilities, *finding the right one for the task at hand.*

ARD therefore deliberately scopes itself to that step and only that step. It is a discovery protocol — an **"envelope"** — and explicitly **not an execution mechanism** (see [Ecosystem Positioning](13-ecosystem-positioning.md)). The elevator pitch (verbatim, Google) captures the democratizing intent:

> **"Just as the open web democratized information, ARD democratizes AI resource discovery."**

ARD lets a client ask one question — *"what agentic resource can help with this task?"* — and get back matching capabilities: what each does, who provides it, where it lives, and how to reach it.

## The context-window scaling problem

The second motivating problem is technical and concrete. Most LLMs select tools today by **injecting *all* tool descriptions into the context window** and letting the model pick. The spec's verdict on this approach is blunt: it **"does not scale."**

Every tool you make available costs context-window tokens *whether or not it gets used*. With a handful of tools this is tolerable; at the scale ARD targets — **"thousands or millions of capabilities"** — it is impossible.

ARD's fix is to **move the selection problem *outside* the LLM** into a dedicated search service. There, the registry can leverage far richer signals than a bare description — representative queries, publisher identity, compliance metadata, usage patterns — using **information-retrieval techniques**, all **without consuming context-window tokens**.

| Dimension | Inject-everything (status quo) | ARD search-service model |
|-----------|-------------------------------|--------------------------|
| Where selection happens | Inside the LLM context window | Outside, in a dedicated search registry |
| What's loaded into context | *All* tool/agent descriptions | Only the top ~2–3 relevant schemas |
| Signals usable for ranking | Just the text descriptions | Representative queries, publisher identity, compliance metadata, usage patterns |
| Scaling ceiling | A handful of tools | "Thousands or millions of capabilities" |
| Token cost | Grows with every available tool | Roughly fixed (only the winners are loaded) |

The FAQ states the payoff directly: a search returns only the **top ~2–3 relevant schemas**, shrinking the context from thousands of candidates down to a handful. This is why ARD pairs naturally with the rule that a client should **"load only the selected resource's schema into context"** after discovery.

This corresponds to design principle **Scalability Beyond Context Windows** (see [Design Principles](03-design-principles.md)).

## Search-first discovery

ARD inverts the install-first model into a **search-first** one: capabilities are discovered **dynamically through search the moment they are published**, rather than pre-installed. Registries maintain a **"shared, continuously updated index"** so that newly published resources become discoverable immediately, with no manual install step and no central gatekeeper approving each entry.

### Build time vs run time

Search-first discovery can happen at two distinct moments:

| When | What it means | Example |
|------|---------------|---------|
| **Build time** | Wiring tools into an agent ahead of execution | A developer assembling an agent searches for and binds the capabilities it will need |
| **Run time** | Looking a capability up *mid-task*, on demand | An orchestrator, partway through a task, queries a registry for a capability it discovers it needs |

The same `POST /search` interface serves both moments (see [The ARD API](07-api.md)).

### Open corpus vs curated corpus

Discovery also runs over a spectrum of corpora:

| Corpus | Description | Typical user |
|--------|-------------|--------------|
| **Wide open** | The public web — anyone can publish, registries crawl freely | Public agent finders, the open agentic web |
| **Tightly curated** | An enterprise-approved inventory of vetted resources | Enterprises (the expected default for them) |
| **Anything in between** | A blend — e.g. curated core plus selective external referrals | Mixed deployments |

The spec explicitly says discovery spans from wide open to tightly curated and **"anything in between."** **Enterprises are expected to prefer the curated case** — collection inside an enterprise is often via an internal registry, a curated inventory, or a vendor feed rather than open crawling. Crucially, *publishing makes you discoverable but does not guarantee indexing* — "each service decides for itself," which is exactly how curation is enforced.

This corresponds to design principle **Search-First Discovery** (see [Design Principles](03-design-principles.md)) and is operationalized by the discovery mechanisms and ingestion pipelines (see [Discovery](06-discovery.md)).

## The best analogies

The dossier flags that ARD's *conceptual* spec pages do **not** state these analogies explicitly — they are drawn from the launch blogs and from the design itself. They are nonetheless the clearest mental models on offer.

### 1. Search engines for agents (the strongest analogy)

The dossier identifies this as the **strongest** analogy. Google's launch blog describes ARD registries as:

> **"search engines for the agentic web. They crawl published catalogs, index their contents, and make them searchable."**

The mapping is direct: a *publisher* hosts a manifest the way a website hosts pages; a *registry* crawls and indexes those manifests the way a search engine crawls and indexes web pages; a *client* issues a natural-language query and gets back ranked, scored results. The search `score` (0–100) is a **semantic relevance ranking** — exactly like a search-engine relevance score, and explicitly **MUST NOT** be read as a trust, compliance, or safety rating (see [Identity & Trust](05-identity-and-trust.md)).

### 2. robots.txt / sitemap / `.well-known` (publish-once, discover-by-many)

ARD reuses the **publish-once-discover-by-many** model of the open web. This is not just a loose metaphor — ARD literally reuses the same web plumbing:

- It defines a **`robots.txt` `Agentmap:` directive** pointing at a catalog, e.g.:

  ```
  Agentmap: https://example.com/catalog.json
  ```

- It serves its capability manifest at a **`/.well-known/` path** — the canonical capability manifest lives at `https://{domain}/.well-known/ai-catalog.json`.

In this analogy, **`/.well-known/ai-catalog.json` is the capabilities analogue of a sitemap**, and the `Agentmap:` directive plays the role `robots.txt` directives play for crawlers (see [Discovery](06-discovery.md) for all four discovery mechanisms).

### 3. DNS — for identity and uniqueness

The DNS analogy applies specifically to **identity / uniqueness**, *not* to discovery routing. ARD identifiers are **domain-anchored URNs** of the form:

```
urn:ai:<publisher>:<namespace>:<agent-name>
```

where `<publisher>` is a verifiable fully-qualified domain name (FQDN). By anchoring the identifier in a domain, ARD **leverages DNS's global uniqueness** — domain-anchored URNs guarantee that identifiers never collide when catalogs are merged across registries, "eliminating collision risk" without needing a centralized naming committee. DNS already solved global uniqueness; ARD borrows that property for agent identity (see [Data Model](04-data-model.md) for the full URN rationale).

### Analogy summary

| Analogy | What it maps to in ARD | Strength / scope |
|---------|------------------------|------------------|
| **Search engines for agents** | Registries crawl, index, and rank published catalogs; clients query in natural language | Strongest, end-to-end |
| **robots.txt / sitemap / `.well-known`** | Publish-once-discover-by-many; literally reuses `Agentmap:` + `/.well-known/ai-catalog.json` | Publishing & discovery model |
| **DNS** | Global uniqueness of domain-anchored URN identifiers | Identity / uniqueness only |

## How the pieces fit together (mental model)

Putting it all together, the ARD worldview is:

1. **Publishers** host a static manifest (`/.well-known/ai-catalog.json`) describing their callable resources — like putting up a sitemap.
2. **Registries** ("search engines for agents") crawl and index those manifests into a continuously updated, searchable index.
3. **Clients** turn a task into a natural-language search and get back ranked, scored matches — instead of pre-installing and hardcoding tools.
4. **Selection happens outside the LLM**, so the context window stays small no matter how many capabilities exist.
5. **Identity is domain-anchored** (DNS-style uniqueness), and **trust is decoupled** from relevance — the `score` ranks relevance, never safety.

That is the whole pitch: *replace install-first wiring with search-first discovery, move selection out of the context window, and reuse the open web's publish-and-crawl machinery to do it.*

## See also

- [Executive Summary](01-overview.md) — what ARD is, status, authors, and backing coalition.
- [Design Principles](03-design-principles.md) — the six principles, including Search-First Discovery and Scalability Beyond Context Windows.
- [Discovery](06-discovery.md) — the four discovery mechanisms (well-known URI, Agentmap, link tag, DNS) and ingestion pipelines.
- [The ARD API](07-api.md) — `POST /search` and the relevance `score`.
- [Data Model](04-data-model.md) — the domain-anchored URN identifier format and rationale.
- [Ecosystem Positioning](13-ecosystem-positioning.md) — ARD as a discovery "envelope," not an execution mechanism.
