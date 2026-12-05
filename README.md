# Scaffold

**Every teammate's AI coding agent, aware of the whole team.** Scaffold is a coding interface
(a fork of the open-source [OpenCode](https://github.com/anomalyco/opencode) agent) plus a shared
engine. Before an agent writes code it gets the team's real tasks, decisions and API contracts;
after it writes code the change is reported back. So two people's agents stop inventing two
different APIs for the same feature, and everyone can see who is doing what before the deadline.

Personal agent memory (Cursor rules, `.clinerules`, Claude Code memory) covers **one** developer.
Team trackers (Jira, Linear) coordinate people but never reach their coding agent. Scaffold sits
between the two.

```
teammate laptop ── Scaffold client (OpenCode fork + plugin) ──MCP + Bearer PAT──┐
teammate laptop ── Claude Code / Cursor (MCP config only)  ─────────────────────┤
browser ────────── dashboard (React + Vite) ──HTTPS──────────────────────────────┤
                                                                                 ▼
                         engine (FastAPI)  ── Postgres + pgvector (Supabase) ── GitHub webhook
```

## What it does

| | |
|---|---|
| **Shared context in every prompt** | The plugin injects a bounded (≤2.4K chars) project block — goal, active tasks, recent decisions, API contracts — into every agent session. |
| **Contract pinning before writes** | When an agent is about to write a route that is already registered, the real contract is pinned into the request and `contracts/check` warns or blocks. |
| **Change reports from real diffs** | Every write/edit is reported (`report_change`). Main-branch pushes arrive by signed GitHub webhook; `diff_parser.py` (deterministic, never an LLM) extracts new routes, deps and env keys. |
| **Conflict detection** | Two different shapes for one route → a blocker, an event and (optionally) a GitHub issue. Deterministic. |
| **Task board + "what next?"** | Tasks with dependencies and blockers, a roster with load, ready tasks, and a recommended next task per person (plain SQL/Python). |
| **Team app** | Dashboard: projects, overview, tasks, team, invites, decisions, contracts, activity, environment (secret-safe), PATs. Realtime via Supabase. |
| **Secure environment** | Env metadata + grants; values are write-only and never sent back to a browser. |
| **Real auth** | Supabase JWT (JWKS, ES256/RS256) for humans, `scaffold_…` PATs for agents; roles member < admin < owner; fail-closed. |

## Quick start (self-host for your team)

```bash
cp engine/.env.example engine/.env      # DATABASE_URL, SUPABASE_URL, GITHUB_WEBHOOK_SECRET, …
cp .env.example .env                    # VITE_ENGINE_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
docker compose up -d --build            # engine :8000, dashboard :8080
cd engine && python -m app.scripts.bootstrap_db   # first time only
```

No Supabase yet? Use the bundled Postgres + pgvector: `docker compose --profile local-db up -d postgres`
(details in `docs/DEPLOYMENT.md`). Everything runs on free tiers: Supabase free, Fly.io/Railway free
allowances, and any LLM key with a free tier for the engine's own small reasoning calls
(`SCAFFOLD_TEAM_LLM_KEY`, optional — every deterministic feature works without it).

### Connect a teammate

1. Sign in on the dashboard → create a project → **Team → Invite** → share the link.
2. Mint a personal access token (Projects page → Tokens).
3. Either use the Scaffold client:
   ```bash
   cd opencode-plugin/opencode && bun install --ignore-scripts
   bun run --cwd packages/opencode src/index.ts scaffold init      # writes .scaffold/project.json (no secrets)
   ```
   …or add the engine's MCP endpoint to an agent you already use (Claude Code, Cursor):
   `https://<engine>/mcp` with header `Authorization: Bearer scaffold_…`.

### Use it from Wren

[Wren](https://github.com/Nikhil-r-projects/wren) (hackathon co-pilot) speaks to a Scaffold engine
with the same PAT: `wren team connect --engine https://<engine> --project <id>` then
`wren team push` (sends Wren's hour-1 contract and per-person tasks into Scaffold) and
`wren team pull` (coordination, ready tasks, next recommendation). Mishti, Wren's desktop cat,
shows the team's next actions from her menu.

## Repo map

```
engine/            FastAPI engine — routes, MCP server (/mcp), services, migrations, harnesses
dashboard/         React + Vite team app (vitest + Playwright)
opencode-plugin/   the OpenCode fork (Scaffold client) + the standalone plugin + harnesses
docs/              SCHEMA.md, API_CONTRACTS.md (frozen, append-only), DEPLOYMENT.md, OPERATIONS.md, HANDOFF.md
```

Frozen names (tables, routes, MCP tools, env vars) are listed in [`AGENTS.md`](AGENTS.md) — read it
before changing code. Architecture and rationale: `docs/scaffold-technical-research.md`.

## Tests

CI (`.github/workflows/ci.yml`) runs on every push:

- **engine-pure** — every harness's pure sections (database legs skip loudly)
- **engine-db** — the same harnesses against a fresh Postgres + pgvector, bootstrapped from zero
- **dashboard** — `npm test` (vitest) + `npm run build` (tsc + vite)
- **plugin** — strict typecheck, `verify_plugin.ts`, acceptance runner self-test

Locally: see the Build / test section of `AGENTS.md`.

## Rules the code keeps

- LLM calls only in `engine/app/services/reasoning.py`; the team key pays only for engine-internal reasoning, never a developer's coding session.
- Git diffs decide what changed — an LLM may only summarise.
- Deterministic logic stays deterministic (roster, deadlines, conflicts, recommendations).
- File contents are never stored — paths and one-line summaries only.
- Plugin hooks fail open: Scaffold being down never breaks a coding session.

## License

MIT. The client under `opencode-plugin/opencode` is a fork of OpenCode (MIT) — see `NOTICE`.
