// The help's topics (slice 48, step 3a; S48-03, AC-5): 22 active topics in their kinds and chapters, the 75 still to come
// with their help slice, the texts Łukasz accepted, and every "Open in example" a place of the example's seed with its
// object on its canvas. (Step 5's help test adds the "?" labels.)

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, workspaceCatalogItems } from "@/compose/catalog";
import { STORE_SCHEMA } from "@/compose/tables";
import { exampleStore } from "@/data/example/store";
import { stateOf } from "@/modules/infocatalog/domain/address";
import seed from "@/data/example/example-db.json";
import { EXAMPLE_IDS, exampleId } from "@/data/example/ids";
import { EXAMPLE_OVERVIEW_PLACE, helpPlace, helpPlaces } from "@/data/example/places";
import { FIRST_HELP_TOPIC, HELP_CHAPTERS, HELP_SOON, HELP_TOPICS, soonSlice, type HelpTopic } from "@/domain/help/topics";
import { helpMarkError, helpPlain } from "@/domain/help/inline";

const byId = Object.fromEntries(HELP_TOPICS.map((t) => [t.id, t]));

describe("the help's topics", () => {
  it("are 100, with unique ids: 19 guides, 56 terms, 6 modules; the page opens on Organizations and workspaces (slice 50: chapter B's 8; slice 51: chapter C's 11; slice 52: chapter D's 5; slice 53: chapter G's 11; slice 55: chapter E's 6 and I's 2; slice 56: chapter F's 9; slice 57: chapter H's 7; slice 58: chapter J's 7; slice 59: chapter K's 4; slice 60: chapter F's guide; slice 61: chapter A's guide; slice 64: chapter F's guide)", () => {
    expect(HELP_TOPICS).toHaveLength(100);
    expect(new Set(HELP_TOPICS.map((t) => t.id)).size).toBe(100);
    const count = (k: string) => HELP_TOPICS.filter((t) => t.kind === k).length;
    expect([count("guide"), count("term"), count("module")]).toEqual([38, 56, 6]);
    // slice 61 (D-S9): chapter A's guide «Export the model», after «Show on canvas and model checks»
    expect(HELP_TOPICS.filter((t) => t.chapter === "A").map((t) => t.id)).toEqual(["a_orgs", "a_projects", "a_panels", "a_nav", "a_show", "a_unfinished", "a_export", "a_help"]); // slice 66: the guide «Not finished yet»
    // slice 59 (Help 5b, D-K1, D-K2, D-T1): chapter K's four guides on the example's workspace home, its tabs or its
    // overview; chapter L its module topic only
    expect(HELP_TOPICS.filter((t) => t.chapter === "K").map((t) => t.id)).toEqual(["k_roles", "k_archive", "k_settings", "k_theme", "k_agent", "k_mcp"]); // slice 70: the guide «Asking the agent»; slice 65: the guide «Connecting your own AI tool (MCP)» last
    for (const t of HELP_TOPICS.filter((x) => x.chapter === "K")) expect(t.kind, t.id).toBe("guide");
    expect(HELP_TOPICS.filter((t) => t.chapter === "L").map((t) => t.id)).toEqual(["m_dv2"]);
    // slice 58 (Help 5a, D-J1, D-T4): chapter J, the module first, its seven guides in the chapter's order
    expect(HELP_TOPICS.filter((t) => t.chapter === "J").map((t) => t.id)).toEqual(["m_infocatalog", "j_entry", "j_search", "j_lineage", "j_table", "j_people", "j_completeness", "j_concept"]);
    for (const t of HELP_TOPICS.filter((x) => x.chapter === "J" && x.kind !== "module")) expect([t.kind, "catalog" in t.open], t.id).toEqual(["guide", true]);
    // slice 57 (Help 4c, D-V1, D-V4, D-T4): chapter H, the module first, its guides in order; the seventh listed in I too
    const listed = (c: string) => HELP_TOPICS.filter((t) => t.chapter === c || t.also === c).map((t) => t.id);
    expect(listed("H")).toEqual(["m_infodoc", "h_documents", "h_sections", "h_figures", "h_language", "h_print", "h_markdown", "h_baseline_docs"]);
    expect(listed("I")).toEqual(["m_baselines", "i_create", "i_compare", "h_baseline_docs"]);
    expect(HELP_TOPICS.filter((t) => t.also).map((t) => [t.id, t.chapter, t.also])).toEqual([["h_baseline_docs", "H", "I"]]);
    for (const t of HELP_TOPICS.filter((x) => x.chapter === "H")) expect(t.kind === "module" || t.kind === "guide", t.id).toBe(true);
    // slice 56 (Help 4b, D-F2): chapter F's order, topic 9 «The page outline»; slice 60 (D-S10): the guide «A canvas in a
    // new window» last
    expect(HELP_TOPICS.filter((t) => t.chapter === "F").map((t) => t.title)).toEqual([
      "Frames", "Notes", "Labels and pins", "Live canvases and the working context", "Focus and the layers", "The Changes view", "Names or aliases on a canvas", "IE and UML notation", "The page outline", "A canvas in a new window", "Add context to a canvas",
    ]);
    // slice 64 (D-T12): the guide «Add context to a canvas» last
    expect(HELP_TOPICS.find((t) => t.id === "f_context")!.kind).toBe("guide");
    expect(HELP_TOPICS.find((t) => t.id === "f_window")!.kind).toBe("guide");
    // slice 55 (Help 4a): chapter E's order; chapter I the module, then its two guides
    expect(HELP_TOPICS.filter((t) => t.chapter === "E").map((t) => t.id)).toEqual(["e_kinds", "e_breakdown", "e_linking", "e_coverage", "e_cards", "e_focus"]);
    expect(HELP_TOPICS.filter((t) => t.chapter === "I").map((t) => t.id)).toEqual(["m_baselines", "i_create", "i_compare"]);
    // slice 53 (D-G1): chapter G's order, the module first, Help 1's five slotted in, the bus matrix last
    expect(HELP_TOPICS.filter((t) => t.chapter === "G").map((t) => t.id)).toEqual([
      "m_infocube", "g_createdim", "g_feeds", "g_lookups", "fact", "measures", "g_calcmeasure", "scd", "roles", "unknown",
      "g_outriggers", "g_junk", "g_periodic", "g_accumulating", "g_factless", "g_aggregate", "g_busmatrix",
    ]);
    // slice 52 (D-E6): chapter D's order, Help 1's three slotted in, the module last
    expect(HELP_TOPICS.filter((t) => t.chapter === "D").map((t) => t.id)).toEqual(["direct", "transform", "d_combined", "inputs", "d_statuses", "d_typecheck", "d_sentback", "d_notes", "m_foureyes"]);
    expect(HELP_TOPICS.filter((t) => t.chapter === "B").map((t) => t.id)).toEqual(["b_systems", "b_import", "b_changes", "b_states", "b_rels", "b_class", "b_notes", "b_dvread"]);
    // slice 51 (D-C8): the chapter's order, Help 1's Keys and Calculated slotted in
    expect(HELP_TOPICS.filter((t) => t.chapter === "C").map((t) => t.id)).toEqual(["c_concepts", "c_entities", "c_attrs", "keys", "c_copy", "calc", "c_aliases", "c_rels", "c_roles", "c_self", "c_context", "c_informative", "c_conventions", "c_naming", "c_import_model"]);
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
      // a term opens its canvas with its object selected (its figure is that canvas)
      if (t.kind === "term") expect("canvas" in t.open && !!t.open.select, t.id).toBe(true);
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

  it("sit in the 12 chapters A–L, each with topics; nothing is still to come (slice 59, Help 5b, D-T4)", () => {
    expect(Object.keys(HELP_CHAPTERS)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"]);
    for (const t of HELP_TOPICS) expect(Object.keys(HELP_CHAPTERS)).toContain(t.chapter);
    for (const c of Object.keys(HELP_CHAPTERS)) expect(HELP_TOPICS.some((t) => t.chapter === c), c).toBe(true);
    expect(HELP_SOON).toEqual({});
    for (const t of HELP_TOPICS) for (const r of t.related) expect("topic" in r, `${t.id} → ${JSON.stringify(r)}`).toBe(true);
    // slice 59 (D-S1, D-S2, D-K2): nothing promises guests from another organization, Organization access or the
    // logical model's Data Vault reading
    for (const t of HELP_TOPICS) for (const text of topicTexts(t)) expect(text, t.id).not.toMatch(/still to come|Organization access|hubs from the logical model/);
    // slice 58 (D-J2): proposals are not built, and nothing promises them
    expect(JSON.stringify(HELP_SOON)).not.toContain("Proposals");
    // slice 56 (D-F2): a canvas in a new window is not built, and nothing promises it
    expect(JSON.stringify(HELP_SOON)).not.toContain("new window");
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
    // slice 50: the app's words where they differ from help-2a-topics.md (slice-50-acceptance.md, §2 and §12)
    expect(all("b_changes")).toContain("varchar(16) → varchar(20)");
    expect(all("b_changes")).toContain("`Decide column by column`");
    expect(all("b_changes")).toContain("«Not in the file. Was varchar(30).»");
    expect(all("b_systems")).toContain("with the ⋯ button beside its name");
    expect(all("b_import")).toContain("`Import into {system}`");
    expect(all("b_class")).toContain("Owners, Admins and Modelers");
    expect(all("b_dvread")).toContain("«Satellite with 4 descriptive columns»");
    expect(all("b_dvread")).toContain("«Link key END_STATION_ID with no relationship known: which table does it point to?»");
    // slice 51: the app's words where they differ from help-2b-topics.md (slice-51-acceptance.md, §2, §10, §11)
    expect(all("c_concepts")).toContain("`New concept`");
    expect(all("c_concepts")).toContain("«Entities are not deleted with a concept; move them first.»");
    expect(all("c_attrs")).toContain("«varchar(120) fits string(120).»");
    expect(all("c_copy")).toContain("«This attribute follows …. Use “Stop following” to change it.»");
    expect(all("c_aliases")).toContain("«Only editors change what this canvas shows»");
    expect(all("c_self")).toContain("«Each Customer belongs to zero or one Customer as Referrer.»");
    expect(all("direct")).toContain("«varchar(120) fits string(120).»");
    // slice 52 (D-E8, D-D5, D-E1): the two Drafts, and a Modeler who adds a note may still approve
    expect(all("m_foureyes")).toContain("Four mappings wait for Sam, and two of Alex's drafts are not ready for review yet.");
    expect(all("m_foureyes")).toContain("a Modeler who adds a note may still approve");
    expect(all("c_attrs")).toContain("its dot on the card is orange, with 2");
    // slice 52: chapter D in the app's words (slice-52-acceptance.md, §2 and §8)
    expect(all("d_typecheck")).toContain("«numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.»");
    // slice 66: the check's own words, no longer Model consistency's «Type conflicts»
    expect(all("d_typecheck")).toContain("«Types that do not fit»");
    expect(all("d_typecheck")).not.toContain("«Type conflicts»");
    expect(all("direct")).toContain("`Remove the rule`");
    expect(all("d_statuses")).toContain("«Mappings 60, drafts 2»");
    // slice 53: the app's words where they differ from help-3-topics.md (slice-53-acceptance.md, §2 and §12)
    expect(all("g_createdim")).toContain("«Another entity is already called “{name}”. Rename one of them if they mean different things.»");
    expect(all("g_createdim")).toContain("the bar's tooltip says «3 of 4 attributes fed from the logical model»");
    expect(all("g_feeds")).toContain("one row, Rental, «11 attributes»");
    expect(all("g_lookups")).toContain("«Each Bike row finds its Bike Model by model_code and takes model_name; when the code is empty or has no match, the value is “Unknown model”.»");
    expect(all("g_calcmeasure")).toContain("«Every input is fed.»");
    expect(all("g_outriggers")).toContain("«Dimension · Outrigger»");
    expect(all("g_junk")).toContain("`0 · keep`");
    expect(all("g_busmatrix")).toContain("«Fact Bike Repair uses Dim Date as Repaired: repaired_date_key»");
    expect(all("d_statuses")).toContain("`Mappings included`");
    expect(all("d_sentback")).toContain("`Mapping no longer fits the source`");
    expect(all("d_sentback")).toContain("rule (changed)");
    expect(all("d_combined")).toContain("the rule is dropped");
    expect(all("d_notes")).toContain("the mapping you merge from");
    // slice 55: the app's words where they differ from help-4a-topics.md (slice-55-acceptance.md, §2, D-S1, D-S2)
    expect(all("e_kinds")).toContain("`New requirement` at the foot of the tab (for those who edit the model; the example's readers see the result only)");
    expect(all("e_kinds")).toContain("the text is kept and comes back with the kind");
    expect(all("e_breakdown")).toContain("«BR-7 is already part of BR-6, so BR-6 cannot be part of it.»");
    expect(all("e_breakdown")).toContain("«nothing traced yet»");
    expect(all("e_linking")).toContain("BR-2, linked to attributes, does not reach the table.");
    expect(all("e_coverage")).toContain("the bar is all orange: mapped, covering nothing");
    expect(all("e_cards")).toContain("`All` (Everything)");
    expect(all("e_cards")).toContain("The requirements' diamond with 3");
    expect(all("e_focus")).toContain("Focus does not follow the feeds up to the star");
    expect(all("e_focus")).toContain("a requirement card's has not");
    expect(all("i_create")).toContain("projects, canvases and frames");
    expect(all("i_create")).toContain("not attributes");
    expect(all("a_projects")).toContain("Eight canvases, one per topic");
    // slice 57: the app's words where they differ from help-4c-topics.md (slice-57-acceptance.md, §2, §12, D-S2 to D-S7)
    expect(all("h_documents")).toContain("Sign-off package for the client, Source-to-target specification for ETL");
    expect(all("h_documents")).toContain("choose the projects under Scope first");
    expect(all("h_sections")).toContain("Source-to-target mapping, Source tables, Dimensional model (InfoCube's), Data quality rules");
    expect(all("h_sections")).toContain("«A document holds at most 50 sections.»");
    expect(all("h_figures")).toContain("Topic: Statuses");
    expect(all("h_figures")).toContain("`Orientation`: «As the document», «Portrait» or «Landscape, turned».");
    expect(all("h_language")).toContain("«Zmiany od “Stage 1 sign-off”»");
    expect(all("h_print")).toContain("«“Draft” mark»");
    expect(all("h_print")).toContain("Press `Print`.");
    expect(all("h_baseline_docs")).toContain("«Dodane (3)» and «Zmienione (6)»");
    expect(all("m_infodoc")).toContain("three shared documents");
    // slice 58: the app's words where they differ from help-5a-topics.md (slice-58-acceptance.md, §2, D-S1 to D-S7)
    expect(all("j_entry")).toContain("`Write a catalog entry` (or `Edit catalog entry`)");
    expect(all("j_entry")).toContain("«Personal data: made-up values only.»");
    expect(all("j_search")).toContain("Five results: the attribute email");
    expect(all("j_search")).toContain("`+ Condition`: `Has` → `Requirement or rule`");
    expect(all("j_search")).toContain("WIND_DIR, CAPACITY and CREATED_BY");
    expect(all("j_lineage")).toContain("BR-2, BR-4 and BR-7");
    expect(all("j_lineage")).toContain("The canvas Topic: Transformation, with Rental.price selected.");
    expect(all("j_table")).toContain("`Related to` Customer");
    expect(all("j_table")).toContain("Owner: Operations team · Steward: Sam Reviewer");
    expect(all("j_people")).toContain("The example's organization has none.");
    expect(all("j_completeness")).toContain("«3 of 4 filled»: only Description missing");
    expect(all("j_completeness")).toContain("«2 of 4 filled»: Owner and Data steward missing");
    expect(all("j_concept")).toContain("«People who hold an account and rent bikes: their account, contact data and who referred them.»");
    expect(all("j_concept")).toContain("The canvas Topic: Direct copy");
    for (const t of HELP_TOPICS) expect(all(t.id), t.id).not.toMatch(/\[CC:|\[seed:|Copy of|If not found|send a proposal|An organization's owner or admin/);
  });
});

/** Every text of a topic with marks: the problem, the callout, the steps, the walk-through, the rules, the notes. */
function topicTexts(t: HelpTopic): string[] {
  const how = t.how.flatMap((s) => (typeof s === "string" ? [s] : [s.text, ...s.items]));
  return [t.problem, t.callout.text, ...how, t.exampleIntro ?? "", ...t.walk.flatMap((w) => [w.do, w.see]), ...(t.rules ?? []).flatMap((r) => [r.when, r.what]), ...t.notes.flatMap((n) => [n.title, n.text])].filter(Boolean);
}

describe("Open in example", () => {
  // fix/help-1-content, step 4 (Q3, FH-02): every topic its own place, of five kinds
  it("gives every topic a place of its own, with the words under the button", () => {
    const places = helpPlaces();
    expect(Object.keys(places).filter((k) => k !== EXAMPLE_OVERVIEW_PLACE)).toHaveLength(100);
    // slice 55 (the PRD, D-R3; Łukasz, 12 December 2026): Creating a baseline opens the Baselines tab, as the module
    // Baselines has since Help 1: the one place two topics share, as a guide whose reader cannot create a baseline in the
    // read-only example has nothing else to open
    // slice 57 (D-S6): Documents and presets opens the Documentation tab, as the module InfoDocumenter has since Help 1
    // slice 58 (D-S6): The catalog entry opens the example's catalog with Customer open, as the module InfoCatalog has
    // slice 59 (D-S5): Archiving a workspace opens the workspace home, as Organizations and workspaces does: a reader of the
    // example sees no archive control, and the home is where an Owner finds it
    // slice 60 (D-S10): A canvas in a new window opens the example's overview, as Theme does: the example is a window of its
    // own and its tabs have no menu, so there is nothing more of the feature to show there
    // slice 61 (D-S9): Export the model opens the workspace home, as Organizations and workspaces does: the button is on its
    // Overview
    // slice 63 (AC-8): Naming rules opens the conventions tab, as Metadata conventions does: the box is on it
    // slice 65: the guide about connecting an AI tool opens the Settings tab, as Settings does: the box «Agent access (read)» is on it
    const SHARED: Record<string, string> = { i_create: "m_baselines", h_documents: "m_infodoc", j_entry: "m_infocatalog", k_archive: "a_orgs", f_window: "k_theme", a_export: "a_orgs", c_naming: "c_conventions", k_mcp: "k_settings" };
    for (const [t, other] of Object.entries(SHARED)) expect(places[t]!.href, t).toBe(places[other]!.href);
    const hrefs = HELP_TOPICS.filter((t) => !SHARED[t.id]).map((t) => places[t.id]!.href);
    expect(new Set(hrefs).size, "no two topics share a place").toBe(92);
    expect(Object.fromEntries(HELP_TOPICS.map((t) => [t.id, places[t.id]!.where]))).toEqual(PLACE_WORDS);
    expect(places[EXAMPLE_OVERVIEW_PLACE]).toEqual({ href: expect.stringContaining(exampleId("canvas:overview")), where: "on its overview" });
  });

  it("opens the place's own address: a canvas's arrival, a home's tab, a project's home, the catalog's item", () => {
    const places = helpPlaces();
    expect(places.a_orgs!.href).toBe(`/w/${EXAMPLE_IDS.workspace}`);
    expect(places.m_infodoc!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=docs`);
    expect(places.m_baselines!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=baselines`);
    // slice 51 (C11): the workspace's conventions
    expect(places.c_conventions!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=conventions`);
    expect(places.a_unfinished!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:c")}`);
    expect(places.a_projects!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:a")}`);
    expect(places.m_infocube!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:g")}`);
    expect(places.m_dv2!.href).toContain(`?card=source:${exampleId("table:customer")}`);
    expect(places.m_infocatalog!.href).toBe(`/catalog?org=${EXAMPLE_IDS.organization}&item=entity:${EXAMPLE_IDS.workspace}:${exampleId("entity:customer")}`);
    expect(places.a_show!.href).not.toContain("?");
    // slice 58 (D-S6, D-T2): an item of any kind, a query, the lineage table from an item
    const ref = (kind: string, key: string) => `${kind}:${EXAMPLE_IDS.workspace}:${exampleId(key)}`;
    const cat = `/catalog?org=${EXAMPLE_IDS.organization}`;
    expect(places.j_search!.href).toBe(`${cat}&q=email`);
    expect(places.j_lineage!.href).toBe(`${cat}&item=${ref("source_column", "column:rental.PRICE")}`);
    expect(places.j_table!.href).toBe(`${cat}&tab=lineage&start=${ref("entity", "entity:customer")}`);
    expect(places.j_people!.href).toBe(`${cat}&item=${ref("source_table", "table:bike")}`);
    expect(places.j_completeness!.href).toBe(`${cat}&item=${ref("entity", "entity:bike")}`);
    expect(places.j_concept!.href).toBe(`${cat}&item=${ref("concept", "concept:cust")}`);
    // slice 59 (D-S5, D-T2): chapter K's People and Settings tabs, the home, the overview canvas
    expect(places.k_roles!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=people`);
    expect(places.k_archive!.href).toBe(`/w/${EXAMPLE_IDS.workspace}`);
    expect(places.k_settings!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=settings`);
    expect(places.k_theme!.href).toBe(places[EXAMPLE_OVERVIEW_PLACE]!.href);
    // slice 50: a source system's panel and a source column's row
    expect(places.b_import!.href).toContain(`?system=${exampleId("system:BOOKING")}`);
    expect(places.b_changes!.href).toContain(`?system=${exampleId("system:FLEET")}`);
    expect(places.b_class!.href).toContain(`?row=${exampleId("column:customer.CUST_NO")}`);
    // slice 53 (D-H7, D-T6): the bus matrix opened over Topic: Fact and grain
    expect(places.g_busmatrix!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:g")}/c/${exampleId("canvas:fact")}?dialog=bus-matrix`);
    // slice 55 (D-S5): a requirement's arrival; Stage 1 sign-off's Compare on the Baselines tab
    expect(places.e_kinds!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:e")}/c/${exampleId("canvas:reqkinds")}?req=${exampleId("requirement:BR-4")}`);
    expect(places.i_create!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=baselines`);
    expect(places.i_compare!.href).toBe(`/w/${EXAMPLE_IDS.workspace}?tab=baselines&dialog=compare:${exampleId("baseline:stage-1")}`);
    // slice 57 (D-S6, D-T3): a document's pages, its editor, its editor with a section selected
    const doc = (key: string) => `/w/${EXAMPLE_IDS.workspace}/d/${exampleId(`infodoc:document:${key}`)}`;
    expect(places.h_sections!.href).toBe(`${doc("s2t")}?section=s2t`);
    expect(places.h_figures!.href).toBe(`${doc("s2t")}?section=diagrams`);
    expect(places.h_language!.href).toBe(`${doc("signoff")}/view`);
    expect(places.h_print!.href).toBe(`${doc("s2t")}/view`);
    expect(places.h_markdown!.href).toBe(doc("dictionary"));
    expect(places.h_baseline_docs!.href).toBe(`${doc("signoff")}?section=changes`);
    // slice 56 (D-T5): a frame's and a note's arrivals
    expect(places.f_frames!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:f")}/c/${exampleId("canvas:frames")}?frame=${exampleId("frame:frames:booking")}`);
    expect(places.f_notes!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:f")}/c/${exampleId("canvas:canvasnotes")}?note=${exampleId("note:rental")}`);
    expect(places.b_dvread!.href).toBe(`/w/${EXAMPLE_IDS.workspace}/p/${exampleId("project:b")}/c/${exampleId("canvas:dvreading")}?card=source:${exampleId("table:rental")}`);
  });

  it("selects an object that exists and is on the topic's canvas", () => {
    const cardsOn = (canvas: string) => seed.canvas_item.filter((i) => i.canvas_id === exampleId(`canvas:${canvas}`));
    const entityOf = (attributeId: string) => seed.attribute.find((a) => a.id === attributeId)!.entity_id;
    for (const t of HELP_TOPICS) {
      const open = t.open;
      if (!("canvas" in open) || !open.select) continue;
      const { t: kind, key } = open.select;
      const id = exampleId(key);
      const cards = cardsOn(open.canvas);
      const onCanvas = (entityId: string) => cards.some((c) => c.entity_id === entityId);
      if (kind === "entity") expect(onCanvas(id), t.id).toBe(true);
      if (kind === "attr") expect(onCanvas(entityOf(id)), t.id).toBe(true);
      if (kind === "map") expect(onCanvas(entityOf(seed.mapping.find((m) => m.id === id)!.attribute_id)), t.id).toBe(true);
      if (kind === "cmap") expect(onCanvas(entityOf(seed.cube_mapping.find((m) => m.id === id)!.attribute_id)), t.id).toBe(true);
      if (kind === "table") expect(cards.some((c) => c.source_table_id === id), t.id).toBe(true);
      // slice 50: a column's table is on the canvas; a system has a table there
      if (kind === "column") expect(cards.some((c) => c.source_table_id === seed.source_column.find((x) => x.id === id)!.source_table_id), t.id).toBe(true);
      if (kind === "system") expect(cards.some((c) => seed.source_table.find((x) => x.id === c.source_table_id)?.source_system_id === id), t.id).toBe(true);
      // slice 55: a requirement has its card on the canvas
      if (kind === "req") expect(cards.some((c) => c.requirement_id === id), t.id).toBe(true);
      // slice 56: a frame or a note of the topic's canvas
      if (kind === "frame") expect(seed.frame.find((f) => f.id === id)?.canvas_id, t.id).toBe(exampleId(`canvas:${open.canvas}`));
      if (kind === "note") expect(seed.note.find((n) => n.id === id)?.canvas_id, t.id).toBe(exampleId(`canvas:${open.canvas}`));
      if (kind === "rel") {
        const r = seed.relationship.find((x) => x.id === id)!;
        expect(onCanvas(r.from_entity_id) && onCanvas(r.to_entity_id), t.id).toBe(true);
      }
    }
  });

  it("refuses an object the seed lacks", () => {
    expect(() => helpPlace({ ...byId.direct!, open: { canvas: "direct", select: { t: "map", key: "mapping:nothing" } } })).toThrow(/no mapping/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { canvas: "nowhere" } })).toThrow(/no canvas/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { project: "z" } })).toThrow(/no project/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { catalog: { item: { kind: "entity", key: "entity:nothing" } } } })).toThrow(/no entity/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { catalog: { table: { start: { kind: "source_column", key: "column:rental.NOTHING" } } } } })).toThrow(/no source column/);
    expect(() => helpPlace({ ...byId.a_orgs!, open: { catalog: {} } })).toThrow(/names an item, a query or the lineage table/);
  });
});

// slice 58 (D-T2): a catalog place reads back through InfoCatalog's own address to what it names, and its item and its
// table's start are items the example's catalog shows (`places.ts` writes the address itself: the data layer may not
// import the module)
describe("Open in example in the catalog (slice 58)", () => {
  it("reads every catalog place back to its item, query and table, each an item the catalog shows", async () => {
    const read = await exampleStore(STORE_SCHEMA).catalog.read("01a0f9e9-2000-7588-bf2c-d0927cb58233", new Set(), { organizationId: EXAMPLE_IDS.organization, workspaceId: null }, CATALOG_TABLES);
    const shown = new Set(workspaceCatalogItems(read!.snapshots[0]!).map((i) => `${i.kind}:${EXAMPLE_IDS.workspace}:${i.id}`));
    const places = helpPlaces();
    const catalogTopics = HELP_TOPICS.filter((t) => "catalog" in t.open);
    expect(catalogTopics.map((t) => t.id)).toEqual(["m_infocatalog", "j_entry", "j_search", "j_lineage", "j_table", "j_people", "j_completeness", "j_concept"]);
    for (const t of catalogTopics) {
      const open = (t.open as { catalog: { item?: { kind: string; key: string }; q?: string; table?: { start: { kind: string; key: string } } } }).catalog;
      const url = new URL(places[t.id]!.href, "http://x");
      expect(url.pathname, t.id).toBe("/catalog");
      const state = stateOf(Object.fromEntries(url.searchParams), url.searchParams.get("org")!);
      const refOf = (x: { kind: string; key: string }) => `${x.kind}:${EXAMPLE_IDS.workspace}:${exampleId(x.key)}`;
      expect([state.org, state.q, state.item, state.tab, state.tab === "lineage" ? state.table.start : null], t.id).toEqual([
        EXAMPLE_IDS.organization,
        open.q ?? "",
        open.item ? refOf(open.item) : null,
        open.table ? "lineage" : "search",
        open.table ? refOf(open.table.start) : null,
      ]);
      for (const x of [open.item, open.table?.start]) if (x) expect(shown.has(refOf(x)), `${t.id}: ${x.key}`).toBe(true);
    }
  });
});

/** The words under each topic's "Open in example" (step 4's table). */
const PLACE_WORDS: Record<string, string> = {
  a_orgs: "on its workspace home",
  a_projects: "on the project home of Learn: A Getting started",
  a_panels: "on the canvas Overview: logical model, with Rental selected",
  a_nav: "on the canvas Overview: logical model, with Customer.email selected",
  a_show: "on the canvas Topic: Unknown member",
  a_unfinished: "on the project home of Learn: C The logical model",
  a_export: "on its workspace home",
  a_help: "on the canvas Topic: Direct copy, with CUSTOMER.FIRST_NAME → Customer.first_name selected",
  b_systems: "on the canvas Topic: Source systems",
  b_import: "on the canvas Topic: Source systems, with the system BOOKING selected",
  b_changes: "on the canvas Topic: Re-import, with the system FLEET selected",
  b_states: "on the canvas Topic: Column states, with the table CUSTOMER selected",
  b_rels: "on the canvas Topic: Source relationships, with the table RENTAL selected",
  b_class: "on the canvas Topic: Classifications, with the column CUSTOMER.CUST_NO selected",
  b_notes: "on the canvas Topic: Notes, with the column RENTAL.STATUS_CD selected",
  b_dvread: "on the canvas Topic: Data Vault reading, with the table RENTAL selected",
  c_concepts: "on the canvas Topic: Concepts, with Customer selected",
  c_entities: "on the canvas Topic: Entities and stereotypes, with Customer selected",
  c_attrs: "on the canvas Topic: Attributes, with Customer.email selected",
  keys: "on the canvas Topic: Keys and copies, with Bike.model_code selected",
  c_copy: "on the canvas Topic: Copy and paste, with City Mobility Report.station_code selected",
  calc: "on the canvas Topic: Calculated attribute, with Rental.duration_min selected",
  c_aliases: "on the canvas Topic: Aliases, with Customer selected",
  c_rels: "on the canvas Topic: Relationships, with the relationship Customer rents Rental selected",
  c_roles: "on the canvas Topic: Roles, with the relationship Start station selected",
  c_self: "on the canvas Topic: Self relationship, with the relationship Referrer selected",
  c_context: "on the canvas Topic: Context entity, with Weather selected",
  c_informative: "on the canvas Topic: Informative entity, with City Mobility Report selected",
  c_conventions: "on its Metadata conventions tab",
  c_naming: "on its Metadata conventions tab",
  c_import_model: "on the canvas Topic: Concepts",
  direct: "on the canvas Topic: Direct copy, with CUSTOMER.EMAIL → Customer.email selected",
  transform: "on the canvas Topic: Transformation, with RENTAL.STATUS_CD → Rental.status selected",
  inputs: "on the canvas Topic: Several inputs, with the mapping into Dim Customer.full_name selected",
  // slice 52: chapter D's five
  d_combined: "on the canvas Topic: Combined mapping, with STATION_STATUS.LAT → Station.geo_point selected",
  d_statuses: "on the canvas Topic: Statuses, with CUSTOMER.EMAIL → Customer.email selected",
  d_typecheck: "on the canvas Topic: Type check, with STATION_STATUS.LAT → Station.geo_point selected",
  d_sentback: "on the canvas Topic: Sent back to review, with BIKE.SERIAL_NO → Bike.serial_number selected",
  d_notes: "on the canvas Topic: Mapping notes, with DAILY_WEATHER.OBS_DATE → City Mobility Report.rainy_days selected",
  fact: "on the canvas Topic: Fact and grain, with Fact Rental selected",
  measures: "on the canvas Topic: Measures, with Fact Rental.price selected",
  scd: "on the canvas Topic: History (SCD), with Dim Customer selected",
  roles: "on the canvas Topic: Role-playing dimensions, with the relationship Start station selected",
  unknown: "on the canvas Topic: Unknown member, with Dim Bike selected",
  // slice 53 (Help 3): chapter G's
  g_createdim: "on the canvas Topic: Create a dimension, with Dim Station selected",
  g_feeds: "on the canvas Topic: Dimensional mappings, with Fact Rental.price selected",
  g_lookups: "on the canvas Topic: Lookups, with the mapping into Dim Bike.model_name selected",
  g_calcmeasure: "on the canvas Topic: Calculated measure, with Fact Rental Monthly.avg_price selected",
  g_outriggers: "on the canvas Topic: Outriggers, with Dim Date selected",
  g_junk: "on the canvas Topic: Junk dimension, with Dim Rental Flags selected",
  g_periodic: "on the canvas Topic: Periodic snapshot, with Fact Station Availability selected",
  g_accumulating: "on the canvas Topic: Accumulating snapshot, with Fact Bike Repair selected",
  g_factless: "on the canvas Topic: Factless fact, with Fact Maintenance Visit selected",
  g_aggregate: "on the canvas Topic: Aggregate fact, with Fact Rental Monthly selected",
  g_busmatrix: "on the canvas Topic: Fact and grain, with the Bus matrix open",
  m_infocube: "on the project home of Learn: G InfoCube",
  m_infodoc: "on its Documentation tab",
  m_baselines: "on its Baselines tab",
  m_infocatalog: "in its catalog, with Customer open",
  // slice 58 (D-S6, D-T2): the example's catalog
  j_entry: "in its catalog, with Customer open",
  j_search: "in its catalog, with «email» searched",
  j_lineage: "in its catalog, with the column RENTAL.PRICE open",
  j_table: "in its catalog's lineage table, from Customer",
  j_people: "in its catalog, with the table BIKE open",
  j_completeness: "in its catalog, with Bike open",
  j_concept: "in its catalog, with the concept Customer open",
  m_foureyes: "on the canvas Topic: Direct copy, with CUSTOMER.PHONE → Customer.phone selected",
  // slice 55 (Help 4a): chapters E and I
  e_kinds: "on the canvas Topic: Requirement kinds, with BR-4 selected",
  e_breakdown: "on the canvas Topic: Breaking a need down, with BR-6 selected",
  e_linking: "on the canvas Topic: Linking, with Rental.price selected",
  e_coverage: "on the canvas Topic: Coverage, with BR-7 selected",
  e_cards: "on the canvas Topic: Requirement cards, with BR-2 selected",
  e_focus: "on the canvas Topic: Focus on a requirement, with BR-2 selected",
  i_create: "on its Baselines tab",
  i_compare: "on its Baselines tab, with Compare “Stage 1 sign-off” open",
  // slice 57 (D-S6, D-T3): the example's documents
  h_documents: "on its Documentation tab",
  h_sections: "in the editor of “Source-to-target specification for ETL”, with Source-to-target mapping selected",
  h_figures: "in the editor of “Source-to-target specification for ETL”, with Diagrams selected",
  h_language: "on the pages of “Sign-off package for the client”",
  h_print: "on the pages of “Source-to-target specification for ETL”",
  h_markdown: "in the editor of “Data dictionary for the business”",
  h_baseline_docs: "in the editor of “Sign-off package for the client”, with Changes since a baseline selected",
  k_roles: "on its People tab",
  k_archive: "on its workspace home",
  k_settings: "on its Settings tab",
  k_theme: "on its overview",
  k_agent: "on the canvas Overview: logical model, with Rental.price selected",
  k_mcp: "on its Settings tab",
  m_dv2: "on the canvas Topic: Direct copy, with the table CUSTOMER selected",
  // slice 56 (Help 4b): chapter F
  f_frames: "on the canvas Topic: Frames, with the frame BOOKING selected",
  f_notes: "on the canvas Topic: Canvas notes, with the note on Rental selected",
  f_labels: "on the canvas Topic: Labels, with Customer.email selected",
  f_live: "on the canvas GDPR-3, with Customer.email selected",
  f_focus: "on the canvas Topic: Focus and the layers, with Rental.start_station_id selected",
  f_changes: "on the canvas Topic: Changes view, with the table BIKE selected",
  f_names: "on the canvas Topic: Names on a canvas, with Customer selected",
  f_notation: "on the canvas Topic: Notation, with the relationship Customer rents Rental selected",
  f_outline: "on the canvas Topic: Page outline, with Bike selected",
  f_window: "on its overview",
  // slice 64
  f_context: "on the canvas Overview: logical model, with Bike selected",
};
