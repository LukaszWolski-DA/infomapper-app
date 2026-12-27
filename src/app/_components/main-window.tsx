"use client";

// A main window's part of the chat «Ask the agent» (slice 70, D-T10): it tells the person's chat windows which canvas and
// project it shows, its cards and what is selected on it, when that changes, when the person uses it, and when a chat window asks;
// and it selects or marks on its canvas what an answer names, when the chat asks this window. In `AppShell`, only where this server lets agents read. It draws nothing and asks the server for nothing.

import { useEffect, useRef } from "react";
import { mainView, type Place } from "@/domain/chat/subject";
import { uuidv7 } from "@/domain/ids";
import { marksOn, unmark } from "@/canvas/marks-view";
import { agentChannel, nameMainWindow, type AgentMessage } from "@/ui/agent-channel";
import { agentSelection } from "@/ui/agent-selection";

/** This tab for the chat windows, for as long as its document lives. */
let thisWindow: string | null = null;
/** A use is told again after this long, so typing sends no stream of messages. */
const USED_AGAIN_MS = 1000;

export function MainWindow({ personId, workspaceId, canvas, project }: { personId: string; workspaceId: string; canvas: Place | null; project: Place | null }) {
  const used = useRef(0);
  const { id: canvasId, name: canvasName } = canvas ?? {};
  const { id: projectId, name: projectName } = project ?? {};
  useEffect(() => {
    const window_ = (thisWindow ??= uuidv7());
    nameMainWindow(window_);
    const place = (id?: string, name?: string): Place | null => (id === undefined ? null : { id, name: name ?? "" });
    let told = "";
    const tell = (again = false) => {
      const { selected, cards } = agentSelection.now();
      const view = mainView(place(canvasId, canvasName), place(projectId, projectName), selected, cards);
      const text = JSON.stringify(view);
      if (text === told && !again) return;
      told = text;
      channel.tell({ t: "view", workspace: workspaceId, window: window_, used: used.current, view });
    };
    const me = { workspace: workspaceId, window: window_ };
    const hear = (m: AgentMessage) => {
      if (!("workspace" in m) || m.workspace !== workspaceId) return;
      if (m.t === "ask") tell(true);
      if (m.t === "unmark") unmark();
      if ((m.t !== "select" && m.t !== "mark") || m.window !== window_) return;
      const on = agentSelection.canvas();
      if (!on) channel.tell({ t: "selected", ...me, found: "no_canvas" });
      else if (m.t === "select") channel.tell({ t: "selected", ...me, found: on.select(m.element) });
      else channel.tell({ t: "marked", ...me, here: on.mark(m.elements), of: m.elements.length });
    };
    const channel = agentChannel(personId, hear);
    const use = () => {
      const now = Date.now();
      if (now - used.current < USED_AGAIN_MS) return;
      used.current = now;
      tell(true);
    };
    const gone = () => channel.tell({ t: "gone", workspace: workspaceId, window: window_ });
    const back = (e: PageTransitionEvent) => e.persisted && tell(true);
    if (document.hasFocus()) used.current = Date.now();
    tell();
    const stop = agentSelection.onChange(() => tell());
    const stopMarks = marksOn.subscribe(() => {
      if (!marksOn.get()) channel.tell({ t: "unmarked", ...me });
    });
    window.addEventListener("focus", use);
    window.addEventListener("pointerdown", use, true);
    window.addEventListener("keydown", use, true);
    window.addEventListener("pagehide", gone);
    window.addEventListener("pageshow", back);
    return () => {
      stop();
      stopMarks();
      window.removeEventListener("focus", use);
      window.removeEventListener("pointerdown", use, true);
      window.removeEventListener("keydown", use, true);
      window.removeEventListener("pagehide", gone);
      window.removeEventListener("pageshow", back);
      gone();
      channel.close();
    };
  }, [personId, workspaceId, canvasId, canvasName, projectId, projectName]);
  return null;
}
