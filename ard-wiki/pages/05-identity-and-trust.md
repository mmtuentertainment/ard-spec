---
id: identity-and-trust
title: Identity & Trust
keywords:
  - trustmanifest
  - trust manifest
  - attestation
  - provenance
  - provenance link
  - identity
  - spiffe
  - did
  - did:web
  - jws
  - detached jws
  - signature
  - rfc 7515
  - rfc 8785
  - jcs
  - soc2
  - hipaa
  - gdpr
  - workload identity
  - score is relevance not trust
  - zero-trust verification
  - cryptographic trust
  - compliance rating
  - safety rating
  - verification flow
answers:
  - What fields does the ARD Trust Manifest Object contain?
  - What is the Attestation Object and what does it hold?
  - What is a Provenance Link Object?
  - How are SPIFFE IDs, DIDs, and HTTPS FQDN URIs used as identity in ARD?
  - What does the detached JWS signature sign, and which RFCs govern it?
  - Why must the search score NOT be read as a trust, compliance, or safety rating?
  - How does a client verify trust before invoking a discovered resource?
related:
  - data-model
  - api-search-explore-list
  - urn-identifiers
  - principles-and-mental-model
  - ecosystem-positioning
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Identity & Trust

> **Answers questions like:**
> - What fields does the ARD `trustManifest` object contain, and which are required?
> - What is an Attestation Object versus a Provenance Link Object?
> - How are SPIFFE IDs, DIDs (`did:web`), and HTTPS FQDN URIs used as the cryptographic identity, and what does the detached JWS actually sign?
> - Why does the spec insist that the search `score` MUST NOT be interpreted as a trust, compliance, or safety rating?
> - What is the end-to-end client trust-verification flow before a discovered resource is invoked?

## Overview

In ARD, identity binding, attestations, provenance, and signatures are consolidated into a single **optional** object: the **`trustManifest`** (defined in the parent `ai-catalog` specification). Placing all of this in one optional sub-object keeps the core catalog entry lightweight while providing an enterprise-compliance hook that is, in the spec's words, "entirely separate from the artifact's native operational metadata."

A `trustManifest` can appear in two places:

- On a **Catalog Entry Object** (the optional `trustManifest` field — see [Data Model](04-data-model.md)), describing the trust posture of an individual agentic resource.
- On a **Host Info Object** (the optional `trustManifest` field), describing trust metadata for the operator of the catalog itself.

Trust in ARD is deliberately **decoupled from discovery**. The discovery identifier (the `urn:ai:` URN) is a *searchable handle*; the `trustManifest.identity` is the *security principal*. They are different strings, but the spec mandates that the cryptographic trust domain inside the identity align with the authority domain embedded in the URN namespace (see [URN Identifiers](04-data-model.md)).

> Normative deferral: "For full verification procedures (signature checking, key resolution), refer to the core ai-catalog specification." ARD §5 defines the *structure* of the trust objects; the JWS algorithm, canonicalization, hash algorithm, and key-resolution rules are deferred to the parent `ai-catalog` spec (a documented gap in ARD itself).

## Trust Manifest Object

The lead-in describes the object as "Verifiable identity and trust metadata."

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `identity` | String | **Required** | "Globally unique cryptographic workload identifier (e.g., a SPIFFE ID, DID, or HTTPS FQDN URI). Decoupled from the entry's discovery identifier. The cryptographic trust domain inside this identity **MUST align** with the authority domain root embedded in the discovery identifier namespace." |
| `identityType` | String | Optional | "Type hint... (e.g., `did`, `spiffe`, `https`)." CDDL / JSON Schema enum: `spiffe` / `did` / `https` / `other`. |
| `attestations` | Array | Optional | "List of Attestation objects providing verifiable claims." |
| `provenance` | Array | Optional | "List of Provenance Link objects recording lineage." |
| `signature` | String | Optional | "Detached JWS signature computed over the Trust Manifest content." |

### Normative rule on `identity`

The single most important normative line in this object is the domain-alignment requirement:

> **§5.1 (MUST):** "The cryptographic trust domain inside this identity MUST align with the authority domain root embedded in the discovery identifier namespace."

This is what makes ARD's trust model **zero-trust without a central naming committee**. A manifest cannot lie about who it represents: a registry extracts the `<publisher>` FQDN from the URN, then requires that the `trustManifest.identity` (e.g., a `did:web` or SPIFFE ID) be bound to that same domain. The FAQ states the rule plainly:

> **FAQ (MUST):** "A registry MUST verify that a manifest is actually hosted on — or cryptographically bound (via `did:web`/SPIFFE) to — the domain it claims, so a manifest on `untrusted.com` cannot pose as `urn:ai:google.com:...`."

