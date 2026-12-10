// The help's topics (slice 48, step 3a; S48-03, AC-5): 22 active topics in their kinds and chapters, the 75 still to come
// with their help slice, the texts Łukasz accepted, and every "Open in example" a place of the example's seed with its
// object on its canvas. (Step 5's help test adds the "?" labels.)

import { describe, expect, it } from "vitest";
import seed from "@/data/example/example-db.json";
import { exampleId } from "@/data/example/ids";
import { helpPlace, helpPlaces } from "@/data/example/places";
import { FIRST_HELP_TOPIC, HELP_CHAPTERS, HELP_SOON, HELP_TOPICS, soonSlice, type HelpTopic } from "@/domain/help/topics";
import { helpMarkError, helpPlain } from "@/domain/help/inline";

const byId = Object.fromEntries(HELP_TOPICS.map((t) => [t.id, t]));

describe("the help's topics", () => {
  it("are 22, with unique ids: 6 guides, 10 terms, 6 modules; the page opens on Organizations and workspaces", () => {
    expect(HELP_TOPICS).toHaveLength(22);
    expect(new Set(HELP_TOPICS.map((t) => t.id)).size).toBe(22);
    const count = (k: string) => HELP_TOPICS.filter((t) => t.kind === k).length;
    expect([count("guide"), count("term"), count("module")]).toEqual([6, 10, 6]);
    expect(byId[FIRST_HELP_TOPIC]!.title).toBe("Organizations and workspaces");
  });

  it("have every section their kind shows: rules only for terms and modules, a walk-through, notes and related topics for all", () => {
    for (const t of HELP_TOPICS) {
      expect(t.title && t.short && t.problem && t.callout.label && t.callout.text, t.id).toBeTruthy();
      expect(t.how.length, t.id).toBeGreaterThan(0);
      expect(t.walk.length, t.id).toBeGreaterThan(0);
      expect(t.walk[0]!.do, t.id).toBe("Open the example on this topic.");
      expect(!!t.rules?.length, t.id).toBe(t.kind !== "guide");
      expect(t.notes.length, t.id).toBeGreaterThan(0);
      expect(t.related.length, t.id).toBeGreaterThan(0);
      expect(!!t.open.select, t.id).toBe(t.kind === "term");
    }
  });

  // fix/help-1-content (Q1): the inline marks are well formed; the lead is plain text (the "?" popover shows it as is)
  it("write their marks right, and their lead without marks", () => {
    for (const t of HELP_TOPICS) {
      expect(helpPlain(t.short), t.id).toBe(t.short);
      for (const text of topicTexts(t)) expect(helpMarkError(text), `${t.id}: ${text}`).toBeNull();
    }
  });

  // fix/help-1-content (B6): a related topic is an active one, or one still to come by its title, with a reason
  it("relate to active topics or to topics still to come by their titles, each with a reason", () => {
    const ids = new Set(HELP_TOPICS.map((t) => t.id));
    for (const t of HELP_TOPICS) {
      for (const r of t.related) {
        expect(r.why.length, t.id).toBeGreaterThan(0);
        if ("topic" in r) expect(ids.has(r.topic) && r.topic !== t.id, `${t.id} → ${r.topic}`).toBe(true);
        else expect(soonSlice(r.soon), `${t.id} → ${r.soon}`).not.toBeNull();
      }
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

  // fix/help-1-content: a few of the changes the app made to the accepted texts (step 1's §2, step 3's list)
  it("carry the app's words where they differ from the accepted texts", () => {
    const all = (id: string) => topicTexts(byId[id]!).join("\n");
    expect(all("a_orgs")).toContain("«You are a reader here: read-only.»");
    expect(all("keys")).toContain("`Paste attribute “…”`");
    expect(all("calc")).toContain("«Choose the attributes it is calculated from.»");
    expect(all("m_baselines")).toContain("rule (changed)");
    expect(all("m_baselines")).toContain("«Give the baseline a name.»");
    expect(all("m_infocube")).toContain("only while the workspace has no facts or dimensions");
    expect(all("m_dv2")).toContain("«Satellite with 1 descriptive column»");
    for (const t of HELP_TOPICS) expect(all(t.id), t.id).not.toMatch(/\[CC:|\[seed:|Copy of|If not found|send a proposal|An organization's owner or admin/);
  });
});

/** Every text of a topic with marks: the problem, the callout, the steps, the walk-through, the rules, the notes. */
function topicTexts(t: HelpTopic): string[] {
  const how = t.how.flatMap((s) => (typeof s === "string" ? [s] : [s.text, ...s.items]));
  return [t.problem, t.callout.text, ...how, t.exampleIntro ?? "", ...t.walk.flatMap((w) => [w.do, w.see]), ...(t.rules ?? []).flatMap((r) => [r.when, r.what]), ...t.notes.flatMap((n) => [n.title, n.text])].filter(Boolean);
}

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
