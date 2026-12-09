// The help's topics (slice 48, step 3a; S48-03, AC-5): 22 active topics in their kinds and chapters, the 75 still to come
// with their help slice, the texts Łukasz accepted, and every "Open in example" a place of the example's seed with its
// object on its canvas. (Step 5's help test adds the "?" labels.)

import { describe, expect, it } from "vitest";
import seed from "@/data/example/example-db.json";
import { exampleId } from "@/data/example/ids";
import { helpPlace, helpPlaces } from "@/data/example/places";
import { FIRST_HELP_TOPIC, HELP_CHAPTERS, HELP_SOON, HELP_TOPICS } from "@/domain/help/topics";

const byId = Object.fromEntries(HELP_TOPICS.map((t) => [t.id, t]));

describe("the help's topics", () => {
  it("are 22, with unique ids: 6 guides, 10 terms, 6 modules; the page opens on Organizations and workspaces", () => {
    expect(HELP_TOPICS).toHaveLength(22);
    expect(new Set(HELP_TOPICS.map((t) => t.id)).size).toBe(22);
    const count = (k: string) => HELP_TOPICS.filter((t) => t.kind === k).length;
    expect([count("guide"), count("term"), count("module")]).toEqual([6, 10, 6]);
    expect(byId[FIRST_HELP_TOPIC]!.title).toBe("Organizations and workspaces");
  });

  it("have every section their kind shows; only terms have common mistakes", () => {
    for (const t of HELP_TOPICS) {
      expect(t.title && t.short && t.problem && t.example, t.id).toBeTruthy();
      expect(t.how.length, t.id).toBeGreaterThan(0);
      expect(!!t.mistakes?.length, t.id).toBe(t.kind === "term");
      expect(!!t.open.select, t.id).toBe(t.kind === "term");
    }
  });

  it("sit in the 12 chapters A–L; the 75 still to come carry Help 2 to Help 5", () => {
    expect(Object.keys(HELP_CHAPTERS)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"]);
    for (const t of HELP_TOPICS) expect(Object.keys(HELP_CHAPTERS)).toContain(t.chapter);
    const soon = Object.values(HELP_SOON);
    expect(soon.reduce((n, s) => n + s!.titles.length, 0)).toBe(75);
    for (const s of soon) expect(s!.slice).toMatch(/^Help [2-5]$/);
    expect(new Set(Object.keys(HELP_SOON))).toEqual(new Set(["B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"]));
  });

  it("carry the corrections Łukasz accepted (step 1's Q7, step 2a's G2, G4, G6)", () => {
    expect(byId.keys!.how[1]).toContain("Copied from names its original");
    expect(byId.unknown!.how[2]).toContain("When no match");
    expect(byId.m_dv2!.how[1]).toBe("Source table panels then show their Data Vault reading.");
    expect(byId.m_foureyes!.example).toContain("CUSTOMER.PHONE → Customer.phone is still In review");
    expect(byId.a_show!.example).toContain("Dim Date has no unknown member");
    expect(byId.m_infocube!.example).toContain("the warehouse makes them");
    for (const t of HELP_TOPICS) expect(JSON.stringify(t), t.id).not.toMatch(/Copy of|If not found|send a proposal|An organization's owner or admin/);
  });
});

describe("Open in example", () => {
  it("goes to a canvas of the example for every topic: the overview for guides and modules, the Role-playing canvas for model checks", () => {
    const places = helpPlaces();
    expect(Object.keys(places)).toHaveLength(22);
    for (const t of HELP_TOPICS) {
      if (t.kind !== "term" && t.id !== "a_show") expect(t.open.canvas, t.id).toBe("overview");
    }
    expect(places.a_show!.href).toContain(exampleId("canvas:roles"));
    expect(places.a_show!.where).toBe("on the canvas Topic: Role-playing dimensions");
    expect(places.direct!.where).toBe("on the canvas Topic: Direct copy, with CUSTOMER.EMAIL → Customer.email selected");
  });

  it("selects an object that exists and is on the topic's canvas", () => {
    const cardsOn = (canvas: string) => seed.canvas_item.filter((i) => i.canvas_id === exampleId(`canvas:${canvas}`));
    const entityOf = (attributeId: string) => seed.attribute.find((a) => a.id === attributeId)!.entity_id;
    for (const t of HELP_TOPICS.filter((x) => x.open.select)) {
      const { t: kind, key } = t.open.select!;
      const id = exampleId(key);
      const cards = cardsOn(t.open.canvas);
      const onCanvas = (entityId: string) => cards.some((c) => c.entity_id === entityId);
      if (kind === "entity") expect(onCanvas(id), t.id).toBe(true);
      if (kind === "attr") expect(onCanvas(entityOf(id)), t.id).toBe(true);
      if (kind === "map") expect(onCanvas(entityOf(seed.mapping.find((m) => m.id === id)!.attribute_id)), t.id).toBe(true);
      if (kind === "cmap") expect(onCanvas(entityOf(seed.cube_mapping.find((m) => m.id === id)!.attribute_id)), t.id).toBe(true);
      if (kind === "rel") {
        const r = seed.relationship.find((x) => x.id === id)!;
        expect(onCanvas(r.from_entity_id) && onCanvas(r.to_entity_id), t.id).toBe(true);
      }
    }
  });

  it("refuses an object the seed lacks", () => {
    expect(() => helpPlace({ ...byId.direct!, open: { canvas: "direct", select: { t: "map", key: "mapping:nothing" } } })).toThrow(/no mapping/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { canvas: "nowhere" } })).toThrow(/no canvas/);
  });
});
