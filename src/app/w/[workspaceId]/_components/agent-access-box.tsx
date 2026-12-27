"use client";

// «Agent access (read)» in a workspace's Settings, after Process (slice 65, step 3b; prototype 23's `AGENT.settingsBox`):
// the switch that lets agents read the workspace through people's tokens. Turning it on asks first; turning it off is
// immediate and always possible for an Owner or an Admin, also in an archived workspace (AD-52). The page draws it only
// while this server takes agents (`agentBoxView` answers null otherwise); the help's example shows a sentence only.

import { useCallback, useState } from "react";
import { switchAgentReadAction } from "@/app/_actions/agent-access";
import { AccessTokensDialog, TOKEN_TEXTS } from "@/app/_components/access-tokens";
import { useAction } from "@/app/_components/use-action";
import type { AgentBoxView } from "@/domain/agent/view";
import { Button } from "@/ui/components/button";
import { CHECK_LABEL } from "@/ui/components/check";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { HelpLink } from "@/ui/help-link";
import { HelpTerm } from "@/ui/help-term";
import { inviteDate } from "@/ui/invite-date";
import { LocalMinute } from "@/ui/local-minute";
import { BOX, BOX_TITLE } from "./settings-form";

export const AGENT_TEXTS = {
  title: "Agent access (read)",
  lead: "Lets AI agents read this workspace's model, with the rights of the person who asks: the chat “Ask the agent”, and people's own AI tools through an access token. Agents only read: they never change the model.",
  example: "The help's example is always open to agents: it holds no client data. Anyone can try the chat or their own AI tool on it.",
  allow: "Allow agents to read this workspace",
  notYou: "Only an Owner or an Admin changes this.",
  archivedOn: "The workspace is archived: agent access can still be turned off, not on.",
  archivedOff: "The workspace is archived: agent access cannot be turned on.",
  onNow: (workspace: string) => `Agent access is on in ${workspace}. People can now ask the agent here, and add the workspace to their access tokens.`,
  offNow: (workspace: string) => `Agent access is off in ${workspace}: neither the chat nor any token reaches it now.`,
  provider: (client: string | null) =>
    `What agents read (names, definitions, notes, mappings, requirements, the cube) is sent to their AI provider, for example Anthropic. Keep it on only while ${client ?? "the client"} allows it.`,
  turnedOn: (by: string, day: string) => `Turned on by ${by} on ${day}.`,
  reach: (n: number) => `${n ? `${n} active ${n === 1 ? "token" : "tokens"} can read it.` : "No token reads it yet."} Members can also use the chat.`,
  off: (n: number) => `Off: neither the chat nor any token reaches this workspace.${n ? ` ${n} ${n === 1 ? "token lists" : "tokens list"} it and ${n === 1 ? "starts" : "start"} working when it is turned on.` : ""}`,
  help: "Connecting your own AI tool",
  // slice 70: under the person's name, a call of the chat
  chat: "Chat in InfoMapper",
  log: "The log keeps who, which tool and when; never what was asked or read.",
  noReads: "No agent has read it yet. The log will show who, which tool and when; never what was asked or read.",
} as const;

const HINT = "mt-1.5 text-[12px] text-im-ink-3";
const LINK = "inline-flex min-h-target items-center text-im-logical underline-offset-2 outline-none hover:underline focus-visible:underline";

