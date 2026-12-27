"use client";

// The canvas for the chat «Ask the agent» (slice 70, Q5, Q6): its selection and its cards, and selecting and marking what an
// answer names, offered to the page's reporter (`main-window.tsx`), which uses them only where agents may read. View state
// only: a row a filter hides opens in this browser, nothing is saved. The rules are `agent-elements.ts`.

import { useContext, useEffect } from "react";
import { useModules } from "@/app/_components/modules";
import { CanvasUiCtx } from "@/canvas/context";
import { mark, unmark } from "@/canvas/marks-view";
import { agentSelection } from "@/ui/agent-selection";
import { canvasElements, linkTarget, marksOf, selectedElements, type AgentCard } from "./agent-elements";
import { usePanel } from "./inspector";

/** Offers the canvas to the page's reporter; draws nothing. */
export function AgentSelection({ cards }: { cards: readonly AgentCard[] }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const modules = useModules();
  const { ix, rx, canvasId, canvasesOf } = p;
  const { selection, layoutKey } = ui;
  useEffect(
    () => {
      const placed = (requirementId: string) => !!canvasesOf[requirementId]?.includes(canvasId);
      return agentSelection.offer({
        now: () => ({
          selected: selectedElements(selection, { ix, rx }, cards, modules, ui.frameView),
          cards: canvasElements({ ix, rx }, cards, placed, modules),
        }),
        select: (element) => {
          const target = linkTarget(element, { ix, rx }, modules);
          if (!target) return "gone";
          unmark();
          if (!target.show || !ui.show(target.show, { jump: true, unsaved: true })) ui.select(target.panel);
          ui.host()?.openDetails();
          return "shown";
        },
        mark: (elements) => {
          const { lit, here } = marksOf(elements, { ix, rx }, cards, placed, modules);
          if (!here) unmark();
          else {
            mark(lit);
            ui.showLit(lit);
          }
          return here;
        },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ui` changes with every canvas state; the frames' cards with `layoutKey`
    [selection, layoutKey, ix, rx, cards, canvasId, canvasesOf, modules],
  );
  return null;
}
