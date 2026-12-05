// The drawer's Catalog box as the server sends it (slice 42, S42-02, S42-03; C1 a, C7 a): a kind with no entries, an item
// without one, the writer's name or "someone", and real values on a personal-data item dropped for a reader and kept,
// for the dialog, for a writer.

import { describe, expect, it } from "vitest";
import { T0 } from "@/domain/__fixtures__/domain";
import { BOX_TEXTS, catalogBoxView, type CatalogBoxInput } from "@/modules/infocatalog/domain/entry-view";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry } from "@/modules/infocatalog/domain/types";

const ANNA = "01900000-0000-7000-8000-000000000502";
const entry: CatalogEntry = {
  id: "01900000-0000-7000-8000-000000000503",
  workspace_id: "01900000-0000-7000-8000-000000000504",
  ...(Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, null])) as Pick<CatalogEntry, (typeof ENTRY_ITEM_COLUMNS)[number]>),
  attribute_id: "01900000-0000-7000-8000-000000000501",
  description: "Line one\nline two",
  examples: [
    { value: "jan@example.com", note: "made up", made_up: true },
    { value: "real@firm.pl", note: null, made_up: false },
  ],
  tags: ["Core", "Contact data"],
  owner_text: null,
  steward_text: null,
  version: 4,
  created_at: T0,
  created_by: ANNA,
  updated_at: "2026-12-01T10:05:00.000Z",
  updated_by: ANNA,
  deleted_at: null,
};
const input = (over: Partial<CatalogBoxInput> = {}): CatalogBoxInput => ({
  hasPlace: true,
  entry,
  writable: false,
  personalData: false,
  organization: "InfoMate",
  nameOf: (id) => (id === ANNA ? "Anna Nowak" : undefined),
  ...over,
});

describe("the Catalog box's view (S42-02, S42-03)", () => {
  it("says a kind without entries has none (a dimensional mapping, C1 a)", () => {
    expect(catalogBoxView(input({ hasPlace: false }))).toEqual({ kind: "none" });
  });

  it("gives an item without an entry, with whether the person writes", () => {
    expect(catalogBoxView(input({ entry: null, writable: true }))).toEqual({ kind: "entry", writable: true, personalData: false, organization: "InfoMate", entry: null });
  });

  it("gives the entry with its writer and time; a former member is someone", () => {
    const v = catalogBoxView(input());
    expect(v).toMatchObject({ kind: "entry", entry: { version: 4, description: "Line one\nline two", tags: ["Core", "Contact data"], changedBy: "Anna Nowak", changedAt: "2026-12-01T10:05:00.000Z" } });
    expect(v.kind === "entry" && v.entry?.examples).toEqual([
      { value: "jan@example.com", note: "made up", madeUp: true },
      { value: "real@firm.pl", note: null, madeUp: false },
    ]);
    const gone = catalogBoxView(input({ nameOf: () => undefined }));
    expect(gone.kind === "entry" && gone.entry?.changedBy).toBe(BOX_TEXTS.someone);
  });

  it("drops a real value on a personal-data item for a reader, on the server", () => {
    const v = catalogBoxView(input({ personalData: true }));
    expect(v.kind === "entry" && v.entry?.examples.map((x) => x.value)).toEqual(["jan@example.com"]);
    expect(JSON.stringify(v)).not.toContain("real@firm.pl");
  });

  it("keeps it for a writer, who must remove it or mark it made up", () => {
    const v = catalogBoxView(input({ personalData: true, writable: true }));
    expect(v.kind === "entry" && v.entry?.examples.map((x) => [x.value, x.madeUp])).toEqual([
      ["jan@example.com", true],
      ["real@firm.pl", false],
    ]);
  });
});
