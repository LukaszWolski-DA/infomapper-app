// `pathsOf` (slice 65): the paths from an attribute or a column too, with their distances and links. The fixture: two
// tables, Customer with a calculation over two mapped attributes, a dimension fed by the calculated one, and a
// calculation in the dimension. The cards are `stepsOf`'s; up and down together are `lineageOf`'s sets.

import { describe, expect, it } from "vitest";
import { attribute, entity, ids, mapping, mappingInput, sourceColumn, sourceSystem, sourceTable, T0 } from "../__fixtures__/domain";
import type { AttributeInput } from "../types";
import { lineageIndex, type PathStart } from "./lineage";
import { buildRequirementIndex } from "./requirement-index";

const id = (n: number) => `01900000-0000-7000-8000-5${String(n).padStart(11, "0")}`;
const [dim, first, full, dEmail, dCalc, web, webEmail, mFirst, mWeb, feed] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(id) as [string, string, string, string, string, string, string, string, string, string];
const ws = { workspace_id: ids.ws, version: 1, created_at: T0, created_by: ids.actor, updated_at: T0, updated_by: ids.actor, deleted_at: null };
const input = (n: number, attributeId: string, inputId: string): AttributeInput => ({ id: id(100 + n), ...ws, attribute_id: attributeId, input_attribute_id: inputId, sort_order: n });
const model = {
  entities: [entity(ids.customer), entity(dim, { name: "Dim", concept_id: ids.conceptCustomer, model_level: "dimensional" })],
  attributes: [
    attribute(ids.email),
    attribute(first, { name: "first_name", sort_order: 2, is_primary_key: false }),
    attribute(full, { name: "full", sort_order: 3, is_primary_key: false, is_calculated: true }),
    attribute(dEmail, { entity_id: dim, name: "d_email", sort_order: 0, is_primary_key: false }),
    attribute(dCalc, { entity_id: dim, name: "d_calc", sort_order: 1, is_primary_key: false, is_calculated: true }),
  ],
  attributeInputs: [input(1, full, first), input(2, full, ids.email), input(3, dCalc, dEmail)],
  mappings: [mapping(), mapping({ id: mFirst, attribute_id: first }), mapping({ id: mWeb, attribute_id: ids.email, status: "review" })],
  mappingInputs: [mappingInput(), mappingInput(id(201), { mapping_id: mFirst, source_column_id: ids.colFirstName }), mappingInput(id(202), { mapping_id: mWeb, source_column_id: webEmail })],
  sourceSystems: [sourceSystem()],
  sourceTables: [sourceTable(), sourceTable({ id: web, name: "web_users" })],
  sourceColumns: [sourceColumn(ids.colEmail), sourceColumn(ids.colFirstName), sourceColumn(webEmail, { source_table_id: web, name: "email" })],
  relationships: [],
};
const feeds = { [dEmail]: [{ id: feed, approved: true, typeConflict: false, inputs: [full] }] };
const index = lineageIndex(buildRequirementIndex([], [], model, feeds), model);
const at = (steps: readonly { id: string; distance: number }[]) => Object.fromEntries(steps.map((s) => [s.id, s.distance]));

describe("pathsOf", () => {
  it("up from a dimension's calculated attribute: its input beside it, Customer one step up, the columns two", () => {
    const p = index.pathsOf({ kind: "attribute", id: dCalc }, "up")!;
    expect(at(p.attributes)).toEqual({ [dEmail]: 0, [full]: 1, [first]: 1, [ids.email]: 1 });
    expect(at(p.columns)).toEqual({ [ids.colEmail]: 2, [ids.colFirstName]: 2, [webEmail]: 2 });
    expect([at(p.entities), at(p.tables), at(p.feeds)]).toEqual([{ [ids.customer]: 1 }, { [ids.crmCustomer]: 2, [web]: 2 }, { [feed]: 1 }]);
    expect(p.mappings.every((m) => m.distance === 2) && p.mappings.length === 3).toBe(true);
  });

  it("down from a column: the attribute it feeds and the calculation over it, then the dimension", () => {
    const p = index.pathsOf({ kind: "source_column", id: webEmail }, "down")!;
    expect(at(p.attributes)).toEqual({ [ids.email]: 1, [full]: 1, [dEmail]: 2, [dCalc]: 2 });
    expect([at(p.entities), at(p.mappings), at(p.feeds)]).toEqual([{ [ids.customer]: 1, [dim]: 2 }, { [mWeb]: 1 }, { [feed]: 2 }]);
    // a column's own table is not on its path; nothing feeds a column
    expect([p.tables, p.columns]).toEqual([[], []]);
    expect(Object.values(index.pathsOf({ kind: "source_column", id: webEmail }, "up")!).flat()).toEqual([]);
  });

  it("a depth keeps what is that near and no more", () => {
    const starts: PathStart[] = [{ kind: "attribute", id: dCalc }, { kind: "source_column", id: ids.colEmail }, { kind: "entity", id: dim }, { kind: "source_table", id: web }];
    for (const start of starts)
      for (const direction of ["up", "down"] as const) {
        const all = index.pathsOf(start, direction)!;
        for (const depth of [1, 2]) {
          const near = index.pathsOf(start, direction, { depth })!;
          for (const k of Object.keys(all) as (keyof typeof all)[]) expect(near[k], `${start.kind} ${direction} ${depth} ${k}`).toEqual(all[k].filter((s) => s.distance <= depth));
        }
      }
  });

  it("an unknown start gives null", () => {
    expect(index.pathsOf({ kind: "attribute", id: id(999) }, "up")).toBeNull();
  });
});
