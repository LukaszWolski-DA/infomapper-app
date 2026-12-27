"use client";

// Turns the marks of the chat «Ask the agent» (`marks-view.ts`) into the fade request. Renders nothing; it clears only its own
// request (Focus or the Changes view may own the fading by then), and leaving or switching the canvas ends the marks.

import { memo, useEffect, useRef } from "react";
import { currentFade, fadeKey, requestFade } from "./fade";
import { marksOn, unmark } from "./marks-view";
import { useValue } from "./value-store";

const isMarksRequest = () => fadeKey(currentFade()).startsWith("lit:marks:");

export const MarksDriver = memo(function MarksDriver({ canvasId }: { canvasId: string }) {
  const marks = useValue(marksOn);
  const was = useRef(false);
  useEffect(() => {
    if (marks) requestFade({ lit: marks.lit, key: `marks:${marks.n}` });
    else if (was.current && isMarksRequest()) requestFade(null);
    was.current = !!marks;
  }, [marks]);
  useEffect(
    () => () => {
      unmark();
      if (isMarksRequest()) requestFade(null);
    },
    [canvasId],
  );
  return null;
});
