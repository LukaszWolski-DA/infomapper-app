// Slice 67 (D-113): what the dialog «Link as a copy of…» offers and says.

import { describe, expect, it } from "vitest";
import { attribute, entity, ids, NOW, relationship } from "../__fixtures__/domain";
import { linkChanges, linkChoices, LINK_TEXTS, linkUnrelated, type LinkModel } from "./copy-link";

const { customer, salesOrder, customerId, orderId } = ids;
const uid = (n: number) => `01900000-0000-7000-8000-6700000${String(n).padStart(5, "0")}`;
const STATION = uid(1), BIKE = uid(2), DIM = uid(3), GONE = uid(4), FK = uid(11);
const key = (n: number, entityId: string, name: string, over: object = {}) => attribute(uid(n), { entity_id: entityId, name, ...over });
const fk = attribute(FK, { entity_id: salesOrder, name: "cust_ref", sort_order: 1, data_type: "string", type_length: 20, is_primary_key: false, is_foreign_key: true, is_pii: false });

/** Customer 1 – n Sales Order; Sales Order 1 – n Bike; Station, a dimension and a deleted entity unrelated. */
const model = (): LinkModel => ({
  entities: [entity(customer), entity(salesOrder), entity(STATION, { name: "Station" }), entity(BIKE, { name: "Bike" }), entity(DIM, { name: "Dim", model_level: "dimensional" }), entity(GONE, { name: "Gone", deleted_at: NOW })],
  attributes: [
    attribute(customerId), attribute(orderId), fk,
    key(21, STATION, "station_no", { sort_order: 1 }), key(22, STATION, "city_code"), key(23, BIKE, "bike_id"), key(24, DIM, "dim_key"), key(25, GONE, "gone_id"),
    key(26, STATION, "old_id", { deleted_at: NOW }), key(27, STATION, "name", { is_primary_key: false }),
  ],
  relationships: [relationship(), relationship({ id: uid(31), from_entity_id: salesOrder, to_entity_id: BIKE })],
});
const names = (m: LinkModel, a = fk) => {
  const c = linkChoices(a, m);
  const list = (l: typeof c.related) => l.map((k) => `${k.entity.name}.${k.key.name}`);
  return { related: list(c.related), others: list(c.others) };
};

describe("the keys it offers", () => {
  it("the one side's keys first, then other related ones, then the rest; logical, live primary keys only, its own entity's among the rest", () => {
    expect(names(model())).toEqual({ related: ["Customer.customer_id", "Bike.bike_id"], others: ["Sales Order.order_id", "Station.city_code", "Station.station_no"] });
  });
  it("its own entity's key among the related ones when the entity is related to itself", () => {
    const m = model();
    expect(names({ ...m, relationships: [...m.relationships, relationship({ id: uid(32), from_entity_id: salesOrder, to_entity_id: salesOrder })] }).related).toEqual(["Customer.customer_id", "Sales Order.order_id", "Bike.bike_id"]);
  });
  it("never itself, nor a key that is a copy of it through others", () => {
    const m = model();
    const own = { ...fk, is_primary_key: true };
    const attributes = m.attributes.map((a) => (a.id === FK ? own : a.id === uid(23) ? { ...a, copied_from_attribute_id: uid(22) } : a.id === uid(22) ? { ...a, copied_from_attribute_id: FK } : a));
    expect(names({ ...m, attributes }, own)).toEqual({ related: ["Customer.customer_id"], others: ["Sales Order.order_id", "Station.station_no"] });
  });
});

describe("what it says", () => {
  it("each difference from what to what, nothing when they are the same", () => {
    expect(linkChanges(fk, attribute(customerId))).toEqual(["Data type: string(20) → integer"]);
    expect(linkChanges(fk, attribute(customerId, { is_pii: true }))).toEqual(["Data type: string(20) → integer", "Personal data: no → yes"]);
    expect(linkChanges({ ...fk, is_pii: true }, attribute(customerId, { data_type: "string", type_length: 20 }))).toEqual(["Personal data: yes → no"]);
    expect(linkChanges(fk, attribute(customerId, { data_type: "string", type_length: 20 }))).toEqual([]);
  });
  it("the copies that change with it", () => {
    expect(LINK_TEXTS.copies(["A.x"])).toBe("This copy changes with it: A.x");
    expect(LINK_TEXTS.copies(["A.x", "B.x", "C.x", "D.x", "E.x", "F.x"])).toBe("These copies change with it: A.x, B.x, C.x, D.x, E.x and 1 more");
  });
  it("that a relationship is missing, unless a primary key on the chain has one", () => {
    const m = model();
    const by = (id: string) => m.attributes.find((a) => a.id === id)!;
    expect(linkUnrelated(fk, by(customerId), m)).toBe(false);
    expect(linkUnrelated(fk, by(orderId), m)).toBe(false);
    expect(linkUnrelated(fk, by(uid(22)), m)).toBe(true);
    const through = { ...by(uid(22)), copied_from_attribute_id: customerId };
    expect(linkUnrelated(fk, through, { ...m, attributes: m.attributes.map((a) => (a.id === through.id ? through : a)) })).toBe(false);
  });
});
