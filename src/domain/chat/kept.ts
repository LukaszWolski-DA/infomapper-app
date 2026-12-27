// What the browser keeps of the conversations of the chat «Ask the agent» (slice 70, Q3, D-T11): the questions, what each was
// about, the answers, the elements they link and counts. Never a key and never what a tool answered, so an old conversation
// goes on by reading the model anew. Pure; the store is `src/ui/chat-history.ts`.

import type { TurnState } from "./conversation";
import type { Usage } from "./provider";
import type { Subject, SubjectElement } from "./subject";

/** Per person and workspace. `characters`: of all together, at most two bytes each. */
export const HISTORY = { conversations: 50, characters: 5_000_000, megabytes: 10 } as const;
const TITLE_MAX = 200;

export interface KeptTurn {
  readonly question: string;
  readonly subject: Subject;
  /** The person's calendar day it was asked on. */
  readonly day: string;
  readonly text: string;
  readonly state: Exclude<TurnState, "running">;
  readonly reads: number;
  readonly usage: Usage;
  readonly earlier: boolean;
  readonly limited: boolean;
}
export interface KeptTalk {
  readonly turns: readonly KeptTurn[];
  /** Those the answers link. */
  readonly elements: readonly SubjectElement[];
}
export interface KeptConversation extends KeptTalk {
  readonly v: 1;
  readonly id: string;
  readonly person: string;
  readonly workspace: string;
  readonly title: string;
  /** When it was last written, ISO 8601. */
  readonly at: string;
  /** Counts the writes: another window's shows by it. */
  readonly rev: number;
  readonly characters: number;
}

export function keptConversation(talk: KeptTalk, of: { id: string; person: string; workspace: string; at: string }): KeptConversation {
  return { v: 1, ...of, title: talk.turns[0]!.question.replace(/\s+/g, " ").slice(0, TITLE_MAX), rev: 0, characters: JSON.stringify(talk).length, turns: talk.turns, elements: talk.elements };
}

/** A stored entry of this person and workspace, or null: whatever else is there is left alone. */
export function keptOf(raw: unknown, person: string, workspace: string): KeptConversation | null {
  const k = raw as Partial<KeptConversation> | null;
  return !!k && typeof k === "object" && k.v === 1 && k.person === person && k.workspace === workspace && typeof k.id === "string" && typeof k.title === "string" && typeof k.at === "string" && Array.isArray(k.turns) && k.turns.length > 0 && Array.isArray(k.elements)
    ? (k as KeptConversation)
    : null;
}

export const newestFirst = (list: readonly KeptConversation[]): KeptConversation[] => [...list].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1));

/** The entries beyond the limit, oldest first out; the one just written always stays. */
export function beyondLimit(list: readonly KeptConversation[], written: string): string[] {
  const first = list.filter((k) => k.id === written);
  let characters = 0;
  return [...first, ...newestFirst(list.filter((k) => k.id !== written))]
    .filter((k, i) => {
      characters += k.characters;
      return i > 0 && (i >= HISTORY.conversations || characters > HISTORY.characters);
    })
    .map((k) => k.id);
}
