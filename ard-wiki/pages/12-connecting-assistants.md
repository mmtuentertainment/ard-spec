---
id: connecting-assistants
title: Connecting Assistants
keywords:
  - connecting assistants
  - claude
  - chatgpt
  - github copilot
  - microsoft copilot
  - gemini
  - mcp connector
  - remote mcp
  - agentfinder
  - agent finder
  - skill
  - mcp-remote
  - claude_desktop_config.json
  - mcp.json
  - settings.json
  - copilot studio
  - gemini cli
  - gem
  - agent-finders.json
  - search tool
  - github agent finder
  - hugging face discover
answers:
  - How do I connect Claude to ARD-discovered resources?
  - How do I add the Agent Finder MCP connector to ChatGPT, Copilot, or Gemini?
  - What MCP server URL do I use for the GitHub Agent Finder?
  - What is the difference between the agentfinder Skill and the MCP connector?
  - What config files and snippets wire each assistant to an ARD discovery service?
  - Are ARD agents installed automatically when an assistant finds them?
related:
  - the-ard-api
  - discovery
  - reference-implementations
  - publishing-and-clients
  - ecosystem-positioning
source: ARD-EXPERT-DOSSIER.md
spec_version: "v0.9 (Draft) 2026-05-28"
---

# Connecting Assistants

> **Answers questions like:**
> - How does an end user connect Claude, ChatGPT, GitHub Copilot, Microsoft Copilot, or Gemini to ARD-discovered resources?
> - What is the difference between the `agentfinder` Skill and the remote MCP connector?
> - What exact MCP server URLs and config snippets do I paste into each assistant?
> - Does connecting an Agent Finder automatically install the agents it returns?
> - What is the universal tool name the assistant gets once an MCP connector is wired up?

## Overview

This page covers the practical, user-facing question: **how do you hook an existing AI assistant up to an ARD discovery service** so it can find agentic resources on demand? ARD itself is a discovery protocol (it never invokes or installs anything — see [Ecosystem Positioning](13-ecosystem-positioning.md)). What makes a chatbot *able* to use ARD is a small client-side glue layer.

There are exactly **two connection methods**, and they are not mutually exclusive:

1. **A Skill** — an instruction bundle that teaches the assistant the discovery flow and drives it over `POST /search`.
2. **A remote MCP connector** — gives the chatbot a native MCP tool (named `search`) that calls the discovery service's `/mcp` endpoint directly.

Both are **client-side only**. Connecting a finder does **not** install any agent automatically.

### Autonomy model: find-then-install-on-approval

The shipped connector flow is the most conservative of three possible autonomy levels:

> "(a) find on request, then install on approval"

This conservative default is a *connector design choice*, explicitly **"not something ARD requires."** ARD permits more autonomous flows; the reference connectors simply choose the cautious one. When a search runs, the result list shows:

```
name, type, description, publisher, endpoint, relevance score
```

The score is **relevance only** — it is a 0–100 semantic relevance ranking and MUST NOT be interpreted as a cryptographic trust, compliance, or safety rating (see [Identity & Trust](05-identity-and-trust.md) and [The ARD API](07-api.md)).

## The shipped Agent Finders

Two discovery services ("Agent Finders") ship as reference endpoints. An **Agent Finder is a product** built on ARD, not part of the spec itself.

| Agent Finder | REST search endpoint | MCP endpoint |
|--------------|----------------------|--------------|
| **GitHub Agent Finder** | `https://agentfinder.github.com/api/v1/search` | `https://agentfinder.github.com/api/v1/mcp` |
| **Hugging Face Discover** | `https://huggingface-hf-discover.hf.space/search` | `https://huggingface-hf-discover.hf.space/mcp` |

The set of finders is **user-extensible** via an `agent-finders.json` file (the same allow-list pattern a client uses — "a client never invents where to look"). The reference connectors live in the connectors repo:

```
github.com/ards-project/connectors
```

Once an MCP connector is wired up, the **universal MCP tool name the assistant receives is `search`** — the same across every client below.

## Per-assistant connection matrix

