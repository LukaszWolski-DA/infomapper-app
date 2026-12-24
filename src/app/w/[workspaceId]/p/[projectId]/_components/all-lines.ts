"use client";

// "Show all {n}" and "Show the first 20" (D-35) of a group of Model checks and, since slice 66, of a kind of "Not finished
// yet": the page has the first 20 lines; the rest is read once, on the first "Show all".

import { useState } from "react";
import type { HomeCheckLine } from "@/app/_lib/project-checks";
import type { ActionResult } from "@/app/_lib/run-command";
import { useToast } from "@/ui/components/toast";

export const LINES_LIMIT = 20;

export function useAllLines(first: HomeCheckLine[], read: () => Promise<ActionResult<{ lines: HomeCheckLine[] } | null>>) {
  const toast = useToast();
  const [all, setAll] = useState<HomeCheckLine[] | null>(null);
  const [shown, setShown] = useState(false);
  const toggle = async () => {
    if (shown) return setShown(false);
    if (!all) {
      const result = await read();
      if (!result.ok) return toast(result.message, "refusal");
      setAll(result.value?.lines ?? first);
    }
    setShown(true);
  };
  return { lines: shown && all ? all : first, shown, toggle: () => void toggle() };
}
