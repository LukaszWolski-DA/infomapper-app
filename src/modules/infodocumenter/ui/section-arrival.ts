// A document's section selected by the address (slice 57, D-S6, D-T3): `?section={type}` names a section type of the
// document, so the help's "Open in example" can open the editor with Source-to-target mapping, Diagrams or Changes since a
// baseline selected. The editor reads it once and takes it out of the address (slice 53's dialog arrival), so a reload or
// Back does not select it again. Pure.

/** The address parameter. */
export const SECTION_PARAM = "section";

/** The section the address asks for: the id of the document's first section of that type, else null. */
export function sectionArrival(search: string, sections: readonly { readonly id: string; readonly type: string }[]): string | null {
  const type = new URLSearchParams(search).get(SECTION_PARAM);
  return (type && sections.find((s) => s.type === type)?.id) || null;
}

/** The address without the parameter; null when it has none. */
export function withoutSection(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has(SECTION_PARAM)) return null;
  url.searchParams.delete(SECTION_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}