### The `trustSchema` sub-object (from the parent spec)

The JSON Schema also defines an optional `trustSchema` sub-object, which is richer in the parent AI Catalog specification:

| Field | Required? | Notes |
|-------|-----------|-------|
| `identifier` | Required | Identifier of the trust schema in use. |
| `version` | Required | Version of the trust schema. |
| `governanceUri` | Optional | URI to the governing policy/document. |
| `verificationMethods` | Optional | Array of methods, e.g. `['did','x509','dns-01']`. |

## Attestation Object

An Attestation is a verifiable compliance claim (for example a SOC 2 Type 2 report, a HIPAA audit, or GDPR documentation) referenced by URI and optionally hashed for integrity.

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `type` | String | **Required** | "Attestation type (e.g., `SOC2-Type2`, `HIPAA-Audit`)." |
| `uri` | String | **Required** | "Location of the attestation document." |
| `mediaType` | String | Required (in CDDL / JSON Schema; absent from the §5.2 prose table) | "Format of the attestation document (e.g. `application/pdf`)." |
| `digest` | String | Optional | "Cryptographic hash for integrity verification" (sha256 per JSON Schema). |

> Source caveat: `mediaType` is marked required in the machine-readable CDDL/JSON Schema but is missing from the §5.2 prose table — a documented inconsistency. Treat the schema as authoritative.

Attestations are also **filterable** in the Search API. A client can require an attestation directly in a query filter using a dot-separated path (see [Search, Explore, and List](07-api.md)):

```json
{
  "query": {
    "text": "find me a healthcare records agent",
    "filter": {
      "type": ["application/a2a-agent-card+json"],
      "trustManifest.attestations.type": ["SOC2-Type2"]
    }
  }
}
```

## Provenance Link Object

A Provenance Link records the lineage of an artifact — where it was derived, published, or copied from. This lets a verifier trace an artifact back through its supply chain.

| Field | Type | Required | Description (verbatim) |
|-------|------|----------|------------------------|
| `relation` | String | **Required** | "Relationship type." CDDL / JSON Schema enum: `derivedFrom` / `publishedFrom` / `copiedFrom`. |
| `sourceId` | String | **Required** | "Identifier of the source artifact or data." |
| `sourceDigest` | String | Optional | "Digest of the source for verification." |

The three permitted `relation` values are a **closed enum**:

| Value | Meaning |
|-------|---------|
| `derivedFrom` | This artifact was derived/transformed from the source. |
| `publishedFrom` | This artifact was published from the source. |
| `copiedFrom` | This artifact was copied from the source. |

## Identity Principals: SPIFFE, DIDs, and HTTPS FQDN URIs

The `identity` field accepts **an open list** (not a closed enum) of cryptographic workload identifiers. The optional `identityType` hint signals which kind is in use, and is itself constrained to the enum `spiffe` / `did` / `https` / `other`.

| `identityType` | Example `identity` value | What it anchors to |
|----------------|--------------------------|--------------------|
| `spiffe` | `spiffe://acme.com/agent/assistant` | SPIFFE/SPIRE workload identity; trust domain `acme.com`. |
| `did` | `did:web:acme.com` | Decentralized Identifier resolved via the domain's well-known DID document. |
| `https` | `https://acme.com` | HTTPS FQDN URI bound to the domain's TLS identity. |
| `other` | (implementation-defined) | Escape hatch for identity types not enumerated. |

In every case the trust domain embedded in the identity (`acme.com` in all examples above) **must align** with the `<publisher>` FQDN in the entry's URN — that alignment is the load-bearing security check.

## What Is Signed: the Detached JWS

The optional `signature` field carries a **detached JWS computed over the Trust Manifest content**. "Detached" means the signed payload (the manifest body) is not embedded inside the JWS compact serialization — the JWS carries only the protected header and the signature, and the verifier supplies the payload (the manifest itself) separately.

The parent AI Catalog specification pins down the exact construction that ARD §5 leaves abstract:

- **Detached JWS** per **RFC 7515** (JSON Web Signature).
- Computed over the **JCS-canonicalized** manifest per **RFC 8785** (JSON Canonicalization Scheme).
- The canonicalization **excludes the `signature` field itself** (you cannot sign a value that includes its own signature).

> Deferred to the parent spec (gap in ARD): ARD §5 does **not** specify the JWS algorithm (`alg`), the canonicalization method, the hash algorithm, or the key-resolution mechanism. All of these are deferred to the `ai-catalog` specification. An implementer must read both documents.

