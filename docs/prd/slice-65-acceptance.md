# Slice 65 – Agents read a model over MCP: acceptance and handover

Handover written on 23 December 2026, after step 3a and Łukasz's condition on it; step 3b added the same day (section 7). The slice has no PRD file: Łukasz gave
it in chat (step 1's prompt, 23 December 2026), so this document also holds the decisions. **Goal:** a read-only tool layer
in the app and a read-only MCP server over it, so that Łukasz can ask Claude Desktop about a model's live state. Nothing
in the slice writes to a model.

## 1. Where it stands

| | |
| --- | --- |
| Branch | `slice/65-agent-read`, from `dev` |
| Pull request | [LukaszWolski-DA/infomapper-app#194](https://github.com/LukaszWolski-DA/infomapper-app/pull/194) into `dev`, **merged** on 23 December 2026 as `de81f97e` (section 10) |
| Step 1, reconnaissance | done, reported in chat |
| Step 2, the tool layer | done, CI green on `013e84e6` |
| Step 3a, tables, tokens, `/mcp` | accepted by Łukasz with one condition (the rollback), which is met; CI and Schema green on `5fba9890` |
| Step 3b, screens, help, closing | built from prototype iteration 23 (section 7); accepted by Łukasz on the demo on 23 December 2026 with one finding (section 9); D-111, AD-53 and AD-52's two changes approved the same day |
| Full e2e run after step 3a | [51384289880](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51384289880) on `5b9ad41e`: 1,330 passed, 0 failed, 17 skipped; no part above 1,591 MB |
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
| A4 | A personal token: name, workspaces, 30 or 90 days, shown once, hashed, revocable | Built, with its dialog since step 3b. Locally only for organizations this session has unlocked |
| A5 | Live by default, or a live baseline | Built |
| A6 | About 200 KB; a log of who, tool, workspace, time | Built: 200 × 1,024 bytes, a larger answer refused whole with a hint. Each tool call is logged before it is answered |
| A7 | «Agent access (read)» per workspace, off by default, owners and admins; the example always readable | Built, with its box since step 3b |
| A8 | Two small screens and a help topic | Built in step 3b |
| A10 | Unit and contract tests, an MCP protocol test, one e2e in CI only | Built; the e2e specs came with the screens (`e2e/slice-65`, and a smoke spec with the variable off) |
| A12 | `INFOMAPPER_AGENT_READ=on` turns it all on | Built: unset, `/mcp` answers 404 and no new table is read or written. The screens and the help topic are hidden too |

**A9 and A11** (Łukasz, 23 December 2026): A9 is the slice's shape, one slice in steps 1, 2, 3a and 3b. A11 is Claude's change to
the `infomapper-modeling` skill after the slice, outside this repository. **Safety**, as decided: additive
only, the demo's export byte for byte as before, and a revert leaves the app and the local file working.

**Round A-2** (Łukasz's second round, 23 December 2026: step 1's six recommendations accepted, with four additions; he
confirmed this reading):

| Decision | As built |
| --- | --- |
| Envelopes around model/v1 references | Built |
| Lineage depth for attributes and columns, existing lineage tests unchanged | Built (`pathsOf`) |
| A changed organization password ends its local tokens | Built by comparing times at each request, without a write; it ends the token for that organization's workspaces only |
| The call log: a table on Postgres, an append-only file locally | Built: `agent_call`; `<data file's name>.agent-calls.jsonl` beside the data file |
| `mcp-remote` 0.18.0, pinned, as the bridge | In the config the app shows with a new token (`src/domain/agent/connect.ts`) |
| Step 3 split into 3a and 3b | Done |
| + The switch in its own table; nothing new read while the variable is unset; a test | Built, `before-agent-read.test.ts` |
| + `get_model_export` filters by source system and by concept | Built, beside sections |
| + 30 days by default, 90 the other choice; three plain statements in the help | Built |
| + Acceptance on the demo on Łukasz's laptop, KB out of scope | Section 8, on `npm run demo` |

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

## 5. Step 3b: the items open before it (done; see section 7)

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
  writes that file.** Settled by Łukasz: the acceptance runs on `npm run demo` (`.data/demo-db.json`, port 3001), never on
  `npm run dev`; no token is ever made in `.data/dev-db.json`.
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

## 7. Step 3b, as built (23 December 2026)

**The prototype:** iteration 23 (`docs/prototype/infomapper-prototype-with-sources.html`, SHA-256
`d095dc2c08cfdde8088f8476ef2629d5c9ae838a3bbdddc0ba54bc2bb03cfc94`, compared with `cmp` after the copy). Against iteration 22.1
it adds the module `AGENT`, its CSS, the settings box's call, the user menu's item and the two prototype-only items, and
nothing else; the box's place after Process takes two changed lines of the settings page, and the dialog's clicks a few lines.

**What was added**
- **Domain:** the core action `workspace.stop_agent_read` (owners and admins, also in an archived workspace); a token's name
  used once among the person's working tokens; a token without a workspace, for the help's example alone; `connect.ts`
  (Claude Desktop's config), `view.ts` (what the screens get).
- **Data:** `tokensOfWorkspace` and `lastCalls` in the port `agentAccess`, on both adapters. No migration beyond step 3a's.
- **Screens:** `agent-access-box.tsx`, `access-tokens.tsx`, the menu item in `top-bar.tsx`; the server actions
  `src/app/_actions/agent-access.ts`.
- **Help:** the guide `k_mcp` last in chapter K, the "?" of «Access tokens» and «Agent access (read)», 98 topics.
- **Portfolio:** «Your own AI agent» is In build (it is not on online), a line under the platform, the date; «Next across
  InfoLabs» now shows each item's own status.
- **Tests:** `src/domain/agent/connect.test.ts`, more cases in `agent-access.test.ts`, `permissions.test.ts`,
  `tests/agent-mcp.test.ts` and `tests/contract/agent-access.test.ts`; `e2e/slice-65` (S65-01 the box, the archive, the roles,
  the example; S65-02 the token flow on the example; S65-03 the switch, the count, the last reads, an expired token; S65-04
  the help); `e2e/slice-29/S65-smoke-agents-off.spec.ts`. The e2e server has the variable on. Eleven earlier specs count one
  help topic more, S59-01 lists it, S54-02 reads the statuses.

**What differs from the prototype**
1. **The example is always ticked** in «Create an access token», and cannot be unticked: every token reads it (A7). So a token for
   the example alone needs no workspace, and the message «Pick at least one workspace.» is not needed. The list shows the
   example on every token.
2. **Answers are inside the tokens dialog** («Token copied.», «… is revoked: …», refusals), not toasts under it (D-107).
3. **While the token is shown once,** a click beside the dialog does not close it, and there is no "?": opening the help would lose
   the token. Escape, ✕ and Done close or leave the view.
4. **The help opens as the app's help page,** not inside the dialog; the text is the prototype's in the guide's usual sections, with
   a walk-through on the example added.
5. **More states of a token's workspace** than on, off and deleted: a workspace the person left, one ended by a new password of its
   organization (local), and one of an organization not unlocked in this session, which is not named.
6. **Removing an expired token** marks it revoked; nothing is deleted.
7. **The "?"** is also beside the box's title.

**Known limit:** two tokens of one name made in the same moment are not refused.

## 8. Łukasz's acceptance, on the demo

1. Start the demo with agents on, for this window only (PowerShell):
   `cmd /c "set INFOMAPPER_AGENT_READ=on&& npm run demo"`, then open `http://127.0.0.1:3001` and sign in as Łukasz.
2. «Retail Co – DWH» → `Settings` → «Agent access (read)»: tick it, read the question, `Turn on`.
3. Your menu → `Access tokens…` → `Create token…`: name it, keep «Retail Co – DWH» ticked, `Create token`. The config shows
   `http://127.0.0.1:3001/mcp`.
4. Follow the three steps in Claude Desktop (Node.js must be installed). In a new chat ask, for example: «Which workspaces can you
   read in InfoMapper?», «Where does Customer.email in Retail Co – DWH come from?», «What do the model checks find?».
5. Back in `Settings`: the token is counted and «Last reads» lists the calls, with no question or answer.
6. Turn the switch off: Claude no longer finds the workspace; the example still works. Turn it on again.
7. `Access tokens…` → `Revoke`: InfoMapper refuses the agent's next call, and Claude Desktop shows InfoMapper's tools as unavailable (section 9). Remove the `infomapper` entry from Claude Desktop's config.
8. As Anna Nowak: the box is read only. Stop the demo and start it with `npm run demo` alone: no box, no menu item, no topic.

## 9. Łukasz's acceptance (23 December 2026)

Passed on the demo with Claude Desktop. **One finding:** after a token is revoked, Claude Desktop says «Server "infomapper"
unavailable», not that the token is refused. InfoMapper answers 401; `mcp-remote` with `--no-oauth` turns it into a connection
failure. The help topic now says what a person sees, and where to look.

**What `mcp-remote` 0.18.0 passes on** (tried with a stub server, no InfoMapper and no token):

| The server refuses | When the bridge starts | During a session |
| --- | --- | --- |
| 401 with a text | the bridge ends; the text is only in its log | the client gets the text, wrapped in «mcp-remote: Error POSTing to endpoint: …» |
| 200 with a JSON-RPC error | the bridge ends; the text is only in its log | the client gets the text as it is |
| 200 with a tool's error (`isError`) | not tried | the client gets the text as a tool's answer |

InfoMapper's 401 has no text today. The follow-up is in `docs/ideas.md`.

**Claude Desktop's config folder:** in the version from the Microsoft Store on Łukasz's laptop (19.56994) it is not
`%APPDATA%\Claude` but `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc`. The file already held the app's own settings, so the
entry has to be added to it, never put in place of the whole file; «Developer» was not in its Settings.

## 10. Merge, acceptance on dev and the tag (23 December 2026)

- **The closing run.** The full e2e run [51422141414](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/51422141414)
  on `da30406f` passed: 1,337 passed, 0 failed, 17 skipped; the highest heap peak 1,764 MB (part 8, for the first time above
  1,700 MB). CI's `check` and Schema's `migrations` and `smoke` passed on the same commit.
- **The merge.** The annotated tag `before-slice-65` is on `f2722c9c`, `dev` before the merge. PR
  [#194](https://github.com/LukaszWolski-DA/infomapper-app/pull/194) was merged into `dev` as `de81f97e`.
- **Acceptance.** Łukasz checked `dev` after the merge: KB opens normally, and there is no agent box and no menu item online.
  The annotated tag `slice-65` is on the merge commit.
- **Still open.** The migration `20261223120000_agent_read.sql` is not run on `infomapper-dev`; it runs before agents are turned
  on there (AD-52, with the rollback). The follow-ups are in `docs/ideas.md`; Claude's change to the `infomapper-modeling` skill
  (A11) is outside this repository.
