"use client";

// What a question asked now is about (slice 70, AC-4): the part of the main window's view, and «Stay with this».

import { hasScope, scopeOf, SUBJECT_SCOPES, subjectOf, subjectText, withPin, withScope, type SubjectScope, type SubjectState } from "@/domain/chat/subject";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { Segmented } from "@/ui/components/segmented";

const T = CHAT_TEXTS.subject;

export function SubjectBar({ state, onChange }: { state: SubjectState; onChange: (change: (now: SubjectState) => SubjectState) => void }) {
  const { view, pinned } = state;
  const subject = subjectOf(state);
  const text = subjectText(subject);
  const labels: Record<SubjectScope, string> = { selection: T.selection(view.elements.length + view.more), canvas: T.canvas, project: T.project, model: T.model };
  return (
    <div className="grid gap-1.5 border-t border-im-line px-3 pt-2.5" data-testid="bar-chat-subject">
      <div className="flex flex-wrap items-center gap-1.5">
        <Segmented
          // while a subject stays, none of the parts is the chosen one
          value={pinned ? ("" as SubjectScope) : scopeOf(state)}
          options={SUBJECT_SCOPES.map((s) => [s, labels[s]] as const)}
          disabledValues={SUBJECT_SCOPES.filter((s) => !hasScope(view, s))}
          onChange={(scope) => onChange((now) => withScope(now, scope))}
          ariaLabel={T.label}
          testId="seg-chat-subject"
        />
        <Button variant="quiet" size="sm" aria-pressed={!!pinned} onClick={() => onChange(withPin)} data-testid="button-chat-stay">
          {pinned ? T.follow : T.stay}
        </Button>
      </div>
      <p className="m-0 text-small text-im-ink-3" data-testid="text-chat-subject">
        {T.about}{" "}
        <b className="font-medium text-im-ink [overflow-wrap:anywhere]" title={text}>
          {text.length > 160 ? `${text.slice(0, 160)}…` : text}
        </b>
        {" · "}
        {pinned ? T.stays : subject.about === "model" ? T.large : T.free}
      </p>
    </div>
  );
}
