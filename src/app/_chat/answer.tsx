"use client";

// An answer drawn from its tree (slice 70, D-T5): React elements of the kinds `answerTree` knows, nothing else. An element's
// link selects it in the main window (Q6); an outside link shows its whole address and opens only after the person has read where it leads.

import { Fragment, memo, useMemo, useState } from "react";
import { answerTree, isLink, plainText, whileWriting, type Block, type Inline } from "@/domain/chat/markdown";
import type { KnownElements } from "@/domain/chat/steps";
import type { SubjectElement } from "@/domain/chat/subject";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { chipVariants } from "@/ui/components/chip";
import { Dialog, DialogContent, DialogTitle } from "@/ui/components/dialog";

type Outside = { readonly href: string; readonly host: string };
const LINK = "text-im-logical underline underline-offset-2 outline-none [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-im-logical";

/** `known` grows while the agent reads: `writing` is false once the answer has ended. */
export const Answer = memo(function Answer({ text, known, writing, onElement }: { text: string; known: KnownElements; writing: boolean; onElement: (element: SubjectElement) => void }) {
  const tree = useMemo(() => answerTree(writing ? whileWriting(text) : text, known), [text, known, writing]);
  const [leaving, setLeaving] = useState<Outside | null>(null);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 leading-[1.55] [overflow-wrap:anywhere]" data-testid="text-chat-answer">
      <Blocks of={tree} go={{ out: setLeaving, to: onElement }} />
      {leaving && (
        <Dialog open onOpenChange={(open) => !open && setLeaving(null)}>
          <DialogContent className="border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-[420px]" data-testid="dialog-chat-outside" aria-describedby={undefined}>
            <DialogTitle className="text-body font-medium">{CHAT_TEXTS.outside.text(leaving.host)}</DialogTitle>
            <p className="m-0 font-mono text-small text-im-ink-2 [overflow-wrap:anywhere]">{leaving.href}</p>
            <div className="flex justify-end gap-2">
              <Button onClick={() => setLeaving(null)}>{CHAT_TEXTS.outside.cancel}</Button>
              <Button asChild variant="primary">
                <a href={leaving.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={() => setLeaving(null)} data-testid="link-chat-outside-open">
                  {CHAT_TEXTS.outside.open}
                </a>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
});

/** Where a link goes: outside InfoMapper, or to an element. */
interface Go {
  readonly out: (to: Outside) => void;
  readonly to: (element: SubjectElement) => void;
}

function Blocks({ of, go }: { of: readonly Block[]; go: Go }) {
  return of.map((b, i) => <BlockOf key={i} b={b} go={go} />);
}

function BlockOf({ b, go }: { b: Block; go: Go }) {
  switch (b.t) {
    case "p":
      return (
        <p className="m-0">
          <Inlines of={b.of} go={go} />
        </p>
      );
    case "heading":
      return (
        <h3 className="m-0 text-body font-semibold">
          <Inlines of={b.of} go={go} />
        </h3>
      );
    case "list": {
      const items = b.items.map((item, i) => (
        <li key={i} className="[&>*+*]:mt-1">
          <Blocks of={item} go={go} />
        </li>
      ));
      return b.start === null ? (
        <ul className="m-0 grid list-disc gap-1 pl-5">{items}</ul>
      ) : (
        <ol className="m-0 grid list-decimal gap-1 pl-5" start={b.start}>
          {items}
        </ol>
      );
    }
    case "quote":
      return (
        <blockquote className="m-0 grid gap-2 border-l-2 border-im-line pl-3 text-im-ink-2">
          <Blocks of={b.of} go={go} />
        </blockquote>
      );
    case "code":
      return <pre className="m-0 overflow-x-auto rounded-md bg-im-panel p-2.5 font-mono text-small">{b.text}</pre>;
    case "table":
      return (
        <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={b.head.map(plainText).join(", ")}>
          <table className="w-full border-collapse text-small [overflow-wrap:normal]">
            <thead>
              <tr>
                {b.head.map((cell, i) => (
                  <th key={i} scope="col" className="border-b border-im-line px-2 py-1.5 text-left font-semibold text-im-ink-2">
                    <Inlines of={cell} go={go} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className="border-b border-im-line px-2 py-1.5 align-top">
                      <Inlines of={cell} go={go} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "rule":
      return <hr className="m-0 border-im-line" />;
  }
}

function Inlines({ of, go }: { of: readonly Inline[]; go: Go }) {
  return of.map((i, n) => <Fragment key={n}>{inline(i, go)}</Fragment>);
}

function inline(i: Inline, go: Go) {
  switch (i.t) {
    case "text":
      return i.text;
    case "code":
      return <code className="rounded-sm bg-im-panel px-1 font-mono text-[0.92em]">{i.text}</code>;
    case "strong":
      return (
        <strong className="font-semibold">
          <Inlines of={i.of} go={go} />
        </strong>
      );
    case "em":
      return (
        <em>
          <Inlines of={i.of} go={go} />
        </em>
      );
    case "mark":
      return (
        <span className={chipVariants({ tone: i.mark === "model" ? "ok" : "pii" })} data-testid="chip-chat-mark" data-mark={i.mark}>
          {CHAT_TEXTS.marks[i.mark]}
        </span>
      );
    case "element":
      // under the name InfoMapper gave it; a concept and a project have nothing to open
      return isLink(i.element) ? (
        <button type="button" className={`${LINK} text-left font-medium`} onClick={() => go.to(i.element)} data-testid="text-chat-element" data-kind={i.element.kind} data-id={i.element.id}>
          {i.element.name}
        </button>
      ) : (
        <span className="font-medium" data-testid="text-chat-element" data-kind={i.element.kind} data-id={i.element.id}>
          {i.element.name}
        </span>
      );
    case "outside": {
      const words = plainText(i.of);
      return (
        <>
          {words && words !== i.href && !i.href.startsWith(words) && `${words} `}
          <a
            href={i.href}
            className={LINK}
            rel="noopener noreferrer"
            onClick={(e) => {
              e.preventDefault();
              go.out(i);
            }}
            onAuxClick={(e) => e.preventDefault()}
            data-testid="link-chat-outside"
          >
            {i.href}
          </a>
        </>
      );
    }
    case "break":
      return <br />;
  }
}