The table below summarizes the Skill mechanism, the MCP-connector mechanism, and the client-specific notes for each assistant. Detailed steps and config snippets follow.

| Client | Skill mechanism | MCP connector | Notes |
|--------|-----------------|---------------|-------|
| **Claude** | `agentfinder` Skill — install as a plugin, or copy to `~/.claude/skills/` (Claude Code only) | Settings → Connectors → Add custom connector; name `Agent Finder`, URL `https://agentfinder.github.com/api/v1/mcp`. Legacy Desktop uses `mcp-remote` via `npx` in `claude_desktop_config.json` (`mcpServers`). | Shows a finder menu, remembers the choice in `~/.agentfinder/finders.json`; say "switch agent finder" to change. |
| **ChatGPT** | Skill `agentfinder` added via the workspace UI (Business / Enterprise / Edu / Team). Can't make network calls on its own — pair it with an MCP connector or a custom **Action** (OpenAPI → `POST .../search`). | Developer mode → Create app; name `Agent Finder`, URL `/api/v1/mcp`; auth **No authentication** or **OAuth**. Transport HTTPS, Streamable HTTP/SSE. | The overview labels the Skill "(beta)" while the page says GA on those plans — a documented discrepancy. |
| **GitHub Copilot** | `SKILL.md` (the `github-copilot` skill) in `~/.copilot/skills/` or `.github/skills/<name>/`; it also reads `~/.claude/skills/`. Invoke explicitly with `/agentfinder`. | `.vscode/mcp.json`, top key **`servers`** (note: not `mcpServers`): `{ server: agent-finder, type: "http", url: ".../mcp" }`. | **Exception:** defaults to GitHub's own Agent Finder, skipping the finder menu. |
| **Microsoft Copilot** | Declarative agent in **Copilot Studio** (paste the `skills/copilot/` instructions). | Copilot Studio → Tools → Add a tool → MCP → custom connector, **Streamable** transport, URL `.../mcp`. | UI-driven only — there is no JSON config. |
| **Gemini** | A **Gem** created in the Gemini app UI (paste the `skills/gemini/` instructions). The consumer app can't call MCP/HTTP — needs the Gemini CLI or API. | Gemini CLI `settings.json` (`mcpServers`): `{ agent-finder: { httpUrl: ".../mcp" } }`. `httpUrl` = Streamable, `url` = SSE, `command`/`args` = stdio. | |

## Claude

### Skill (`agentfinder`)

Install the Skill as a plugin from the connectors marketplace:

```
/plugin marketplace add ards-project/connectors
/plugin install agentfinder@ard-connectors
```

Alternatively (Claude Code only), copy the Skill directly into the Skills directory:

```
~/.claude/skills/
```

The Skill presents a **finder menu**, then remembers the chosen finder in:

```
~/.agentfinder/finders.json
```

Say **"switch agent finder"** at any time to change the active finder.

### MCP connector (recommended)

In the Claude app:

1. **Settings → Connectors → Add custom connector**
2. Name: `Agent Finder`
3. URL: `https://agentfinder.github.com/api/v1/mcp`

### Legacy Claude Desktop

Older Claude Desktop builds connect to the remote MCP endpoint through `mcp-remote`, launched via `npx`, configured under the `mcpServers` key in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "agent-finder": {
      "command": "npx",
      "args": ["mcp-remote", "https://agentfinder.github.com/api/v1/mcp"]
    }
  }
}
```

## ChatGPT

### Skill

The `agentfinder` Skill is added through the **workspace UI** and is available on **Business, Enterprise, Edu, and Team** plans. Important constraint: a ChatGPT Skill **cannot make network calls on its own**. To actually reach a discovery service, pair the Skill with either:

- an **MCP connector** (below), or
- a custom **Action** whose OpenAPI definition points at `POST .../search`.

> Documentation discrepancy: the overview labels the Skill **"(beta)"**, while the page itself says it is GA on those plans.

### MCP connector

1. Enter **Developer mode → Create app**
2. Name: `Agent Finder`
3. URL: `/api/v1/mcp` (i.e. the finder's `/api/v1/mcp` endpoint, e.g. `https://agentfinder.github.com/api/v1/mcp`)
4. Auth: **No authentication** or **OAuth**
5. Transport: HTTPS, Streamable HTTP / SSE