export function AgentAccessBox({ view }: { view: AgentBoxView }) {
  const { run, pending } = useAction();
  const [asking, setAsking] = useState(false);
  const [tokens, setTokens] = useState(false);
  // what the click asked for, shown while its save and the fresh page are on their way
  const [wanted, setWanted] = useState(false);
  const closeTokens = useCallback(() => setTokens(false), []);
  const { workspaceId, name, client, archived, manages, on, reads } = view;

  if (view.example) {
    return (
      <div className={BOX} data-testid="box-agent-access">
        <Title />
        <p className="m-0 text-[12.5px] text-im-ink-2">{AGENT_TEXTS.example}</p>
      </div>
    );
  }
  const set = (next: boolean) => {
    setWanted(next);
    void run(() => switchAgentReadAction(workspaceId, next), next ? AGENT_TEXTS.onNow(name) : AGENT_TEXTS.offNow(name));
  };
  const why = !manages ? AGENT_TEXTS.notYou : archived ? (on ? AGENT_TEXTS.archivedOn : AGENT_TEXTS.archivedOff) : null;
  return (
    <div className={BOX} data-testid="box-agent-access" data-on={on !== null}>
      <Title />
      <p className="m-0 mb-2.5 text-[12.5px] text-im-ink-2">{AGENT_TEXTS.lead}</p>
      <label className={CHECK_LABEL}>
        <input
          type="checkbox"
          data-testid="checkbox-agent-access"
          checked={pending ? wanted : on !== null}
          disabled={!manages || pending || (archived && !on)}
          onChange={(e) => (e.currentTarget.checked ? setAsking(true) : set(false))}
        />{" "}
        {AGENT_TEXTS.allow}
      </label>
      {why && (
        <p className={HINT} data-testid="text-agent-why">
          {why}
        </p>
      )}
      {on ? (
        <>
          <p className="mt-3 border-l-[3px] border-im-warn bg-im-panel px-3 py-2 text-[12.5px]" data-testid="text-agent-provider">
            {AGENT_TEXTS.provider(client)}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 text-[12.5px]" data-testid="text-agent-on">
            <span>
              {AGENT_TEXTS.turnedOn(on.by, inviteDate(on.at))} {AGENT_TEXTS.reach(view.tokens)}
            </span>
            <button type="button" className={LINK} data-testid="button-agent-tokens" onClick={() => setTokens(true)}>
              {TOKEN_TEXTS.menuItem}
            </button>
            <HelpLink topic="k_mcp" title={AGENT_TEXTS.help} className="my-0 text-im-logical">
              {AGENT_TEXTS.help}
            </HelpLink>
          </div>
          {reads &&
            (reads.length ? (
              <>
                <h5 className="mb-1 mt-3 text-[12.5px] font-semibold">Last reads</h5>
                <table className="w-full max-w-[520px] border-collapse text-[12px]" data-testid="table-agent-reads">
                  <thead>
                    <tr>
                      {["When", "Who", "Tool"].map((h) => (
                        <th key={h} className="border-b border-im-line px-2 py-1 text-left font-semibold text-im-ink-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reads.map((r) => (
                      <tr key={r.id} data-testid="row-agent-read">
                        <td className="border-b border-im-line px-2 py-1">
                          <LocalMinute iso={r.at} />
                        </td>
                        <td className="border-b border-im-line px-2 py-1">
                          {r.who}
                          {r.chat && <span className="block text-im-ink-3">{AGENT_TEXTS.chat}</span>}
                        </td>
                        <td className="border-b border-im-line px-2 py-1 font-mono">{r.tool}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className={HINT}>{AGENT_TEXTS.log}</p>
              </>
            ) : (
              <p className={HINT}>{AGENT_TEXTS.noReads}</p>
            ))}
        </>
      ) : (
        <p className={HINT} data-testid="text-agent-off">
          {AGENT_TEXTS.off(view.tokens)}
        </p>
      )}
      {asking && (
        <TurnOnDialog
          name={name}
          client={client}
          onCancel={() => setAsking(false)}
          onTurnOn={() => {
            setAsking(false);
            set(true);
          }}
        />
      )}
      {tokens && <AccessTokensDialog workspaceId={workspaceId} onClose={closeTokens} />}
    </div>
  );
}

const Title = () => (
  <div className="flex items-center gap-0.5">
    <h4 className={BOX_TITLE}>{AGENT_TEXTS.title}</h4>
    <HelpTerm term="agentAccess" label={AGENT_TEXTS.title} />
  </div>
);

function TurnOnDialog({ name, client, onCancel, onTurnOn }: { name: string; client: string | null; onCancel: () => void; onTurnOn: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-0 border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-[560px]" data-testid="dialog-turn-on-agents">
        <DialogTitle className="pr-8 text-base font-semibold">Turn on agent access?</DialogTitle>
        <DialogDescription asChild>
          <p className="mt-3 text-[13px] text-im-ink">
            Members of <b>{name}</b> can then ask the agent about its model in InfoMapper, or let an AI tool of their own read it with an access token: names, definitions, notes, mappings,
            requirements and the cube. Agents never change it.
          </p>
        </DialogDescription>
        <p className="mt-2.5">
          <b>What an agent reads is sent to its AI provider</b>, for example Anthropic for Claude Desktop. Turn this on only where {client ?? "the client"} allows it.
        </p>
        <p className="mt-2.5 text-[12px] text-im-ink-3">You can turn it off at any time; tokens then stop reaching this workspace at once.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button data-testid="button-cancel-turn-on" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" data-testid="button-turn-on-agents" onClick={onTurnOn}>
            Turn on
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