```text
Detached JWS construction (per parent ai-catalog spec):
  payload   = JCS-canonicalize( trustManifest WITHOUT "signature" )   # RFC 8785
  signature = JWS( payload )                                          # RFC 7515, detached
  trustManifest.signature = <detached JWS compact serialization>
```

## The Client Trust-Verification Flow

Trust evaluation is the **client's** responsibility (with curation handled by the **registry**). The build-a-client guide describes a four-step verification flow that a client SHOULD run *before* invoking any discovered resource:

1. **Extract the FQDN from the URN.** Parse the `<publisher>` segment out of `urn:ai:<publisher>:<namespace>:<agent-name>`.
2. **Confirm domain binding.** Fetch the manifest and confirm that `trustManifest.identity` (a SPIFFE ID or `did:web`) is cryptographically bound to that domain.
3. **Audit attestations.** Inspect the `attestations` array (e.g. SOC 2, HIPAA, GDPR), fetching the documents at their `uri` and checking the optional `digest`.
4. **Validate the detached JWS.** Verify the `signature` over the canonicalized manifest.

```text
Discovery result ──▶ urn:ai:acme.com:travel:concierge
        │
        ├─(1)─ extract FQDN ──────────────▶ acme.com
        ├─(2)─ verify trustManifest.identity bound to acme.com  (did:web / SPIFFE)
        ├─(3)─ audit trustManifest.attestations[]  (SOC2 / HIPAA / GDPR, check digest)
        └─(4)─ validate detached JWS signature  (RFC 7515 over RFC 8785 payload)
                        │
                        ▼
            only then: fetch url / read data and invoke
```

This flow appears both in the build-a-client guide and as one of the client's five core responsibilities: (1) hold a configured allow-list of discovery endpoints; (2) turn the task into a search; (3) rank / optionally federate; (4) **verify trust before using anything**; (5) connect over the native mechanism.

## The Critical Rule: Score Is Relevance, NOT Trust

The most-cited normative line in the entire specification governs the relationship between the search `score` and trust. The `score` returned on each search result is a **semantic relevance ranking (0–100)** computed by the search registry — and it is explicitly forbidden to read it as any kind of security signal.

> **§7.2 (MUST NOT):** "The `score` parameter denotes **semantic relevance ranking** (0-100) computed by the search registry... It is strictly an informational relevance metric and **MUST NOT** be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating. Trust evaluation is fully decoupled and handled independently via the verification procedures in the trustManifest layer."

The same prohibition extends to the Explore endpoint's facet cutoff:

> **§7.3 (MUST NOT):** facet cutoff / score "MUST NOT be interpreted as a trust, compliance, or safety judgment."

And the FAQ underscores the design intent:

> **FAQ:** "Safety is not computable by a discovery protocol."

### Why this separation exists

- A **relevance score** answers *"how well does this resource match the query text?"* It is computed from dense vector embeddings over the entry's `representativeQueries` and description.
- **Trust** answers *"is this resource who it claims to be, and does it meet my compliance bar?"* That is answered only by the `trustManifest` verification flow above.

Conflating the two would be a security anti-pattern: a highly *relevant* result from an *unverified* publisher must still fail trust verification before use. ARD enforces the split by (a) keeping `score` purely informational and (b) making trust the registry's curation decision and the client's verification decision — never an output of the ranking algorithm.

| Concept | Where it lives | Range / form | What it means | What it is NOT |
|---------|----------------|--------------|---------------|----------------|
| `score` | Search result item | Integer 0–100 | Semantic relevance to the query | NOT trust, compliance, or safety |
| `trustManifest.identity` | Catalog entry / host | SPIFFE / DID / HTTPS URI | Cryptographic principal, domain-bound | NOT a ranking input |
| `attestations` | `trustManifest` | URI + type (+ digest) | Verifiable compliance claims | NOT auto-validated by the registry |
| `signature` | `trustManifest` | Detached JWS | Integrity of the manifest | NOT a relevance signal |

## See also

- [Data Model](04-data-model.md) — the Catalog Entry Object and Host Info Object that carry the optional `trustManifest`.
- [Search, Explore, and List API](07-api.md) — where the `score` field is defined and the MUST NOT rule is stated.
- [URN Identifiers](04-data-model.md) — the domain-anchored `urn:ai:` format whose `<publisher>` FQDN the `trustManifest.identity` must align with.
- [Principles & Mental Model](03-design-principles.md) — separation of concerns and delegated authentication.
- [Ecosystem Positioning](13-ecosystem-positioning.md) — relationship to ANS (Agent Name Service) and the parent `ai-catalog` spec.
