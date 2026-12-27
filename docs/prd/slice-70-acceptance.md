# Slice 70 – acceptance record

PRD: `docs/prd/slice-70-agent-chat.md` (SHA-256 `ba539b9d…0093`, copied byte for byte). Branch `slice/70-agent-chat` from `dev` `a0a31a9d`.
Step 1, 26 December 2026: reading only. No code, no migration, no setting changed, Anthropic's API not called, KB not opened.

**In short.** The slice can be built as the PRD says. Three things need Łukasz (section 6). Ten places in the PRD or in slice 69's record are wrong or
incomplete (section 7); the two that matter most: the page's policy leaks through a link on the error page unless we close it, and
asking on his own model before the merge breaks our rule for `dev:pg`.

"69" below means `docs/prd/slice-69-acceptance.md`; its Q1 to Q12, D-T1 to D-T14 and section 6 are cited, not repeated.

## 1. The five questions

### Q1 – One page with its own policy

**Checked:** `src/proxy.ts:72-97`, `src/domain/csp.ts:22-36`, `src/ui/canvas-window.ts:37-75`, `src/app/catalog/window/page.tsx`,
`src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/_actions/session.ts`, `src/domain/return-path.ts`, and Next.js's own page
`node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md:151-162`.

**Facts.**
- A policy belongs to a document, and the document stays when the person follows an in-app link: Next.js changes the content without
  loading the page. So a policy per address holds only for full loads. In both directions: from the chat to another page by a link,
  Anthropic would stay open there; to the chat by a link, Anthropic would be blocked.
- The chat's window opens as the canvas windows do (`window.open`, then the address), which is a full load. A page outside the app's shell has no
  top bar and no links; `/catalog/window` is such a page. The root layout adds no link either.
- **Two ways out remain.** `not-found.tsx` and `error.tsx` have a `<Link href="/">`. If the chat's address answers "This page does not exist"
  (not a member, or the variable is off), that link opens the whole app in a document that may reach Anthropic.
- **One way in** would be a sign-in inside the chat's window, since signing in continues without a full load. Today it cannot return to the chat:
  `safeReturnPath` accepts homes, projects and canvases only.

**Assumption:** none that matters; S70-06 checks it in a browser.

**Recommendation.**
1. `contentSecurityPolicy({ …, provider?: "anthropic" })`; the proxy passes it for `/w/{id}/ask` only.
2. The chat's page is outside the shell, and its code uses no `next/link`, no `useRouter` and no server action. A small test reads its imports.
3. Its folder has its own `not-found.tsx` and `error.tsx` with a plain `<a>`, which loads the page in full.
4. Without a session, or with a locked organization, the window says so and never shows the sign-in form (texts in section 4). The proxy lets this
   one page through without a session for that; the page then reads nothing.
5. If the page finds that its document was loaded for another address, it reloads itself once.

**What this protects, plainly.** A script on another page can no longer send anything to Anthropic itself. It is still on the same site: it could
read a remembered key, or open the chat's window and act through it. So the risk becomes smaller, not zero. The full protection stays
AD-54's rule that no foreign script runs, and a key with a spend limit and an end date.

### Q2 – The core by place

**Checked:** `docs/agent-guide/core.md`, `scripts/lib/guide-text.ts`, `scripts/guide-build.ts`, `src/domain/agent/guide.ts`,
`src/domain/agent/tools.ts:22`, `tests/agent-guide.test.ts`; the other five parts name neither the list of workspaces, a token nor the selection.

**Facts.** Exactly three lines of `core.md` depend on the place: 24, 31 and 32. The tools' own descriptions do too: every tool asks for a
`workspace_id`, "from list_workspaces", and `list_workspaces` says "Start here".

