---
id: discovery
title: Discovery
keywords:
  - discovery
  - well-known
  - ai-catalog.json
  - robots.txt
  - agentmap
  - dns service binding
  - svcb
  - txt record
  - srv record
  - sitemap
  - crawling
  - ingestion
  - web ingestion
  - registry
  - static discovery
  - dynamic discovery
  - link rel ai-catalog
answers:
  - How does an AI client discover an ARD catalog?
  - What is the well-known path for the ARD capability manifest?
  - What does the robots.txt Agentmap directive do?
  - Which DNS records advertise an ARD catalog or search endpoint?
  - How does a registry crawl and index published catalogs?
  - Which ingestion pipeline is required versus optional?
related:
  - data-model
  - api
  - federation
  - publishing
  - core-design-principles
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Discovery

> **Answers questions like:**
> - How does an AI client (or registry crawler) find an ARD capability catalog on a domain?
> - What is the exact well-known path, and what is the `robots.txt` `Agentmap:` directive?
> - What DNS records point at a static catalog versus a dynamic search endpoint?
> - What is the difference between Static Discovery and Dynamic Discovery?
> - Which ingestion pipeline must every ARD implementation support, and which are optional?
> - How does a registry act as a "search engine for the agentic web"?

## Two Operational Layers

ARD splits discovery into two layers:

- **Static Discovery** — decentralized static JSON manifests (the `ai-catalog.json` capability manifest) published under a publisher's own domain. This is the "publish once, be discovered by many" model borrowed from the open web (`robots.txt` / sitemap / `.well-known`).
- **Dynamic Discovery** — active, searchable **Agent Registries** that index static catalogs and expose dynamic search endpoints (the `POST /search` REST interface). Google's launch blog frames these registries as *"search engines for the agentic web. They crawl published catalogs, index their contents, and make them searchable."*

A registry maintains a *"shared, continuously updated index,"* so capabilities become discoverable *"the moment they are published."* Discovery happens *before* invocation; ARD never executes anything itself.

## 6.1 Discovery Mechanisms

A publisher can advertise a catalog through any of four mechanisms. A registry/crawler can find the manifest through any of them.

| # | Mechanism | Exact form |
|---|-----------|-----------|
| 1 | **Well-Known URI** | `https://{domain}/.well-known/ai-catalog.json` |
| 2 | **Agentmap Directive** (in `robots.txt`) | `Agentmap: https://example.com/catalog.json` |
| 3 | **HTML Link Tag** (in `<head>`) | `<link rel="ai-catalog" href="...">` |
| 4 | **DNS Service Binding records** | `_catalog._agents.example.com` → static manifest; `_search._agents.example.com` → dynamic Agent Registry search endpoint |

### 1. Well-Known URI

The primary, canonical mechanism. The static capability manifest is served at the well-known path:

```
https://{domain}/.well-known/ai-catalog.json
```

