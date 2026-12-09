"use client";

// A term topic's figure on the help page (slice 48, step 3b; H2.3, H3.1): its canvas of the example as InfoDocumenter's
// figure engine draws it, fetched once per page from `/help/figure/{topic}` (prerendered at the build), made into one
// image with IBM Plex embedded (an SVG through `<img>` sees none of the page's fonts), kept for the page's life: the
// example never changes while it runs. If it cannot be drawn or fetched, its place says so and the page goes on.

import { useEffect, useState } from "react";
import type { HelpFigure as Drawn } from "@/compose/help-figures";
import { loadFigureFonts, withFonts } from "@/compose/help-figure-ui";

export const HELP_FIGURE_TEXTS = {
  failed: "The figure could not be drawn.",
  drawing: "Drawing the figure…",
} as const;

type Shown = { readonly url: string; readonly caption: string; readonly width: number; readonly height: number } | null;

const images = new Map<string, Promise<Shown>>();

async function imageOf(topicId: string): Promise<Shown> {
  const r = await fetch(`/help/figure/${encodeURIComponent(topicId)}`, { headers: { accept: "application/json" } });
  if (!r.ok) return null;
  const figure = (await r.json()) as Drawn;
  if (!figure.drawn) return null;
  const fonts = await loadFigureFonts();
  const url = URL.createObjectURL(new Blob([withFonts(figure.svg, figure.faces, fonts)], { type: "image/svg+xml" }));
  return { url, caption: figure.caption, width: figure.width, height: figure.height };
}

/** The topic's image, made once per page; a failed one is asked again next time. */
function helpImage(topicId: string): Promise<Shown> {
  let made = images.get(topicId);
  if (!made) {
    made = imageOf(topicId).catch(() => null);
    images.set(topicId, made);
    void made.then((s) => {
      if (!s) images.delete(topicId);
    });
  }
  return made;
}

export function HelpFigure({ topicId }: { topicId: string }) {
  const [state, setState] = useState<{ topic: string; shown: Shown | "drawing" }>({ topic: topicId, shown: "drawing" });
  const shown = state.topic === topicId ? state.shown : "drawing";
  useEffect(() => {
    let live = true;
    void helpImage(topicId).then((s) => live && setState({ topic: topicId, shown: s }));
    return () => {
      live = false;
    };
  }, [topicId]);
  return (
    <div className="my-3 max-h-[520px] overflow-auto rounded-md border border-im-line bg-white p-2.5" data-testid="help-figure" data-state={shown === "drawing" ? "drawing" : shown ? "drawn" : "failed"}>
      {shown === "drawing" ? (
        <p className="m-0 text-small text-im-ink-3">{HELP_FIGURE_TEXTS.drawing}</p>
      ) : shown ? (
        <figure className="m-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- a blob of the page, never optimised */}
          <img src={shown.url} width={shown.width} height={shown.height} alt={shown.caption} className="block h-auto max-w-full" data-testid="help-figure-image" />
          <figcaption className="mt-1.5 text-[12px] text-[#4A5767]" data-testid="help-figure-caption">
            {shown.caption}
          </figcaption>
        </figure>
      ) : (
        <p className="m-0 text-small text-im-ink-3" data-testid="help-figure-failed">
          {HELP_FIGURE_TEXTS.failed}
        </p>
      )}
    </div>
  );
}