## GitHub Copilot

### Skill

GitHub Copilot reads a `SKILL.md` (the `github-copilot` skill). Place it in either of:

```
~/.copilot/skills/
.github/skills/<name>/
```

Copilot also reads `~/.claude/skills/`. Invoke the skill **explicitly** with:

```
/agentfinder
```

### MCP connector

Configure the connector in `.vscode/mcp.json`. Note the top-level key is **`servers`** — **not** `mcpServers` (this differs from Claude and Gemini):

```json
{
  "servers": {
    "agent-finder": {
      "type": "http",
      "url": "https://agentfinder.github.com/api/v1/mcp"
    }
  }
}
```

> **Behavioral exception:** GitHub Copilot **defaults to GitHub's own Agent Finder** and skips the finder-selection menu that other clients present.

## Microsoft Copilot

Microsoft Copilot is wired up **entirely through the Copilot Studio UI — there is no JSON config file.**

### Skill

Create a **declarative agent** in **Copilot Studio** by pasting in the instructions from the connectors repo's `skills/copilot/` directory.

### MCP connector

In Copilot Studio:

1. **Tools → Add a tool → MCP → custom connector**
2. Transport: **Streamable**
3. URL: the finder's `.../mcp` endpoint (e.g. `https://agentfinder.github.com/api/v1/mcp`)

## Gemini

The **consumer Gemini app cannot call MCP or arbitrary HTTP** — for a live connection you need the **Gemini CLI or API**.

### Skill (Gem)

Create a **Gem** in the Gemini app UI and paste in the instructions from the connectors repo's `skills/gemini/` directory. A Gem alone cannot reach the network; it provides the discovery instructions, not the transport.

### MCP connector (Gemini CLI)

Configure the connector in the Gemini CLI `settings.json` under the `mcpServers` key:

```json
{
  "mcpServers": {
    "agent-finder": {
      "httpUrl": "https://agentfinder.github.com/api/v1/mcp"
    }
  }
}
```

Transport selection depends on which key you use:

| Key | Transport |
|-----|-----------|
| `httpUrl` | Streamable HTTP |
| `url` | SSE |
| `command` / `args` | stdio (local process) |

## What happens after you connect

Once connected, the assistant has a native MCP tool named **`search`** (or, in Skill-only setups, an instruction flow that performs the equivalent `POST /search` call). A typical turn:

1. The assistant turns the user's task into a search and calls `search` (a `POST /search` against the configured finder).
2. Results come back as catalog entries, each with a `score` (0–100 semantic relevance) and a `source` registry URL. The connector renders `name, type, description, publisher, endpoint, relevance score`.
3. Under the shipped **find-then-install-on-approval** flow, nothing is connected until the user approves.
4. On approval, the client connects to the resource over its **native** mechanism — MCP via JSON-RPC, A2A via the agent card, a Skill by install/load, an API per its OpenAPI/REST description — loading only the selected resource's schema into context.

For the request/response shape of the underlying `POST /search` call, the `federation` modes, and the normative rule that `score` is relevance and not trust, see [The ARD API](07-api.md). For how a finder discovers and indexes the catalogs it searches, see [Discovery](06-discovery.md).

## See also

- [The ARD API](07-api.md) — the `POST /search` interface every connector ultimately calls
- [Discovery](06-discovery.md) — how Agent Finders crawl and index `ai-catalog.json` manifests
- [Reference Implementations & Repos](14-reference-implementations.md) — the connectors repo, GitHub Agent Finder, and Hugging Face Discover endpoints
- [Publishing & Building Clients](11-publishing-and-clients.md) — the client-side allow-list (`agent-finders.json`) and verify-before-use flow
- [Ecosystem Positioning](13-ecosystem-positioning.md) — why ARD is discovery-only and never executes or installs
