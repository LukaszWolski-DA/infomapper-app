// A term topic's figure for the help page (slice 48, step 3b): the example's canvas drawn by the documents' figure engine
// (`helpFigure`, `src/compose/help-figures.ts`) as JSON (the SVG, its faces, its caption). The example is the same for
// everyone and holds no one's data, so the answer is prerendered at `next build`, once per deployment, and every
// signed-in person reads the same file whatever their organization, role or licences (H5.6). The proxy answers 401
// without a session, as for a thumbnail (`HELP_FIGURE_PATH`). Another topic: 404.

import { FIGURE_TOPICS, helpFigure } from "@/compose/help-figures";

export const dynamicParams = false;

export function generateStaticParams() {
  return FIGURE_TOPICS.map((t) => ({ topic: t.id }));
}

export async function GET(_request: Request, ctx: RouteContext<"/help/figure/[topic]">) {
  const { topic } = await ctx.params;
  return Response.json(await helpFigure(topic));
}
