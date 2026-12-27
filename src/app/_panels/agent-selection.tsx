"use client";

// The canvas's selection and its cards for the chat «Ask the agent» (slice 70, Q5): offered to the page's reporter
// (`main-window.tsx`), which reads them only where agents may read. The rules are `agent-elements.ts`.

import { useContext, useEffect } from "react";
import { useModules } from "@/app/_components/modules";
import { CanvasUiCtx } from "@/canvas/context";
import { agentSelection } from "@/ui/agent-selection";
import { canvasElements, selectedElements, type AgentCard } from "./agent-elements";
import { usePanel } from "./inspector";

/** Offers the selection and the canvas's cards to the page's reporter; draws nothing. */
export function AgentSelection({ cards }: { cards: readonly AgentCard[] }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const modules = useModules();
  const { ix, rx, canvasId, canvasesOf } = p;
  const { selection, layoutKey } = ui;
  useEffect(
    () => agentSelection.offer(() => ({
        selected: selectedElements(selection, { ix, rx }, cards, modules, ui.frameView),
        cards: canvasElements({ ix, rx }, cards, (id) => !!canvasesOf[id]?.includes(canvasId), modules),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ui` changes with every canvas state; the frames' cards with `layoutKey`
    [selection, layoutKey, ix, rx, cards, canvasId, canvasesOf, modules],
  );
  return null;
}
