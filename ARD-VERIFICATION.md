# ARD Spec - Adversarial Verification Log

> Independent fact-check of 12 load-bearing claims against the live spec (https://agenticresourcediscovery.org/spec/), run as the final phase of the dossier build on 2026-06-19. Companion to ARD-EXPERT-DOSSIER.md. Verdict: all 12 CONFIRMED (2 minor typographic/nuance corrections noted).

All claims verified against the live spec, with two corrections noted. Final verdict:

VERDICT LIST (12 claims):

1. CONFIRMED â€” Version "v0.9 (Draft)", Status "Proposal", Date "May 28, 2026" all match.

2. CORRECTED â€” Authors and affiliations match (Junjie Bu/Google, R.V. Guha/Microsoft, Shaun Smith/Hugging Face), BUT the second author is rendered on the page as "R.V.Guha" (no space after the second period). Minor typographic discrepancy vs. the claim's "R.V. Guha". Names, order, and affiliations are otherwise CONFIRMED.

3. CONFIRMED â€” URN format is exactly `urn:ai:<publisher>:<namespace>:<agent-name>`, and the spec explicitly cites "IETF RFC 8141".

4. CONFIRMED â€” A catalog entry "must contain exactly one of two mutually exclusive keys": `url` (remote reference) or `data` (embedded object), never both.

5. CONFIRMED â€” `POST /search` is the required endpoint; `POST /explore` and `GET /agents` are OPTIONAL.

6. CONFIRMED â€” `federation` parameter accepts `auto`, `referrals`, `none`.

7. CONFIRMED â€” Score is "semantic relevance ranking (0-100)" and "MUST NOT be interpreted by orchestrators as a cryptographic trust, compliance, or safety rating." (Note: spec wording is "cryptographic trust, compliance, or safety rating" â€” the qualifier "cryptographic" attaches to trust.)

8. CONFIRMED (with addition) â€” `type` is an IANA Media Type. The two example media types cited in the claim (`application/mcp-server+json`, `application/a2a-agent-card+json`) are present. The spec ALSO uses `application/ai-catalog+json` and `application/ai-registry+json` â€” the claim's example list is incomplete but not wrong.

9. CORRECTED â€” The manifest is served at the path `/.well-known/ai-catalog.json`, so the filename component is `ai-catalog.json` (CONFIRMED). The parent spec is referred to as the "ai-catalog" standard (CONFIRMED). However, note the claim conflates "manifest file named ai-catalog.json" with a bare filename; on the wire it is always the well-known path, not a free-standing repo file. Substance confirmed.

10. CONFIRMED â€” Formal schemas provided as CDDL (RFC 8610), JSON Schema (Draft 2020-12), and OpenAPI 3.1.0.

11. CONFIRMED â€” Section "9. Integration Example" exists; it is an end-to-end worked example (flight booking + expense reporting workflow).

12. CONFIRMED â€” Exact discovery path string: `/.well-known/ai-catalog.json` (full form `https://{domain}/.well-known/ai-catalog.json`).

CLAIMS NOT FOUND ON PAGE: None â€” all 12 claims were locatable and verifiable.

NOTABLE OMISSIONS an expert should know:
- The `type` field uses TWO additional media types beyond the two in claim 8: `application/ai-catalog+json` and `application/ai-registry+json`. Anyone implementing the `type` enum/validation from the claims list alone would miss these.
- Author name has a likely page-level typo: "R.V.Guha" (missing space). Worth flagging since author attribution is load-bearing for a spec's credibility/citation.
- The score's non-trust caveat is specifically "cryptographic trust" â€” a subtle but load-bearing qualifier; the claim dropped "cryptographic," which slightly broadens the prohibition beyond what the spec literally states.

SOURCE: https://agenticresourcediscovery.org/spec/ (fetched live; two independent passes for verbatim confirmation).