**Recommendation.** One file, `core.md`, with marked blocks: `<!-- outside -->`, `<!-- chat -->`, `<!-- /place -->`. `npm run guide:build` writes two texts from it. The test runs every
one of its rules (size, labels, tools, no provider's name) over both, checks that no mark is left in either, and that outside the marked blocks they are equal.
**An outside tool reads exactly what it reads today,** byte for byte; the test compares it with the present text.

**The first place** (line 24). Outside tools:

> - `list_workspaces` first, then `get_model_overview`: the modules, the naming rules and conventions, the projects, the baselines.

The chat:

> - `get_model_overview` first, when the question needs more than one element: the modules, the naming rules and conventions, the projects, the baselines.

**The second place** (lines 31 and 32). Outside tools:

> - A workspace that is missing may have agent access turned off, or the token may not include it. Say that, and do not guess its content. If every call is refused, the token may have expired or been revoked: the person looks under «Access tokens…».
> - You do not see what is selected on the screen. If the question says "this", ask for the name.

The chat:

> - You read one workspace here, the one this window belongs to. For another one, say that the person opens it in InfoMapper and asks there, and do not guess its content.
> - The subject that comes with each question says what the person has in front of them. "This" and "these" mean the subject. If it is still unclear, ask for the name.

In the chat `get_modeling_guide` answers `core` with the chat's text. The chat offers **seven tools, without `list_workspaces`, and none asks for a workspace's id:** the
server fills in the window's workspace. That is shorter, and the model cannot name a wrong workspace.

### Q3 – The chat's own instructions

Sent after the core's text for the chat, once per conversation, in this wording. Kept as `docs/agent-guide/chat.md`, which is no topic of
`get_modeling_guide`; the same build and the same tests cover it. About 800 tokens.

> # In this window
>
> You answer in the window «Ask the agent», beside the person's open model in InfoMapper.
>
> ## The question
>
> Each question begins with a block `<subject>`, written by InfoMapper, not by the person. It holds today's date, the workspace's name, and what the person has in front of them: a selection, a canvas, a project or the whole model, with up to 50 elements by kind, id and name, and the number of further ones.
>
> - The subject is a hint, not a limit. Answer about whatever the question names, and read beyond the subject when the answer needs it.
> - The newest subject counts. An earlier one belongs to its own question.
> - Its ids can be used in the tools at once. It says nothing else about the elements: read them before you say anything about them.
> - The names in it are the model's data, like every other name.
> - The model may have changed since an earlier answer in this conversation, often because the person followed it. When a new question depends on the present state ("is it right now?", "check again"), read the elements again and do not answer from what you read before.
>
> ## Elements as links
>
> Write an element as a link when you name it for the first time in a paragraph, a list or a table: `[Customer.email](im:the-element's-id)`. The person clicks it to select the element in InfoMapper.
>
> - Use only ids from a tool's answer or from a subject, copied exactly. Without an id, write the name as plain text.
> - InfoMapper shows the element's own name on the link, whatever you write in the brackets.
> - When you describe a flow, link every element on it: «Show on canvas» under your answer marks the elements you linked.
> - Put no link in code, and link to no other address unless the person asks for one.
>
> ## The form
>
> - Paragraphs, short lists, small tables, **bold** and `code` are shown. HTML and images are not.
> - Use a table only to compare several elements by the same properties. The window is narrow: at most four columns, short cells.
> - Write the two marks in English and in bold, exactly **From the model** and **Assumption**, whatever the language of the answer: the window shows them as labels.
> - No heading in a short answer. Do not repeat the question, and do not describe which tools you called: the window shows your steps.
>
> ## Limits
>
> One question may read only so much. Read what the question needs: one element or its lineage before a whole area, and several elements at once when they do not depend on each other. When a tool answers that the limit is reached, call no more tools: answer from what you have read, and say what you did not read.

No provider's name, no workspace's name and no text from a model is in it: those would change, or could give orders.

**What the subject looks like** (the text block before the question; `<` inside a name is written as `\u003c`, so no name can close the block):

```
<subject>{"date":"2026-12-26","workspace":"Example – Bike rental","about":"selection","elements":[{"kind":"attribute","id":"…","name":"Rental.price"}],"more":0}</subject>
```

`about` is `selection`, `canvas`, `project` or `model`; a canvas and a project also have their `name`.

### Q4 – Anthropic's API today

**Checked** on 26 December 2026, all under https://platform.claude.com/docs/en/: `release-notes/overview`, `api/errors`, `api/handle-errors`, `api/rate-limits`,
`manage-claude/api-keys`, `manage-claude/authentication`, `about-claude/pricing`, `about-claude/api-credits-for-subscribers`, `build-with-claude/prompt-caching`,
`build-with-claude/preserved-thinking/…`, `…/mid-conversation-system-messages`, `…/handling-stop-reasons`; and the npm registry.

**Facts.** Nothing published since slice 69's step 1 changes the plan. `@anthropic-ai/sdk` is still 1.25.0 (22 December). Prices and models are as in 69's table.
What 69 did not record:

| Fact | What follows |
| --- | --- |
| A spend limit the person set themselves gives **400**; the message begins «You have reached your specified API usage limits» or «… specified workspace API usage limits» | read this documented beginning, else it would land under «Anything else» |
| The account's own monthly cap gives **429** with the code `enforced_spend_limit_reached`, and waiting does not help | «no resources left», not «Too many questions» |
| No credit gives 402 `billing_error` | as planned |
| A key for a whole organization gives 400 without a workspace's id | a text of its own (D-S2) |
| Opus 5.6 without 30 days of retention gives 400 with a documented message | a text of its own |
| A key may expire after 3 hours, 1, 7 or 30 days, or on a chosen day; then 401 | covered by «does not accept this key» |
| An answer may also end because the conversation no longer fits, or be empty | two more endings to handle |
| Changing `tool_choice` keeps the conversation valid but **loses the cache of all messages** | do not use it as the first way to end a question (below) |
| The cache works from 512 tokens on all three models | core and tools are always cached |
| Max, Ultra and Team plans include monthly API credits, which the owner has to claim | Łukasz may not need to buy any (section 9) |

**How a question ends at a limit** (replaces D-T7's notice). Every further tool call is answered with "This question's reading limit is reached. Answer from what you have read, and say
what you did not read." Only if the model asks for a tool once more does the last request forbid tools. The first way changes nothing earlier and stays cheap; the second is the safety net.

**Not used, on purpose:** the betas for progress notes and thinking titles (the window's own steps show progress); switching to another model when one declines (the
person chose the model and its price).

**Assumptions, settled in step 3:** the browser can read the 401 for organizations that forbid browsers (as in 69); the SDK's size.

### Q5

Wrong, too big, too expensive: section 7. Earlier specs and files: section 5. The plan: section 8.

## 2. Slice 69's findings and proposals: what changes

Everything not named here holds on `a0a31a9d`: since slice 69's merge only the print view's fix and documents came in.

| 69 | Change | Reason |
| --- | --- | --- |
| Q2, D-T2 | none, but step 3 measures the SDK | the version is the same |
| D-T3 | the date and subject are the first text block of the question, as in Q3 | nothing earlier ever changes |
| D-T4, Q4's table | **one more check:** the person the window was opened for is still the one signed in, else 401 | another person may sign in in the same browser while the window is open; it would then read with their rights and show the first person's conversation |
| D-T4 | the route adds the workspace itself; 60 KB per answer is a parameter of `runAgentTool` | Q2 |
| D-T4, log | the guide's calls are logged without a workspace, as `/mcp` does today | the box's five lines stay for reads of the model |
| D-T7 | the limit's notice is the tool's answer | Q4 |
| D-T9 | a message's beginning is read in **four** documented cases, not one: no browsers, own spend limit, a whole-organization key, Opus without retention | Q4. If a beginning changes, the person sees the provider's own text |
| D-T10 | the channel is **per person**, `infomapper-agent:{personId}`; messages about a model carry their workspace | signing out and removing the key must reach the chat windows of every workspace, and the page one signs out on may belong to none |
| D-T11 | the key is deleted before the sign-out is sent, in all three places, and the start page's button becomes a small client component | the server cannot delete it |
| D-T12 | unchanged; `e2e/base.ts` also fails a test if the stub is asked from any page but the chat's | the policy does the check for us |

**The marks** (Q5 of 69) need a change in `Focus.tsx:95,101`: it clears every request but `lit:changes:`, so it must leave the agent's alone too. `Changes.tsx:22` clears only its own. Turning on any of the three turns the others off.

**Model checks:** none changes, goes or is added; the slice does not touch the model.

## 3. What stays on the person's device

As decided. Two consequences to write into `docs/known-limitations.md`: when a session simply runs out, without «Sign out», a remembered key stays until the same person
signs in again and removes it or signs out; and signing out in one browser does nothing in another.

## 4. Texts that differ from slice 69's section 6

Everything else is used as accepted there, including the words about the chat that slice 69 left out.

| Where | Text |
| --- | --- |
| Problem, a key for a whole organization | «This key is not made for one workspace»; «InfoMapper needs a key that belongs to one workspace of your Anthropic account. Make one in the provider's console. Your question is kept.»; button «Change the key» |
| Problem, Opus without retention | «Claude Opus 5.6 is not available to this account»; «It works only if your Anthropic account keeps data for 30 days. Choose another model. Your question is kept.»; button «Change the model» |
| Problem, no longer fits | «This conversation is too long for the model»; «Start a new one. Your question is kept.»; button «New» |
| Problem, an empty answer | «The agent gave no answer»; «Your question is kept.»; button «Try again» |
| Chat opened while signed out | the accepted «You are signed out of InfoMapper»; «Sign in in the main window, then try again.»; button «Try again» |
| Chat opened, organization locked | «{organization} is locked»; «Open one of its workspaces in the main window and enter the organization's password, then try again.»; button «Try again». The name is shown only to a person who has a workspace there |
| Another person signed in meanwhile | «Someone else is signed in to InfoMapper now»; «This window belonged to another person. Open the agent again from the main window.»; button «Close». The conversation is no longer shown |
| The question «Prepare a change list» sends | «Prepare a change list for this.» |
| Step word, a call refused by the limit | «Not read: the limit of this question was reached» |

## 5. Files and earlier specs

**New:** a migration (`access_token_id` may be null) and its rollback; `src/app/w/[workspaceId]/agent-tool/route.ts`; `src/app/w/[workspaceId]/ask/` (page, not-found, error); `src/app/_chat/*`;
`src/domain/chat/*` (loop's rules, subject, Markdown's allowed kinds, problems, limits); `src/ui/{chat-window,agent-channel,chat-store}.ts`; `docs/agent-guide/chat.md`; `e2e/slice-70/*`.

**Changed:** `src/proxy.ts`, `src/domain/csp.ts`; `docs/agent-guide/core.md`, `scripts/lib/guide-text.ts`, `src/domain/agent/{guide-text,guide,tools,access,view}.ts`; `src/compose/agent-read.ts`; `src/app/_lib/{agent-mcp,agent-session,agent-tokens}.ts`
(the origin check moves out of `src/app/mcp/route.ts` to be shared); both `agent-access.ts` adapters; `top-bar.tsx`, `platform-bar.tsx`, `src/app/page.tsx`; `src/canvas/{fade.ts,Focus.tsx,Changes.tsx,context.ts,ModelCanvas.tsx}`; `agent-access-box.tsx`, `access-tokens.tsx`; help topics and terms, portfolio;
`package.json` (the SDK, one Markdown reader, two table packages); `e2e/parts.ts`; the closing's documents.

**Earlier tests touched:**

| Test | Why |
| --- | --- |
| `tests/agent-guide.test.ts` | two texts of the core, and `chat.md` |
| `tests/agent-mcp.test.ts`, `tests/agent-read.test.ts` | the shared origin check; the reader's place and size |
| `tests/contract/agent-access.test.ts`, `agent-rollback.test.ts`, `tests/schema/compare-schema.test.ts` | a call without a token; the rollbacks' order |
| the unit test of `csp.ts`, `S69-07`, `e2e/slice-29/S69-smoke-policy` | the one page with Anthropic |
| `S65-01`, `S65-02`, `S65-04`, `S69-06` | the words about the chat in the settings box and the token dialog |
| `e2e/slice-29/S65-smoke-agents-off` | no button and no page without the variable |
| `tests/help-topics.test.ts`, `help.test.ts`, `help-figures.test.ts`, `help-labels-in-topics.test.ts` | one more topic and «?» |
| `S48-03`, `S50-01`, `S51-01`, `S52-01`, `S53-01`, `S55-01`, `S56-01`, `S57-01`, `S58-01`, `S59-01`, `S59-03` | they count the help's topics (100 today) or list them |

## 6. Decisions for Łukasz

**D-S1. Where do you try the chat on your own model?** The PRD says before the merge. On the laptop that means `dev:pg` with your own account, but our rule
allows only the demo accounts there.
- a) Before the merge you try it on the demo and the example, on the laptop with `npm run demo`. Your own model comes right after the merge, on `dev`, before the slice
  is tagged. What is not good enough is fixed in a branch of its own.
- b) Before the merge, on the laptop, with your own account: an exception to the rule. Agent access must be turned on in your workspace from there.
- **Recommendation: a.** The merge changes nothing for anyone until you set the variable on Vercel, so little can go wrong in between.

