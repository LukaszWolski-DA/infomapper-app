# Slice 70 – Ask the agent: the chat about the model

Status: **ready for step 1** (26 December 2026). Second half of stage 4 of the agent roadmap; cut from slice 69 by D-S1. Everything a person sees was
decided on 26 December 2026: the acceptance criteria (11:51), D-S4 to D-S7 (accepted with step 1 of slice 69), and the final words
in section 6 of `docs/prd/slice-69-acceptance.md`. **Path: full, one small migration.** Branch `slice/70-agent-chat`, from `dev` (`a0a31a9d` or later); slice 69 and its
follow-up fix are merged and tagged. PRD file `docs/prd/slice-70-agent-chat.md`; step 1 writes `docs/prd/slice-70-acceptance.md`.

**Already in the repository, and part of this PRD:**

- `docs/prd/slice-69-agent-chat.md`, sections 2.1 to 2.7 and 2.9: what to build;
- `docs/prd/slice-69-acceptance.md`: section 2 (Q1 to Q8: facts and recommendations), D-T2 to D-T12, section 6 (the words), section 7 (risks);
- `docs/prototype/infomapper-chat-prototype.html`: the look and the flow.

Where they disagree: this PRD, then the acceptance document of slice 69, then the PRD of slice 69, then the prototype.

The laptop has 8 GB of RAM: no e2e spec, part or dev server on it. The repository is public: nothing from the client's workspace KB in code, tests, docs
or commit messages. **No API key, real or once valid, in code, tests, logs, docs or a prompt.** Nobody but Łukasz calls Anthropic.

## 1. Acceptance criteria (accepted; numbers of their own)

- **AC-1** «Ask the agent» opens the chat in a window of its own, one per workspace; a second click brings the same window forward.
- **AC-2** The switch «Agent access (read)» covers the chat too; off by default, turned on by an Owner or an Admin; off means nothing goes out.
- **AC-3** The key goes only from the browser to Anthropic; forgotten when the window closes unless remembered; can be removed; never on our server.
- **AC-4** The subject is always shown and follows the selection; «Stay with this» holds it.
- **AC-5** Read only, with the person's rights, by InfoMapper's modelling rules; facts apart from assumptions; a change list only on request.
- **AC-6** An element's name selects it in the main window; «Show on canvas» marks a flow.
- **AC-7** History only in this browser; delete one, delete all, copy.
- **AC-8** Each problem has a plain text and a next step; the question is not lost; tokens under each answer, no prices.
- **AC-9** The chat works online, on `dev`.

## 2. Decided

- **D-S4** The count under an answer is the whole count; the steps say how much of it was repeated at a lower price.
- **D-S5** Signing out deletes the remembered key and keeps the conversations.
- **D-S6** «Ask the agent» is in the top bar beside «Help», on every InfoMapper page; an icon only on narrow windows.
- **D-S7** One question: at most 25 steps and about 150,000 tokens of new reading (D-T7); then the agent answers from what it has and says so.
- Models: Haiku 5.5, Sonnet 5.6 (default), Opus 5.6. Provider: Anthropic; OpenAI is drawn disabled, «Coming later».

## 3. New since slice 69's step 1

1. **The policy opens to Anthropic on the chat's page only.** `connect-src` gets `https://api.anthropic.com` in the answer of the chat window's page and nowhere
   else. Every other page stays as AD-54 has it, so a script on another page that read a remembered key could not send it even there. It is a
   parameter of the one pure function in `src/domain/csp.ts`, with its test.
2. **The rules know where they are read.** `core` says «You do not see what is selected on the screen», which is false in the chat. The sentences that
   depend on the place (the selection, the access token, «call `list_workspaces` first») come apart from the rest: one text for outside tools, one for the
   chat. One source, no second copy of the rules. The chat gets `core` with every conversation and reads other parts with `get_modeling_guide`.
3. **What the chat adds to the rules**, and nothing more: the window's workspace, that the subject comes with each question and is a hint, not a
   limit; how to write a link to an element; that tables and short lists are shown.
4. **A question's subject may be large.** At most 50 elements go with it by kind, id and name; the rest as a number.
5. Acceptance on the demo (26 December) showed the rules working in Claude Desktop. The chat must answer the same two questions as well.

## 4. Steps

Stop after each; wait for Łukasz. Tests and CI use a stub of the provider (D-T12).

1. **A short reconnaissance.** Copy this PRD. Check that sections 2 and 3 of slice 69's record still hold on the new `dev`; answer section 6; write the plan. No code.
2. **The server's part and the window without a conversation** (4a, first half): the tool route with its checks, the migration with its rollback, the log line «Chat in InfoMapper»;
   the page, its policy, the button, the empty states, the key's dialog, storage. Draft PR, full run.
3. **The conversation** (4a, second half): the loop, the subject, answers, limits, «Stop», every problem. The SDK's size measured; above 150 KB compressed, report before going
   on. Full run.
4. **Links, marks and history** (4b), copying; pictures from CI, light and dark, narrow; full run.
5. **Closing:** help topic «Asking the agent» and the «?»; the words left out of slice 69; the portfolio; D-115 and AD-55 (check that they are free), notes under D-114, AD-54,
   AD-48, AD-52, AD-53; `docs/agent-guide` rebuilt; full run; Łukasz's manual steps, one at a time: backup, dry run, migration, backup; the variable
   `INFOMAPPER_AGENT_READ` on Vercel; his own key; the chat on the demo's data, then on his model. **Stop.** Merge only on his command, then his check on `dev`, then the tag
   `slice-70`.

**Order of the online steps:** the migration runs before the merge, as always. The variable is set last, after the merge; until then nothing of the chat shows
on `dev`.

## 5. Acceptance criteria for the tests

| ID | Criterion |
| --- | --- |
| S70-01 | AC-1, AC-2: one window per workspace; switch off: no call to a tool or the provider; without the variable no button and no route. |
| S70-02 | AC-3: with a stubbed provider the key is in no request to our server, no stored history, no copied text, no address; gone after closing and reloading; remembered, then removed; deleted at sign-out; not given to another person. |
| S70-03 | AC-4, AC-6: the subject follows and stays; two main windows; a link selects; an invented id is no link; «Show on canvas» writes nothing. |
| S70-04 | AC-5: every check of the tool route (Q4's table); another workspace refused; an answer with HTML, an image and an outside address loads nothing. |
| S70-05 | AC-7, AC-8: every problem, a cut-off stream, «Stop», both limits; the question is kept; history opened, continued, deleted; a browser without storage. |
| S70-06 | The policy: the chat's page may reach Anthropic's address and no other; every other page may not. |
| S70-07 | Contract: a call without a token on both adapters; the migration and its rollback. |

**Quality of the answers** is no CI test: before the merge Łukasz asks on the example and on his own model, and Claude judges by the rules.

## 6. Questions for step 1

- **Q1** Does the policy of one page work as section 3.1 says when the person navigates inside the window without a full load? The chat's window should have no way to
  another page in the same document.
- **Q2** How is `core` split by place so that the guide's test still covers all of it, and what does an outside tool read then, word for word?
- **Q3** The chat's own instructions in full, in English, for Łukasz and Claude to read before step 3.
- **Q4** Current facts of Anthropic's API that changed since slice 69's step 1, and the SDK's current version.
- **Q5** What in this PRD is wrong, too big or too expensive; the earlier specs touched; the plan.

## Not in this slice

OpenAI or another provider; a relay of the key; OAuth; rules per organization, workspace or project; recording decisions; changing or proposing changes in the model; prices;
history on another device; slice 68's checks.
