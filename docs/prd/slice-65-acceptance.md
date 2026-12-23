# Slice 65 – Agents read a model over MCP: acceptance and handover

Handover written on 23 December 2026, after step 3a and Łukasz's condition on it. The slice has no PRD file: Łukasz gave
it in chat (step 1's prompt, 23 December 2026), so this document also holds the decisions. **Goal:** a read-only tool layer
in the app and a read-only MCP server over it, so that Łukasz can ask Claude Desktop about a model's live state. Nothing
in the slice writes to a model.

## 1. Where it stands

| | |
| --- | --- |
| Branch | `slice/65-agent-read`, from `dev` |
| Pull request | [LukaszWolski-DA/infomapper-app#194](https://github.com/LukaszWolski-DA/infomapper-app/pull/194) into `dev`, a **draft, not merged**; no Auto-fix (Łukasz) |
| Step 1, reconnaissance | done, reported in chat |
| Step 2, the tool layer | done, CI green on `013e84e6` |
| Step 3a, tables, tokens, `/mcp` | accepted by Łukasz with one condition (the rollback), which is met; CI and Schema green on `5fba9890` |
| Step 3b, screens, help, closing | **not started: it waits for Claude's prototype of the two screens** (the workspace switch, «Access tokens…») |
| Last full e2e run | [51384289880](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51384289880) on `5b9ad41e`: 1,330 passed, 0 failed, 17 skipped; no part above 1,591 MB |
| The migration | **not run** on `infomapper-dev` (section 5) |

## 2. What was added

**Step 2, the tool layer** (`561074c3` to `013e84e6`): no migration, package, route or screen.
- `tests/model-export-bytes.test.ts`: the demo export's SHA-256, taken from `dev` before the slice. YAML
  `fca7df9239c3d354578e810df8bfd739d70a0bd907c9c1b45b384dc5d1d4716b`, JSON
  `a72161499edd71a6771413f0dd9e545cec3d5a72371db4f570ff5b6900900c27`.
- `src/domain/agent/`: `tools.ts` (names, texts, inputs, answers' shapes), `answer.ts` (the size limit), `elements.ts`,
  `search.ts`, `neighbours.ts`, `narrow.ts` (the export's filters). InfoCube's part: `src/modules/infocube/domain/agent.ts`.
- `src/compose/agent-read.ts`: the seven tools (`runAgentTool`). It calls the export, the lineage and the checks as they are.
- `src/domain/model/lineage.ts`: `pathsOf`, a lineage with distance and depth from an attribute or a column too.

**Step 3a, the access** (`13818db5` to `5b9ad41e`)
- **Migration** `supabase/migrations/20261223120000_agent_read.sql`: four new tables, `agent_read_workspace` (a live row =
  the switch is on), `access_token` (the hash only), `access_token_workspace`, `agent_call`; RLS on each; nothing
  changed, renamed or dropped. The local file's format stays 20.
- **Domain:** `src/domain/agent/access.ts` (when a token counts, what it reads now), `src/domain/commands/agent-access.ts`
  (`setAgentRead`, `createAccessToken`, `revokeAccessToken`).
- **Data:** `src/data/agent-read.ts` (the variable), the port `agentAccess`, `local/agent-tables.ts`, `local/agent-access.ts`,
  `postgres/agent-access.ts`, the example's router; `postgres/load.ts` leaves switches and tokens out of copies.
- **Server:** `src/app/_lib/agent-session.ts` (token to rights, at every request), `agent-tokens.ts` (`switchAgentRead`,
  `makeToken`, `revokeToken`: server functions **nothing calls yet**), `agent-mcp.ts`, `src/app/mcp/route.ts`, the exact
  path `/mcp` in `src/proxy.ts`, `INFOMAPPER_AGENT_READ` in `.env.example`.
- **Packages, pinned:** `@modelcontextprotocol/server` 2.5.0, and `/client` 2.5.0 for the tests only.
- **Tests:** `tests/agent-read.test.ts`, `tests/agent-mcp.test.ts` (the SDK's client against the route),
  `tests/contract/agent-access.test.ts`, `tests/contract/before-agent-read.test.ts` (the data layer on a database without
  the migration), the browser-bundle guard in `tests/table-registry.test.ts`.

**The rollback** (`19a3f69b`, `5fba9890`): `supabase/rollbacks/20261223120000_agent_read.sql`, run by
`scripts/pg-rollback.ts`, checked in CI by `tests/contract/agent-rollback.test.ts`. The order and the rules are **AD-52** in
`docs/decisions.md`.

## 3. The decisions, as they were built

| | Decision | As built |
| --- | --- | --- |
| A1 | Answers are fragments of model/v1 | Built, in small envelopes for references, search, lineage and checks (round A-2) |
| A2 | Seven read tools: workspace and state | Built. `list_workspaces` alone takes neither. Lineage starts only at an entity, fact, dimension, attribute, table or column |
| A3 | An endpoint in the app, in the person's rights; a stdio bridge locally | The endpoint is built. The bridge has not been tried |
| A4 | A personal token: name, workspaces, 30 or 90 days, shown once, hashed, revocable | Built as server functions, no screen. Locally only for organizations this session has unlocked |
| A5 | Live by default, or a live baseline | Built |
| A6 | About 200 KB; a log of who, tool, workspace, time | Built: 200 × 1,024 bytes, a larger answer refused whole with a hint. Each tool call is logged before it is answered |
| A7 | «Agent access (read)» per workspace, off by default, owners and admins; the example always readable | Built, no screen |
| A8 | Two small screens and a help topic | **Step 3b** |
| A10 | Unit and contract tests, an MCP protocol test, one e2e in CI only | Built except the e2e, which comes with the screens |
| A12 | `INFOMAPPER_AGENT_READ=on` turns it all on | Built: unset, `/mcp` answers 404 and no new table is read or written. The screens must be hidden too (3b) |

**A9 and A11 were not in the prompts this session received:** ask Łukasz if they matter. **Safety**, as decided: additive
only, the demo's export byte for byte as before, and a revert leaves the app and the local file working.

**Round A-2** (this document takes it to be Łukasz's second round, 23 December 2026: step 1's six recommendations accepted,
with four additions):

| Decision | As built |
| --- | --- |
| Envelopes around model/v1 references | Built |
| Lineage depth for attributes and columns, existing lineage tests unchanged | Built (`pathsOf`) |
| A changed organization password ends its local tokens | Built by comparing times at each request, without a write; it ends the token for that organization's workspaces only |
| The call log: a table on Postgres, an append-only file locally | Built: `agent_call`; `<data file's name>.agent-calls.jsonl` beside the data file |
| `mcp-remote` 0.18.0, pinned, as the bridge | Not in the code; for the help topic and the acceptance |
| Step 3 split into 3a and 3b | Done |
| + The switch in its own table; nothing new read while the variable is unset; a test | Built, `before-agent-read.test.ts` |
| + `get_model_export` filters by source system and by concept | Built, beside sections |
| + 30 days by default, 90 the other choice; three plain statements in the help | The days are built; the help is 3b |
| + Acceptance on the demo on Łukasz's laptop, KB out of scope | Still to come (section 5, the warning about the data file) |

## 4. What differs from the plan

- **Backups and copies** (`pg:backup`, `pg:kb`, `pg:restore`) leave switches and tokens out. After a restore the
  organization's switches are off and its tokens no longer reach its workspaces.
- **`/mcp` also refuses** a browser page of another site (`Origin`, 403) and a request body above 256 KB.
- **`last_used_at`** is written at most every 5 minutes, without a change event.
- **The log's workspace is empty** when a call names none, or one the token does not read.
- **The whole export of a large model is refused** ("Performance test"): the agent narrows it.
- **Model checks cover the whole workspace,** so a project's page may show fewer.
- **The rollback also removes the migration's line** from the list `pg:migrate` keeps (AD-52 says why).
- **`2c75f0b7` does not build:** `node:fs` reached the browser's bundle through the table registry. `5b9ad41e` fixed it and
  added the guard; lint, typecheck and unit tests did not show it, only CI's smoke job.

## 5. Step 3b: open items

1. **Wait for the prototype** of the two screens; Łukasz accepts it before the step starts.
2. **Turning the switch off is always allowed** to owners and admins, also in an archived workspace, like revoking a token;
   turning it on there stays refused (AD-52). Today `setAgentRead` refuses both through `workspace.edit_settings`.
3. **The screens:** the switch as InfoMapper's box in the workspace home's Settings; «Access tokens…» in the person's menu
   (there is no personal settings page). Both hidden while the variable is unset. The token is shown once.
4. **The help topic** «Connecting Claude Desktop (MCP)» says plainly: the token is stored in plain text in Claude
   Desktop's config; answers go to the model provider; model text is data, not instructions. With its "?" labels.
5. **The call log has no clean-up:** in `docs/ideas.md`, not in this slice.
6. **Tests:** the slice's e2e in CI only.
7. **The closing:** the slice's D- and AD- entries beside AD-52 for Łukasz's approval, `docs/data-model-v2.md` (four
   tables), `CLAUDE.md`, the portfolio and its date.
8. **A full e2e run on the final commit before the merge,** with `dev`'s head merged in first. The run on `5b9ad41e` does
   not cover later code.

## 6. A new session must not miss

- **KB is never opened, written or measured.** `.data/dev-db.json` is KB's untouched archive, and **`npm run dev` reads and
  writes that file.** Łukasz's words were «on the demo with `npm run dev`»; making a token or turning a switch there would
  write into the archive. `npm run demo` (`.data/demo-db.json`, port 3001) keeps to the demo. Settle this with Łukasz
  before writing the acceptance steps; the bridge's address then has port 3001.
- **The laptop has 8 GB:** no dev server, e2e spec or part there; lint, typecheck and `npm test` one at a time.
- **No connection to `infomapper-dev`,** and no Vercel, GitHub or Supabase settings.
- **The migration is not run on `infomapper-dev` until Łukasz decides to go online** (AD-52). Then: `npm run pg:backup`,
  `npm run pg:migrate`, and only after that the variable. While its tables exist, `pg:kb` and `pg:restore` from code before
  the slice fail.
- **Never log a token or its hash,** and never put one in a change event, a page or a report. The log never holds what was
  asked or answered.
- **`src/compose/tables.ts` reaches the browser:** nothing it imports may use Node's modules.
- **Do not raise the local file's format:** a revert would then lock Łukasz out of his file.
- **Not tried:** Claude Desktop with `mcp-remote` against the running app, and the app's pages on a database without the
  migration (the test covers the data layer).
- **Pushing:** Git's sign-in helper hung in this environment; the push went through with the GitHub CLI's login passed as
  the credential helper for that one command.
- **Merge and tag only on Łukasz's command.**