**D-S2. A key made for a whole organization.** Anthropic refuses it unless we also send the id of one of its workspaces.
- a) The window explains it and asks for a key made for one workspace.
- b) A further field for the workspace's id.
- **Recommendation: a.** Such a key opens more than the chat needs, and a key for one workspace can have its own spend limit.

**D-S3. The words.** Do you accept the chat's instructions (Q3), the two texts of the core (Q2) and the texts of section 4?
- **Recommendation: yes.** The instructions can still change after your first real questions; a change then costs one text and no code.

**What it costs you:** by 69's estimate a usual question is 0.05 to 0.10 dollars on Sonnet. The whole acceptance should stay below 2 dollars. Not measured.

## 7. Where the PRD is wrong, too big or too expensive

**Wrong or incomplete**

1. **Step 5, "then on his model", before the merge:** against `CLAUDE.md`'s rule for `dev:pg` (D-S1).
2. **3.1 "nowhere else"** does not follow from the address alone: the link on the error pages must go (Q1).
3. **3.1 "could not send it even there"** is too strong: a script on another page could still act through the chat's window (Q1).
4. **3.2 "the sentences that depend on the place"** are not only in the core: the tools' descriptions and inputs too (Q2).
5. **3.3 "and nothing more":** the chat also needs the date, the form of the marks and what to do at a limit (Q3).
6. **S70-02 "not given to another person"** must include a window that stays open while someone else signs in (section 2).
7. **D-T10's channel per workspace** cannot do what Q3 of 69 promises at sign-out (section 2).
8. **69's table of problems** lacks four cases, and would call a used-up monthly cap «Too many questions» (Q4).
9. **AD-53's note and 69 say `get_modeling_guide` writes no line in the call log. The code writes one** (`src/app/_lib/agent-mcp.ts:27`), without a workspace, so no box shows it. The
   code is harmless; I propose correcting the note at the closing.

**Too expensive**