This is the capabilities analogue of a web `sitemap`. Web Ingestion (crawling these files) is the one **REQUIRED** ingestion pipeline (see [§6.2](#62-ingestion-pipelines)).

> **Note on the parent spec:** ARD **requires/centers** the well-known URI and mandates that registries web-ingest it; the parent AI Catalog spec makes the well-known path **MAY/optional** (AI Catalog ADR 0011) — a flagged potential conflict between the two specs.

### 2. Agentmap Directive (robots.txt)

ARD literally reuses the open-web `robots.txt` convention. A publisher adds an `Agentmap:` directive pointing at a catalog at any location (it need not be the well-known path):

```
# robots.txt
Agentmap: https://example.com/catalog.json
```

This is the direct analogue of `robots.txt`'s `Sitemap:` directive — a hint to crawlers about where the machine-readable catalog lives.

### 3. HTML Link Tag

A publisher can also embed a discovery hint in the HTML `<head>` of their pages:

```html
<head>
  <link rel="ai-catalog" href="https://example.com/.well-known/ai-catalog.json">
</head>
```

The `rel="ai-catalog"` link relation tells a page-crawling agent where the catalog is.

### 4. DNS Service Binding Records

ARD defines two DNS-based hints, one for the static manifest and one for the dynamic search endpoint:

| DNS name | Points to |
|----------|-----------|
| `_catalog._agents.example.com` | the static `ai-catalog.json` manifest |
| `_search._agents.example.com` | a dynamic Agent Registry `POST /search` endpoint |

> **Record-type ambiguity (flagged gap).** Section 6 of the spec says *"Service Binding records"* but specifies **no concrete DNS record type** — there is no SVCB/HTTPS/TXT/SRV designation and no RFC reference in the spec body. The publishing guide, however, is concrete and should be treated as current guidance:
>
> - A **`TXT`** record at `_catalog._agents.yourdomain.com` with value `"url=https://...ai-catalog.json"`.
> - An **`SRV`** record at `_search._agents.yourdomain.com` (port **443**, target host) for the dynamic `POST /search` service.
>
> Ecosystem notes cite **RFC 2782** (SRV) for the search record. Treat the publishing-guide `TXT` + `SRV` as the concrete, current mechanism; the spec body is under-specified here.

Example DNS configuration (per the publishing guide):

```
_catalog._agents.yourdomain.com.   IN TXT   "url=https://yourdomain.com/.well-known/ai-catalog.json"
_search._agents.yourdomain.com.    IN SRV   0 5 443 search.yourdomain.com.
```

DNS discovery is **optional** — used when a publisher cannot serve the well-known path.

## 6.2 Ingestion Pipelines

The registry side of discovery: how a registry crawls and indexes published catalogs to build its searchable index.

| Pipeline | Status | Detail |
|----------|--------|--------|
| **Web Ingestion** | **Required** | "Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations **MUST** support this." |
| **Additional Pipelines** | **Optional** | "Registries **MAY** support scanning **git repositories, npm registries, or OCI registries** as indicated by their configuration." |

Verbatim normative line (§6.2):

> *"Crawling `ai-catalog.json` files from discovered URIs. All ARD implementations MUST support this."*

So **Web Ingestion is the universal floor**: every conformant ARD registry must be able to crawl `ai-catalog.json` from the discovered URIs (well-known path, `Agentmap:` directive, `<link rel="ai-catalog">`, or DNS records). Scanning **git / npm / OCI** registries is an optional extension a registry **MAY** add.

### How a registry crawls and indexes (the pipeline)

1. **Discover URIs** — find candidate catalog locations via the four mechanisms in [§6.1](#61-discovery-mechanisms): the well-known URI, the `robots.txt` `Agentmap:` directive, the HTML `<link rel="ai-catalog">` tag, or the `_catalog._agents.*` / `_search._agents.*` DNS records.
2. **Fetch the manifest** — retrieve `ai-catalog.json`. (Publishers are expected to serve it over **HTTPS** with `Content-Type: application/json` and **`Access-Control-Allow-Origin: *`**, which is *"crucial for crawlers."*)
3. **Parse entries** — read the manifest's `entries[]` (each a Catalog Entry Object with `identifier`, `displayName`, `type`, and exactly one of `url`/`data`). A `data` object may itself recursively be a full nested manifest.
4. **Verify the publisher binding** — extract the FQDN from the URN `<publisher>` segment and cross-reference it with `trustManifest.identity`. A registry **MUST** verify that a manifest is actually hosted on — or cryptographically bound (via `did:web`/SPIFFE) to — the domain it claims, *"so a manifest on `untrusted.com` cannot pose as `urn:ai:google.com:...`."* Without a valid cryptographic attestation issued by that domain, the capability is rejected.
5. **Index for search** — build the searchable index. The `representativeQueries` (2–5 sample NL queries per entry) are used to build **semantic vector embeddings** for search ranking; `capabilities[]`, `tags[]`, and `type` enable fast database-level filtering without a full artifact lookup.
6. **Continuously update** — the index is a *"shared, continuously updated index,"* re-crawled so new capabilities surface as soon as they are published.

Indexing is not guaranteed by publishing: *"each service decides for itself."* Publishing makes you **discoverable**, not automatically **indexed**, and publishers retain **publishing sovereignty** — there is no central registration authority.

## Static vs Dynamic in the End-to-End Flow

The publish → discover step in a full ARD interaction:

- **Publish (static):** a publisher hosts `ai-catalog.json` at `https://acme.com/.well-known/ai-catalog.json` containing an entry such as `urn:ai:acme.com:travel:concierge` (type `application/a2a-agent-card+json`, a `url` to the agent card, `representativeQueries`, and an optional `trustManifest`).
- **Discover (dynamic):** a registry crawls that well-known URL via **Web Ingestion (REQUIRED)** — and the same catalog is also reachable via the `robots.txt` `Agentmap:` directive, the `<link rel="ai-catalog">` tag, or DNS `_catalog._agents.acme.com`.
- **Search:** the client then issues `POST /search` against the registry's dynamic endpoint (advertised at `_search._agents.*`). See [API](07-api.md).

## Enterprise vs Open-Web Corpora

Discovery can operate over a corpus that is **wide open** (the public web) or **tightly curated** (enterprise-approved) — *"anything in between."* Enterprises are expected to prefer the curated case: inside enterprises, collection is often via an internal registry, a curated inventory, or a vendor feed rather than open crawling. The same `ai-catalog.json` envelope and the same four discovery mechanisms apply in either case.

## Relationship to robots.txt / sitemaps

ARD deliberately borrows the open web's publish-once-discover-by-many model:

- It **reuses `robots.txt`** via the `Agentmap:` directive (analogous to `Sitemap:`).
- The `/.well-known/ai-catalog.json` manifest is the **capabilities analogue of a sitemap**.
- Domain-anchored URNs leverage **DNS's global uniqueness** for identity (see [Data Model](04-data-model.md) and [Identity & Trust](05-identity-and-trust.md)).

The closest conceptual sibling is **`llms.txt`** (also a structured file published under your domain) — but ARD is for **callable capabilities**, not content.

## See also

- [Data Model](04-data-model.md) — the `ai-catalog.json` manifest and Catalog Entry Object that discovery crawls and indexes.
- [API](07-api.md) — the `POST /search` dynamic search interface that registries expose after indexing.
- [Federation](08-federation.md) — how registries draw on each other (`auto` / `referrals` / `none`) once they have indexed catalogs.
- [Publishing & Clients](11-publishing-and-clients.md) — the publisher three-step (manifest, hosting, DNS) and the concrete TXT/SRV records.
- [Core Design Principles](03-design-principles.md) — Search-First Discovery and the Universal Baseline for Federation.
