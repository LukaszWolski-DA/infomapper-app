// The drawer's Responsibility and the dialog's people fields as the browser receives them (slice 44, S44-01, S44-02; the
// prototype's `respHtml` and `respPick`; Łukasz's R3 a and R5 a). Plain data, built on the server (`catalogItemView`)
// from the inheritance function (`responsibility.ts`): each role's text and where it comes from, the source as a catalog
// item the drawer opens ("← Back" returns), the placeholder the empty field shows, and what the item may set.

import type { CatalogRef } from "@/domain/catalog/details";
import type { Responsibility, ResponsibilitySource, RoleValue } from "./responsibility";

/** The words (the PRD's section 2 and the prototype's iteration 11). */
export const RESP_TEXTS = {
  title: "Responsibility",
  note: "· a person or a group",
  mappingNote: "· the target attribute's",
  owner: "Owner",
  steward: "Data steward",
  notSet: "Not set",
  setHere: "set here",
  inheritedFrom: "inherited from",
  model: "from InfoMapper (the requirement's owner)",
  targetBefore: "from",
  targetAfter: ", the mapping's target",
  button: "Set owner and steward",
  hint: (organization: string) => `Optional: a person or a group, inside or outside InfoLabs, e.g. “Finance team”. Names already used in ${organization} are suggested.`,
  requirementOwner: "Kept in InfoMapper, on the requirement.",
  mapping: "A mapping has no owner or steward of its own: it shows its target attribute's.",
  /** Step 3's addition (Łukasz, 2 December 2026): the hint's second sentence, by the parent's kind. */
  optional: (parent: string | null) => (parent ? `Both are optional. Left empty, the item follows its ${parent}; set here, it keeps its own.` : "Both are optional."),
  noParent: "A person or a group",
  inherit: (parent: string, text: string | null, setOn: string | null) =>
    `Empty: inherit from ${parent} (${text ? `${text}${setOn ? `, set on ${setOn}` : ""}` : "not set"})`,
} as const;

/** One role as the drawer shows it. */
export interface RoleView {
  /** Null: "Not set". */
  readonly text: string | null;
  readonly from: RoleValue["from"];
  /** The parent or target it comes from: its name, and its catalog item when the catalog has one (a link). */
  readonly source: { readonly name: string; readonly ref: CatalogRef | null } | null;
  /** The empty field's placeholder (S44-02). */
  readonly placeholder: string;
}

export interface ResponsibilityView {
  /** "people": both fields; "requirement": the steward (its owner read only); "mapping": no fields (its target's). */
  readonly kind: "people" | "requirement" | "mapping";
  readonly owner: RoleView;
  readonly steward: RoleView;
  /** The item's own stored texts (the dialog's start): null when not set here. */
  readonly own: { readonly owner: string | null; readonly steward: string | null };
  /** "Set owner and steward" (a writer, never on a mapping, never in the details window). */
  readonly writable: boolean;
  /** The parent's kind in the hint ("entity", "table", "system"); null without a parent. */
  readonly parentKind: string | null;
}

const PARENT_KINDS: Readonly<Record<string, string>> = { entity_id: "entity", source_table_id: "table", source_system_id: "system" };

/** The view of an item's Responsibility; `refOf` finds the catalog item at a source's entry place. */
export function responsibilityView(r: Responsibility, writable: boolean, refOf: (source: ResponsibilitySource) => CatalogRef | null): ResponsibilityView {
  const kind = r.sets === "both" ? "people" : r.sets === "steward" ? "requirement" : "mapping";
  const placeholder = (role: "owner" | "steward"): string => {
    if (!r.parent) return RESP_TEXTS.noParent;
    const v = r.inherited[role];
    const from = v.source && (v.source.place.column !== r.parent.place.column || v.source.place.id !== r.parent.place.id) ? v.source.name : null;
    return RESP_TEXTS.inherit(r.parent.name, v.text, from);
  };
  const role = (name: "owner" | "steward"): RoleView => {
    const v = r[name];
    return {
      text: v.text,
      from: v.from,
      source: v.source ? { name: v.source.name, ref: refOf(v.source) } : null,
      placeholder: placeholder(name),
    };
  };
  return {
    kind,
    owner: role("owner"),
    steward: role("steward"),
    own: { owner: r.owner.from === "here" ? r.owner.text : null, steward: r.steward.from === "here" ? r.steward.text : null },
    writable: writable && kind !== "mapping",
    parentKind: r.parent ? (PARENT_KINDS[r.parent.place.column] ?? null) : null,
  };
}