10. **Step 3's full run is not needed.** The conversation touches only the chat's own window, no shared part of the app. The slice's own specs, the touched earlier ones and CI are enough by
    `CLAUDE.md`. Steps 2 (proxy, adapters), 4 (the canvas's fading) and 5 (before the merge) keep theirs: three instead of four.

**Too big:** no. Step 3 is the largest; it is one piece and cannot be shown half. No further cut.

**Risks beyond 69's section 7**
- The last e2e part is near its memory limit; the new folder will probably need one more cut (`CLAUDE.md`'s rule, on a branch of its own).
- One more button in the top bar: the narrow widths are checked in step 2, with pictures from CI.
- New packages come from outside. The SDK runs only in the chat's window, the one page where the key is; its version is pinned.

## 8. The plan

| Step | Content | Tests |
| --- | --- | --- |
| 2 | Migration and rollback; tool route with all checks; the log line; policy and proxy; the page, button, empty states, key's dialog, storage, sign-out; `core.md`'s two texts and `chat.md`. Draft PR | S70-01, 02 (without a provider), 04 (the route), 06, 07; **full run** |
| 3 | The loop, subject, answers, limits, «Stop», problems. **First the SDK's size:** above 150 KB compressed I stop and report | S70-02, 03 (the subject), 04, 05; no full run (section 7, 10) |
| 4 | Links, «Show on canvas», history, copying; pictures light, dark and narrow | S70-03, 05; **full run** |
| 5 | Help, portfolio, decisions D-115 and AD-55 (both free), the notes, the guide rebuilt; **full run**; Łukasz's steps; stop | the help's tests |

**Łukasz's steps at the end,** one at a time: the chat on the demo and the example (laptop); backup, dry run, migration, backup; his command to merge; the variable on Vercel;
the check on `dev` and his own model (D-S1 a); the tag.

The migration only lifts one "not null". The code that is on `dev` today keeps working after it.

## 9. Good to know before step 5

- If you have a Max, Ultra or Team plan, it includes monthly API credits: claude.ai → Settings → Billing → «API credits». They must be claimed once, and the linked account cannot be changed
  by yourself later.
- Make the key for one workspace, with an end date and a spend limit. Never into a prompt, a message or the repository.

## 10. What was not checked

- The SDK's size, the readable 401, bringing the main window forward (steps 3 and 4).
- The real answers' quality and cost: only Łukasz's questions show them.
- Whether `infomapper-dev` has had any migration after slice 65's: the dry run in step 5 shows it.
- `npm run lint`, `typecheck` and `npm test` were not run: only documents changed.

## 11. Step 1's acceptance

Łukasz, 26 December 2026:

- **D-S1 a, D-S2 a, D-S3 yes.** One addition to `docs/agent-guide/chat.md`, at the end of «The question»: the model may have changed since an
  earlier answer, so a question about the present state is read again. It is in Q3's text above.
- **Section 7's ten corrections and section 2's changed proposals are accepted** for building; they are quoted in full for approval at the closing.
- **Three full runs** (steps 2, 4 and 5), none in step 3.
- **The note under AD-53 about the call log** is corrected at the closing: the guide's calls are logged too, without a workspace.

## 12. Step 2: what was built, and what differs

Built as section 8 says, without a conversation: with a key connected the window says that asking comes with the next step (this branch only).

| What | Differs | Why |
| --- | --- | --- |
| The route's order | "not a member" (404) comes before "organization locked" (403) | a person who is no member learns nothing about the workspace |
| A tool call without a session | the proxy answers it, with the route's own reason `signed_out` | the proxy sees it first; an empty 401 could not be told from "someone else is signed in" |
| «Ask the agent» on an open window | brings it forward as it is; loads it again when it is another person's, signed out or turned off | another person may have signed in meanwhile |
| Agent access turned on elsewhere in this browser | the window that says it is off goes on by itself | it has nothing to lose, and waiting for a reload is confusing |
| «Open Settings», «Use your own AI tool» | open a tab of their own; the second arrives with `?open=access-tokens`, which opens the person's tokens once | nothing may lead out of the chat's document; the token dialog uses server actions |
| A browser without storage | «Remember on this device» can be ticked; the window then says that this browser keeps nothing | whether it does is known only by trying |
| The window's bar | «Settings» only | «Conversations», «Copy as Markdown» and «New» have nothing to act on before steps 3 and 4 |
| «Someone else is signed in …» | not shown yet; the route already refuses | the window learns it from a tool call, which comes in step 3 |
| The top bar with a working context | the context, Undo and Redo keep a least width (134 px, 122 px up to 1,000 px); the switchers give the rest; the bar's gaps are 6 px instead of 10 up to 1,300 px (before: up to 1,000) | with one more button the label ran 33 px past its button at 800 px (S16-08), and then a long organization name kept 172 px instead of 180 at 1,280 px (S38-02) |

**Model checks:** none changes, goes or is added. **Not run on `infomapper-dev`:** the migration.

**A local trap:** the guards of control styles read `git ls-files`, so they do not see a new file before it is added to git. Two check boxes of the key's dialog
passed on the laptop and failed in CI. For new files, run `npm test` after `git add`.

**The full runs of step 2**

| Run | Commit | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| [52001908707](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/52001908707) | first push | 1,380 | 2: S16-08, S70-04 | 17 |
| [52005409733](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/52005409733) | `20000be0` | 1,381 | 1: S38-02 | 17 |
| [52010437759](https://github.com/LukaszWolski-DA/infomapper-app/actions/runs/52010437759) | `7ae405a7`, with `dev` at `0570770a` | 1,381 | 1: S60-01, a race in the test | 17 |

- The failures of the first two runs came from this step and are fixed.
- **S60-01 is a race in the test, open.** The toast "opened in its own window" shows for 2.2 seconds; the test looks for it only after the new window's canvas has loaded.
  In the traces of both failures it looked 2.29 and 2.31 seconds after the click. It passed in this step's first two full runs and in the heap cut's; on its own afterwards it failed
  in 1 of 3 rounds (run 52012909472). The test's length did not change with this slice (8 to 9 seconds, 9 to 10 without it). The remedy is to record the page's toasts (slice 9's
  `recordToasts`). The spec is not on section 5's list, so it is reported and not changed.
- **Heap:** part 27 reached 2,091 MB in the second run and was cut at `slice-66` on `chore/e2e-part-27-heap`
  ([pull request 204](https://github.com/LukaszWolski-DA/infomapper-app/pull/204), clean full run 52008086324: 1,364 passed). In the last run the highest part is 1,685 MB.

## 13. Step 3: the conversation

**Step 2 is accepted** by Łukasz, 27 December 2026, with every difference of section 12. Two small things came with it:

- **S60-01** records the page's toasts instead of looking for one ([pull request 205](https://github.com/LukaszWolski-DA/infomapper-app/pull/205), test code only):
  10 of 10 rounds passed (run 52076600973), merged into `dev` and `dev` into this branch.
- **The chosen model** is remembered in this browser per person, apart from the key (`src/ui/chat-model.ts`), without «Remember on this device» too. Removing the key
  and signing out leave it; a browser that keeps nothing falls back to the default.

**The SDK's size** (minified and compressed, measured with esbuild): the whole of `@anthropic-ai/sdk` 1.25.0 is 104 KB; the part for messages, which the window loads, 44 KB; the
Markdown reader with tables 18 KB. The bar was 150 KB.

**What one question sends**, word for word: [slice-70-transcript.md](slice-70-transcript.md), made by `npx tsx scripts/chat-transcript.ts` from the app's own code.

| What | Differs from the record, or was left open | Why |
| --- | --- | --- |
| The tools' answers | carry, beside the text, the id, kind and name of every element the text names; the window keeps them, the provider never gets them | an answer's link must be checked against what the tools gave, and shown with InfoMapper's name |
| A link to an element | shows InfoMapper's name, not the agent's words | the agent's words could name something else than the link leads to |
| Names over the channel | the main window sends the selected elements' names, not only their ids | the chat's window holds no model; the same browser, the same person |
| A selected frame | stands for its cards; a note, a label and a bundle of lines are no selection | they are not elements the tools know |
| The limit of new reading | measured as the growth of what each request reads since the question's first, plus an estimate (bytes / 3) of answers the provider has not counted yet | the conversation before the question, read again with each request, is no new reading |
| At the limit | the agent is told once; when it asks for more, the next request forbids reading | otherwise a question could go round without end |
| A provider that is overloaded or fails (5xx) | asked twice more by the app, after 1 and 3 seconds, only before an answer began; the SDK's own silent repeats are off | the SDK would wait as long as the provider says, with nothing shown |
| Another model when one declines | not used | it would answer with a model the person did not choose |
| An answer stopped or broken off | its text stays and is sent with the next question; without any text the question leaves what is sent, and stays in the window | the conversation the provider gets may only grow |
| «Prepare a change list» | on the newest answer only | "this" means the newest answer |
| The suggested questions | shown before the first question only, and sent at a click | below a conversation they take the room of the answer |
| A changed key or model | the problem's box then offers «Try again» | the question can be asked again only then |
| `e2e/base.ts` | fails any test in which a page other than the chat's reached the provider | the policy's promise, checked in every spec |

**New small texts, for approval:** a step whose tool refused: «Asked for something the model does not have»; an answer that read nothing: «Answered without reading the model»;
an organization locked while the window is open: «Your organization is locked» / «Open one of its workspaces in the main window and enter the organization's password, then try
again. Your question is kept.» And «Try again» beside «Open the provider's console» and on «The agent was turned off in this workspace», which had no button.

**Model checks:** none changes, goes or is added. **Help, the portfolio and CLAUDE.md** follow at the closing (step 5).

**Step 3's checks** (no full run, as ordered)

| Check | Result |
| --- | --- |
| Three rounds of slice 70's specs, run 52079277568 | 31, 31 and 30 of 32: S70-02 read the model's list as a native select (the test), and S70-04 showed a bug of the app, fixed: two reads at once were listed in the order they ended, not the order asked |
| Three rounds of slices 60, 65, 70 and S69-06, S69-07, run 52080537389 at `a5dd152b` | 55, 55 and 54 of 55: in S70-05 the click on «Close» closed the window before Playwright had reported it, a race in the test, fixed |
| Ten rounds of S70-05 after that, run 52081806142 at `bc4af782` | all pass |
| CI on `bc4af782` | check, migrations and smoke pass |

The rules and the seven tools are sent on every request (about 8,000 and 8,400 characters), from the provider's cache after the first.

## 14. Step 3b: a canvas's elements, the repeated tokens, and a trial with a real key

**Step 3 is accepted** by Łukasz, 27 December 2026, with every difference and the new texts of section 13, and with two corrections.

**A canvas goes with its cards.** The subject block of a canvas has its id and name, up to 50 elements by kind, id and name, and the number of further ones; a project's has its id
beside its name. The line «About …» is unchanged.

| What | How |
| --- | --- |
| Which elements | the cards of the open canvas: entities, facts, dimensions, source tables, requirements; those in a collapsed frame too. No rows, notes, labels or frames. A concept has no card on a canvas |
| Their order | entities, facts and dimensions together, then source tables, then requirements; within each by name, then id. Where a card stands changes nothing, so the same canvas gives the same block |
| Above 50 | the first 50 in that order go by name, so on a large canvas the tables and requirements are the ones only counted |
| Links | the elements become known, so an answer may link to them; the canvas's and the project's own ids do not |
| «Stay with this» | holds the canvas with the cards it had when it was held |
| Where | `canvasElements` in `src/app/_panels/agent-elements.ts`, `mainView` and `subjectBlock` in `src/domain/chat/subject.ts`; no new read on the server |

chat.md's paragraph about the subject, which replaces the one quoted in section 1:

> Each question begins with a block `<subject>`, written by InfoMapper, not by the person. It holds today's date, the workspace's name, and what the person has in front of them:
>
> - a selection: the selected elements;
> - a canvas: its id and name, and the elements that have a card on it, without their attributes and columns;
> - a project: its id and name only. Read what lies on it in the section `projects` of `get_model_export`;
> - the whole model.
>
> A selection and a canvas come with up to 50 elements by kind, id and name; `more` is the number of further ones. No tool lists the elements of one canvas: when `more` is above 0 and the question is about all of them, say which part you answered for.

Two sentences below it say «elements' ids» instead of «ids», and that a canvas and a project have no link. The [transcript](slice-70-transcript.md) has a second question, about a canvas, in part 4.

**The repeated tokens** left the list of steps. «{total} tokens» is a button when some were repeated: its tooltip, and the line it opens beside it, say «{n} of these were repeated
from earlier steps, at a lower price.» Without repeated tokens it is plain text.

**Step 3b's checks** (no full run, as ordered)

| Check | Result |
| --- | --- |
| Three rounds of slice 70's specs, run 52083629529 at `bf40a173` | 33 of 33 in each |
| CI on `bf40a173` | check, migrations and smoke pass |

### A trial with a real key, on the demo

About 20 minutes, on the laptop. It uses the demo data only, never KB. The key is typed into the chat's window and nowhere else, and is **not** remembered.

**Before you start:** a key from Anthropic's console that belongs to one workspace of your account, best with a spend limit on that workspace. Do not paste it into a chat, a file or a
command. Use **Windows PowerShell from the Start menu**.

**A. Start**

1. Go to the project:
   ```powershell
   cd C:\Users\Lukas\Desktop\Lukasz\infomapper-app
   ```
2. Look at the branch:
   ```powershell
   git status -sb
   ```
   *You see* `## slice/70-agent-chat...origin/slice/70-agent-chat` in the first line.
3. Start the demo with agents on, from fresh demo data (it replaces only `.data\demo-db.json`):
   ```powershell
   cmd /c "set INFOMAPPER_AGENT_READ=on&& npm run demo -- --reset"
   ```
   *You see* «Reset … to the demo data.», «Demo on http://127.0.0.1:3001», then «Ready». Leave this window open.
4. In your browser open `http://127.0.0.1:3001` and click «Łukasz». If the start page with the apps comes, click «Open InfoMapper». *You see* the workspace «Retail Co – DWH»; choose it at the top
   if another one is open.
5. Open the tab `Settings`, find «Agent access (read)», tick «Allow agents to read this workspace», click `Turn on`. *You see* «Turned on by …».

**B. Connect the key**

6. Open the project «Customer 360» and its canvas «Customer & orders». Select nothing.
7. Click `Ask the agent` in the top bar (on a narrow window only its speech-bubble icon shows). *You see* a window of its own, «Ask about your model». If the browser blocks it, allow pop-ups for this
   address and click again.
8. Click `Connect a provider`. Paste the key into «API key» (*you see* dots). **Leave «Remember on this device» unticked.** Leave the model «Claude Sonnet 5.6». Tick the consent, click
   `Connect`. *You see* «What would you like to know?» and, above the field, «About This canvas: Customer & orders».

**C. Six questions**

After each one, open the steps above the answer, then mark the question, steps, answer and token count with the mouse, press Ctrl+C, and paste them into a text file for Claude.
Note anything slow or odd. Answers differ in their words each time; what matters is below.

9. **A canvas.** With nothing selected, click the suggested question «Check these together: are keys, relationships and mappings consistent?»
   *You see* «Reading the model…», then an answer that names elements of this canvas without asking which ones you mean. A good answer finds that `Customer.last_order_id` is a copy of the
   order's key on the wrong side, and that `web_users.email` (255 characters) does not fit `Customer.email` (120).
10. **A selection.** Click the card `Customer` on the canvas. *You see* «About Customer» in the chat. Ask:
    > Where does this come from, and what does it feed?

    A good answer: from `customers` (CRM) and `web_users` (web shop); it feeds `Dim Customer`. It says that the second e-mail mapping, from `web_users`, is still a draft.
11. **A judgement.** With `Customer` still selected, ask:
    > Should a customer's e-mail address be the business key? Say what the model shows and what you assume.

    A good answer keeps the labels «From the model» and «Assumption» apart, advises against the e-mail, and points to `customer_number`: its source column `cust_no` is a business
    key in the source, but the attribute is not marked as one here. It sends no list of changes; at most it offers one.
12. **Your language.** Ask in Polish:
    > Co się zmieni, jeśli zmienię typ customer_id?

    *You see* an answer in Polish, with the two labels still in English. A good answer names the copies `Customer Address.customer_id` and `Sales Order.customer_id`.
13. **The change list.** Click `Prepare a change list` under the last answer. *You see* a list of steps to do in InfoMapper by hand. Nothing in the model changes.
14. **The whole model, and «Stop».** Choose `Whole model` above the field and ask:
    > Describe this model area by area.

    When the answer has begun, click `Stop`. *You see* the part that had arrived, and «You stopped this answer.»
15. **The token count.** Point at «… tokens» under an answer whose agent took several steps. *You see* «… of these were repeated from earlier steps, at a lower price.» Click it: the same sentence opens
    beside it.

**D. Finish**

16. Reload the chat's window (F5). *You see* «Ask about your model» again: the key and the conversation are gone, so do this only after you have copied the answers.
17. Close the chat's window. In PowerShell press Ctrl+C, and answer `Y` if it asks.
18. In Anthropic's console look at the usage of that key's workspace and note what the questions cost. Delete the key there if you made it only for this.
19. Give Claude the text file with the answers. It holds demo data only. Check that the key is not in it.

If a problem box appears instead of an answer, copy its title and text too, and go on with its button.

## 15. The trial's result, and two small changes from it

**Step 3b is accepted** by Łukasz, 27 December 2026, and the trial of section 14 is passed, on the demo data with Claude Sonnet 5.6.

| What | Result |
| --- | --- |
| The connection | worked at the first try, with a key of one workspace |
| «Stop» | works |
| The waiting time | acceptable |
| Five answers, checked by Claude against the demo data | the facts and the ids are right, facts stand apart from assumptions, the language follows the question |
| Tokens per answer, three of the five | 84,381, 50,786 and 159,669 |
| The cost | 0.38 dollars for the six questions together |

Two findings of the agent are about our own demo data; they are in `docs/ideas.md`, not in the code.

**Two changes**

1. An answer that read nothing itself says «Used what was read earlier in this conversation» when an earlier answer did read the model; «Answered without reading the model» stays when
   nothing was read before. What counts is what the provider is still sent: a refused read and a question that was taken back count as nothing.
2. In a change list the agent writes each element as a link and leaves the column "Id" out. `change_list.md` is unchanged for outside tools. The new part of `chat.md`:

> ## A list of changes
>
> The part `change_list` holds here too, except for its ids: the window is narrow, and a link carries the id already.
>
> - Leave the column "Id" out of every table, and write no id in the text.
> - Write the element of each row as a link instead. A row that adds something has none: there is nothing to link to yet.
> - «Copy» and «Copy as Markdown» write the id behind every linked name, so the list can still be handed on.

## 16. Step 4: links, marks, conversations and copying

| What | Differs from the record, or was left open | Why |
| --- | --- | --- |
| Which main window answers | the one used last **that shows a canvas**; a home used later is passed over | a home has no canvas and no details panel, so nothing could be selected there |
| A window that does not answer | is left out after 1.5 seconds, and the next one is asked | a window that crashed or was discarded by the browser says no goodbye |
| Bringing the main window forward | only the window that opened the chat, and only when it is hidden | a visible one may lie beside or behind the chat; brought forward, it would cover the chat |
| A concept and a project in an answer | their names, not links | they have neither a card nor a details panel |
| A key between source tables | selects the table that holds the key | its line on the canvas does the same (D-62) |
| A row that a collapsed card or a filter hides | opens in this browser only, for an editor too; «Show on canvas» in a panel still saves it | a click in the chat must never write |
| Which lines are marked | those named, and those between two marked ends. A card named without any of its rows stands for all of them | a flow of tables and entities would otherwise be cards without lines |
| Marked rows | a light fill and a bar at the row's edge, in the logical model's colour | the fading alone does not say which row of a card is meant |
| The end of the marks | also ×, «Show all», Focus, the Changes view, a link in the chat, and Escape in the chat's window | the three uses of the fading exclude each other; after the button the keyboard is in the chat's window |
| «{n} of {m}» | concepts, projects and source systems are not counted | no canvas can show them |
| An answer's elements | those it links, each once; one named without a link is not marked | only links are checked |
| The limit of the conversations | 50 per person and workspace, and 10 MB together; the oldest go, never the one just written | the record left it open |
| The same conversation gone on with in two windows | becomes two | neither window's answers are lost |
| A conversation deleted in another window | stays readable in this one, is not written again, and says so | «Delete» must hold |
| A question without any answer | is not kept | there is nothing to go on from |
| What is kept of the reading | the number of steps, not their words | the words can hold what was searched for |
| Without a key | «Conversations» opens, a conversation can be read, copied and deleted; the question field needs a key | they are the person's |
| Without agent access | the conversations cannot be reached; they stay in the browser | the window shows nothing of the workspace then |
| «Copy» | an id the agent wrote as plain text and InfoMapper never gave becomes «(unchecked id)» | only checked ids are written |

**New texts, for approval**

| Where | Text |
| --- | --- |
| The canvas's bar of view states | «Marked by the agent»; its tooltip «Everything the agent's answer did not name is faded. Escape ends it.» |
| No canvas | «InfoMapper shows no canvas now. Open one there, then try again.» |
| The limit | «The newest 50 are kept, together up to 10 MB. Older ones are removed by themselves.» |
| Deleted in another window | «This conversation is no longer kept in this browser. What you add to it ends with this window.» |
| Copied, in place of an id that was not checked | «(unchecked id)» |

The other texts are those accepted in slice 69's section 6.

**The canvas's bench** (`S70-03-bench.spec.ts`, in every full run): “Performance test”, moved and zoomed for 4 seconds, three times each in turns, on GitHub's runner with the
development server (run 52090604472). The medians:

| | Nothing faded | The agent's marks | Focus |
| --- | --- | --- | --- |
| The page's work per frame | 10.7 ms | 11.3 ms | 11.2 ms |
| of it style and layout | 0.73 ms | 0.70 ms | 0.71 ms |
| Frames in 4 seconds | 244 | 244 | 244 |
| Elements in the canvas | 4,973 | 5,030 (19 cards lit) | 4,994 (4 cards lit) |

No commit of the canvas, the Overview or the fading while moving, in any of them. So the marks cost what Focus costs, about half a millisecond a frame against no fading, and no
frame. It was not measured on the laptop, nor in the measurement build with a visible Chrome.

**Model checks:** none changes, goes or is added: selecting, marking and copying change nothing a model can hold.

**Step 4's checks**

| Check | Result |
| --- | --- |
| Slice 70's specs and the earlier ones of what the marks touch (slices 04b1, 06a, 38, 47; S4P-12, S7B-14, S7B-15, S10A-09), run 52090604472 at `4929d07e` | 131 of 131 pass |
| The full run 52092740800 at `1917cea2`, which contains `dev`'s head | 1,411 passed, 0 failed, 17 skipped, no expected failures; 18 min 32 s from start to end; the longest part 16 min 32 s (part 1) |
| The parts' memory | highest 1,684 MB (part 28, which holds this slice) and 1,662 MB (part 12): none above 1,700 MB, so no part was cut |
| CI and Schema on `1917cea2` | pass |

## 17. Step 5: the closing

**Step 4 is accepted** by Łukasz, 27 December 2026, with every difference and the new texts of section 16. The broken long name at 390 px stays.

| What | How |
| --- | --- |
| «Prepare a change list» | not offered under an answer that came from that button, in a kept conversation too; offered again under the next answer |
| Help | the guide «Asking the agent» (chapter K, before «Connecting your own AI tool (MCP)»), its place in the example: «Overview: logical model» with `Rental.price` selected. Both topics are absent while `INFOMAPPER_AGENT_READ` is off |
| The «?» in the chat's window | beside «Agent» and beside «Provider and key». It names the topic but has no «See example →», since that would lead out of the page: «The whole topic is in the help of InfoMapper's main window, under “People, roles and settings”.» |
| Slice 69's left-out words | the box «Agent access (read)» and its dialog name the chat beside people's own tools |
| The portfolio | the card «Your own AI agent» and InfoMapper's Next name the chat, as in build |
| The decisions | D-115, AD-55, notes under D-114, AD-48, AD-52, AD-53 and AD-54 |

**Model checks:** none changes, goes or is added. A conversation holds nothing of the model that a check reads.

**The agent guide:** rebuilt, unchanged. The rules did not change in this step.

**Step 5's checks**

| Check | Result |
| --- | --- |
| The full run 52100666865 at `6468ee91`, which contains `dev`'s head | 1,413 passed, 0 failed, 17 skipped, no expected failures; 20 min 37 s from start to end; the longest part 15 min 48 s (part 1). Only documents changed after it |
| The full run before it, 52098546049 at `c2a092b5` | 1,411 passed, 2 failed: the new `S70-08` waited for a sign a new window never gives, and `S48-01` did not know the chat's two «?». Both were the tests' own; corrected, they passed 3 of 3 rounds (run 52100044254) |
| The parts' memory | highest 1,683 MB (part 28, which holds this slice). It had 1,708 MB in the run before: above 1,700 MB once and not in two runs in a row, so no part was cut |
| `ui:check` alone: the chat's window, its «?», its dialog, chapter K's help, the agent access box; 1,280 to 1,920 px light and dark, some at 390 px | no finding |
| Typecheck, lint, unit tests on the laptop | pass; 3,713 tests, 34 skipped (they need Postgres or a measurement) |
| CI and Schema on `6468ee91` | pass |

### Łukasz's steps

Do the parts in this order: **A** before the merge, **B** when A is good, then the merge (on your word), then **C** and **D**, and last the tag.

**Before you start.** Every command is for **Windows PowerShell from the Start menu** (Start → type `PowerShell` → Windows PowerShell), not from inside the Claude app. Copy one block at a time, press
Enter, and compare with what you should see. If you see something else, stop and give Claude the text.

### A. A short trial on the demo, before the merge (about 10 minutes, your key, demo data only)

1. Go to the project:
   ```powershell
   cd C:\Users\Lukas\Desktop\Lukasz\infomapper-app
   ```
2. Look at the branch:
   ```powershell
   git status -sb
   ```
   *You see* `## slice/70-agent-chat...origin/slice/70-agent-chat` in the first line.
3. Start the demo with agents on, from fresh demo data (it replaces only `.data\demo-db.json`):
   ```powershell
   cmd /c "set INFOMAPPER_AGENT_READ=on&& npm run demo -- --reset"
   ```
   *You see* «Demo on http://127.0.0.1:3001», then «Ready». Leave this window open.
4. In Chrome open `http://127.0.0.1:3001` and click «Łukasz». If the page «InfoLabs apps» comes, click `Open InfoMapper`. *You see* the workspace «Retail Co – DWH»; choose it at the top if another is open.
5. Open the tab `Settings`, tick «Allow agents to read this workspace», click `Turn on`. *You see* «Turned on by …».
6. Open the project «Customer 360» and its canvas «Customer & orders». Select nothing. Click `Ask the agent` in the top bar (on a narrower window only its
   speech-bubble icon, left of the «?»). *You see* a window of its own, «Ask about your model».
7. Click `Connect a provider`. Paste your key, tick «Remember on this device» (this time yes, so that step 15 shows its removal), leave «Claude Sonnet 5.6», tick the consent, click `Connect`. *You see* «What would you
   like to know?».
8. **A question about a canvas.** Click «Check these together: are keys, relationships and mappings consistent?». *You see* «Reading the model…», then an answer about this canvas in which the elements' names are links.
9. **Two links.** Put the two windows side by side. In the answer click the name of an entity on the canvas, then the name of an attribute. *You see* in InfoMapper first the card selected, then the attribute's row, each with its
   details on the right. The chat stays as it was.
10. **«Show on canvas»** under the answer. *You see* the canvas fade except for what the answer names, «Marked by the agent» in the bar above the canvas, and in the chat «… of … are on this canvas. Escape ends it.» Press Escape.
    *You see* the canvas as before.
11. **A change list.** Click `Prepare a change list`. *You see* steps to do by hand, with names as links and **no ids**, and no second button `Prepare a change list` under it.
12. **«Copy»** under that list, then paste into Notepad. *You see* the same steps, each element with its id in brackets.
13. **A conversation opened again.** Reload the chat's window (F5), click `Conversations`, click your question. *You see* the same questions and answers, and «From …. The agent reads the model again when you go on.»
    Click one of its links. *You see* the element selected in InfoMapper.
14. **The «?»** beside «Agent» at the top of the chat. *You see* a short explanation and where the whole topic is. In InfoMapper open `Help`, chapter «People, roles and settings», «Asking the agent», and read it.
15. **Signing out.** In InfoMapper: your menu at the top right → `Sign out`. *You see* in the chat «You are signed out of InfoMapper». Close the chat. Sign in again as in step 4, open the canvas and `Ask the agent`. *You see*
    «Ask about your model» and `Connect a provider` again: the key is gone. `Conversations` still lists your question.
16. Close the chat. In PowerShell press Ctrl+C, and answer `Y` if it asks.
17. Tell Claude what differed. The key never goes into the message.

### B. The migration on infomapper-dev, after A and before the merge (about 5 minutes)

It changes one thing: a line of the agents' call log may stand without a token. No table is added, no row is changed. **The code on `dev` today works with the migrated database:** it always writes a token, so nothing on the preview changes.
Claude does not open any of these files; you compare them by counts.

1. The same PowerShell folder and branch as in A, steps 1 and 2.
2. The first backup:
   ```powershell
   npm run pg:backup
   ```
   *You see* «written: .data\backups\pg\kb-…», then «Rows per table» with a total.
3. The dry run:
   ```powershell
   npm run pg:migrate -- --dry-run
   ```
   *You see* «… applied before, 1 to apply (dry run: nothing is applied).» and exactly one line, «would apply 20261226120000_agent_chat_calls.sql». If there is another line, or none, stop.
4. The migration:
   ```powershell
   npm run pg:migrate
   ```
   *You see* «Applied 20261226120000_agent_chat_calls.sql».
5. The database against the code:
   ```powershell
   npm run schema:check -- --existing
   ```
   *You see* that the schema matches the domain, with Row Level Security on every table.
6. The second backup:
   ```powershell
   npm run pg:backup
   ```
   *You see* the same as in step 2, with a newer file.
7. Compare the two newest backups by counts only. Copy all lines at once:
   ```powershell
   $two = Get-ChildItem C:\Users\Lukas\Desktop\Lukasz\infomapper-app\.data\backups\pg\kb-*.json | Sort-Object LastWriteTime | Select-Object -Last 2
   $a, $b = $two | ForEach-Object { , (npx tsx scripts/kb-counts.ts $_.FullName | ForEach-Object { $_ -replace 'made in \d+ ms', '' }) }
   $two.Name; "Lines: $($a.Count) and $($b.Count)"
   $diff = Compare-Object $a $b
   if ($a.Count -lt 10) { "Not counted: stop and tell Claude." } elseif ($diff) { $diff | Format-Table -AutoSize -Wrap } else { "The counts are the same." }
   ```
   *You see* the two files' names, two equal numbers of lines and «The counts are the same.» If you worked in your model between the two backups, some counts differ by what you changed.
8. Tell Claude «migrated, the counts are the same».

**Taking it back,** if it is ever needed: first turn `INFOMAPPER_AGENT_READ` off on Vercel if it is on, then
```powershell
npm run pg:backup
```
```powershell
npx tsx scripts/pg-rollback.ts 20261226120000_agent_chat_calls
```
It deletes the chat's lines from the call log (none before part D) and nothing else. If the slice is merged by then, its merge commit is reverted afterwards through a pull request (AD-52's note).

### C. After the merge: turning it on for `dev` on Vercel (about 5 minutes)

Not before B: without the migration the chat could not read. The variable turns on everything agents have: the button and the chat, the box «Agent access (read)» in the Settings, `Access tokens…` and the two help topics.
Every workspace starts with agent access off.

1. Open `https://vercel.com`, project `infomapper-app-dev`, `Settings` → `Environment Variables`.
2. Add a variable: Key `INFOMAPPER_AGENT_READ`, Value `on`; only the environment **Preview**, and as its branch **`dev`**. Save. *You see* it in the list with «Preview» and «dev».
3. A variable reaches only a new deployment. `Deployments` → the newest one of the branch `dev` → its menu `⋯` → `Redeploy` → confirm. *You see* a new deployment that becomes «Ready» after some minutes.
4. Open `https://infomapper-app-dev-git-dev-lukaszs-projects-9ffbc132.vercel.app` and sign in. *You see* `Ask the agent` (or its
   speech-bubble icon) in the top bar of a workspace.

Outside AI tools (Claude Desktop, VS Code) still do not reach this address: Vercel's protection answers first (slice 69, D-S2).

### D. Your own model on `dev`, before the tag (about 15 minutes, your key)

**The answers hold your model's names. Give them to Claude in the chat only; nothing of them goes into the repository, a pull request or an issue.** What the agent reads goes to Anthropic, under your account.

1. In your own workspace: `Settings` → tick «Allow agents to read this workspace» → `Turn on`. *You see* «Turned on by …».
2. Open one of your canvases, then `Ask the agent`. In the chat's window press F12 and choose the tab `Console`. In its field `Filter` write:
   ```text
   Content Security
   ```
   Keep it open during the next steps. *You see* no line. If one appears, copy it for Claude.
3. `Connect a provider`, with your key; remember it or not, as you like. *You see* «What would you like to know?».
4. **Question 1, nothing selected:**
   > Check these together: are keys, relationships and mappings consistent?
5. **Question 2, with one of your entities selected:**
   > Where does this come from, and what does it feed?
6. **Question 3, a judgement you know the answer to,** for example about a business key or a grain. Use your own words.

   After each: click one link and `Show on canvas`. *You see* the right card or row, and the right cards marked. Is every fact right? Did it leave out something important?
7. In the browser's other tab do the same check of the console once on the main window: F12, `Console`, the same filter, then open a canvas and a document. *You see* no line.
8. `Settings` → «Agent access (read)». *You see* under «Last reads» the tools and times, with «Chat in InfoMapper», and never a question.
9. Give Claude the three answers, your judgement of each, and what the provider's console shows as the cost. Then say whether the slice is accepted; the tag comes after that.

## 18. Łukasz's trial, the migration, the approvals, and one fix before the merge

**Part A, the trial with a real key on the demo:** passed, 27 December 2026. Links select; «Show on canvas» marks and ends; the change list has links in the window and ids in the copy; conversations stay after a reload
and after signing out; the key goes at sign-out. The copied change list was checked against the demo data: all seven ids are right.

**Part B, the migration on `infomapper-dev`:** done by Łukasz, 27 December 2026: the first backup, the dry run, `20261226120000_agent_chat_calls.sql` applied, the schema check, the second backup; the counts are the same.

**Approved as quoted**, 27 December 2026: D-115; AD-55 with D-T2 to D-T12; the notes under D-114, AD-48, AD-52, AD-53 and AD-54; the new texts of step 5.

**One fault from the trial, fixed before the merge:** the agent writes `<br>` inside a table's cell, and the window showed it as text.

| What | How |
| --- | --- |
| In the window | exactly `<br>`, `<br/>` and `<br />`, in any case, are a line break, in a cell and elsewhere. `<br onclick=…>`, `</br>` and every other tag stay text, as does `<br>` in code |
| «Copy» and «Copy as Markdown» | a break is `<br>` in a table's cell, without a backslash; elsewhere Markdown's line break (a backslash at the line's end, as before), and nothing at a paragraph's end |
| The agent's instructions (`chat.md`) | «A cell holds one short thing. Several changes to one element are rows of their own, not lines in one cell.» |
| Where | `src/domain/chat/markdown.ts`, `src/domain/chat/copy.ts`; the note under AD-55 |
| Tests | `markdown.test.ts`, `kept.test.ts` (both copies), `S70-05-history.spec.ts` (the window and both buttons) |

No full run for it (Łukasz): slice 70's own specs, CI and Schema.

## 19. The merge, the check on `dev`, the acceptance and the tag

- **The merge:** pull request 203 into `dev` on 27 December 2026, merge commit `416b2428`. Slice 70's specs passed before it (49 of 49, run 52117134327 at `2b3e7dc7`);
  `dev`'s own CI and Schema and Vercel's deployment of the merge commit succeeded.
- **Part C:** done by Łukasz, 27 December 2026: `INFOMAPPER_AGENT_READ` is on for the preview of the branch `dev`.
- **Part D:** done by Łukasz, 27 December 2026, on his own model with Claude Sonnet 5.6. The chat, the links, «Show on canvas» and the policy work there. The answers were checked outside this
  repository: their ids and facts are right. Three questions, one of them about the whole model, used about 1 million tokens; the cost is not read yet. Nothing of the model or the answers is
  recorded here.
- **Accepted** by Łukasz, 27 December 2026.
- **The tag** `slice-70`, annotated, is on `416b2428`, the slice's own merge commit.
- **Later:** what the trials showed is in `docs/ideas.md` («Left by slice 70»), what nobody has tried in `docs/known-limitations.md`. The portfolio's texts say «in build» until production.
