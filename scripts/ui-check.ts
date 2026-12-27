// Slice 37 (S37-02, S37-03, Q6): the automatic UI check. It opens the demo on a dev server of its own and, on every
// screen of the list at 1280, 1440 and 1920 px in light and dark and at 390 px in light, lists:
// - controls overlapping another by more than 2 px (one not inside the other);
// - controls past the screen's edge;
// - targets smaller than 24 × 24 px (with WCAG 2.5.8's spacing exception decided);
// - text cut without an ellipsis;
// - a page wider than the screen;
// - an inventory of every control's height, font size, radius and edge, grouped into kinds.
// It writes a Markdown report, its JSON and the screenshots. The rules are pure (scripts/lib/ui-check-rules.ts).
//
//   npm run ui:check -- --label before            # .data/ui-check/before-<yyyymmdd-hhmm>/
//   npm run ui:check -- --label after --only canvas,editor --widths 1440 --themes light
//   npm run ui:check -- --label left-min --only canvas --left-width 200   (slice 49: the left panel at a width)
//   npm run ui:check -- --url http://127.0.0.1:3001 --label demo    # against a running server (its data, not ours)
//   npm run ui:check -- --compare <before folder> <after folder> [--slice 38]   # slice-<n>-before-and-after.html: the summary, the findings
//                                                                    left with their slice, each screen before and after
//
// Its data (A8, Łukasz 26 November 2026) is a file of its own, .data/ui-check-db.json, reset from the demo data on
// every run, with a few long names. It never reads or writes the development file or the demo's file. The server is
// `next dev` on 127.0.0.1:3400 with its own build folder (.next-ui-check). Not part of the e2e run or of CI.

import { DATA_WAREHOUSE_PRESET } from "../src/compose/naming";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { addNewestDemoData } from "../src/compose/seed";
import { addWideBus } from "../src/modules/infocube/data/wide-bus";
import { resetDevData } from "../src/data/local/dev-data";
import { SEED_IDS } from "../src/data/local/seed";
import { normClassification } from "../src/domain/model/classifications";
import { EXAMPLE_OVERVIEW_PLACE, helpPlaces } from "../src/data/example/places";
import { uuidv7 } from "../src/domain/ids";
import { DICTIONARY_DEFAULTS, OVERVIEW_DEFAULTS, READINESS_DEFAULTS } from "../src/modules/infodocumenter/domain/sections";
import type { DevDb } from "../src/data/local/schema";
import { GROUPS, describe, isCutWithoutEllipsis, kinds, overlaps, pastTheEdge, smallTargets, spilling, crowdedTexts, coversOver, shownText, type Control, type Cover, type KindCount, type TextBox, type TextPart } from "./lib/ui-check-rules";

import { chooseOption } from "../e2e/choose";

/** Slice 62's samples, read from disk (D-S9: the app has none). */
const LDM_SAMPLE = (name: string) => readFileSync(path.resolve("src", "domain", "ldm", "samples", name), "utf8");
const PORT = 3400;
const HOST = "127.0.0.1";
const DATA = path.resolve(".data", "ui-check-db.json");
const REFUSED = [path.resolve(".data", "dev-db.json"), path.resolve(".data", "demo-db.json")].map((p) => p.toLowerCase());
const OUT_ROOT = path.resolve(".data", "ui-check");

// ---------- arguments ----------
const argv = process.argv.slice(2);
const arg = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const list = (v: string | undefined) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : undefined);

type Theme = "light" | "dark";
interface View {
  readonly width: number;
  readonly height: number;
  readonly theme: Theme;
}
const ALL_VIEWS: readonly View[] = [
  ...[1280, 1440, 1920].flatMap((width) => (["light", "dark"] as const).map((theme) => ({ width, height: 900, theme }))),
  { width: 390, height: 844, theme: "light" },
];

// ---------- the data ----------
interface Ids {
  /** Slice 49 (step 8): a frame on "Customer & orders" and a live label, for their panels (null without one). */
  frame: string | null;
  label: string | null;
  ws: string;
  project: string;
  canvas: string;
  starProject: string;
  /** “Order lines & products” (its long name, A8), in the star's project: the narrow canvas (slice 38). */
  narrow: string;
  star: string;
  entity: string;
  attribute: string;
  table: string;
  mapping: string;
  /** Slice 66: a direct mapping that keeps a rule («Remove the rule»). */
  ruleMapping: string;
  requirement: string;
  note: string | null;
  cubeMapping: string;
  fact: string;
  dimension: string;
  document: string;
  /** Slice 46: the demo's "Retail Co – data dictionary". */
  dictionary: string;
  /** Slice 42: Customer's segment_code (the check's rich entry), email (personal data), last_order_id (no entry), CRM. */
  segmentCode: string;
  email: string;
  noEntry: string;
  crm: string;
  /** Slice 44: CRM's table "customers" and its first column (inherited people), and Sales Order's mapping. */
  crmTable: string;
  crmColumn: string;
  salesMapping: string;
  /** Slice 43: Customer (with the demo's definition) and Sales (none); the check's document with Overview, dictionary, readiness. */
  conceptCustomer: string;
  conceptSales: string;
  conceptDocument: string;
  /** Slice 47: a relationship of Customer, and a column of a table on no canvas ("Show on canvas" disabled). */
  relationship: string;
  nowhereColumn: string;
  /** Slice 67: a primary key, and a foreign key that is no copy. */
  readonly primaryKey: string;
  readonly unlinkedKey: string;
}
type Row = Record<string, unknown> & { id: string; workspace_id?: string; deleted_at?: string | null };
const rows = (db: DevDb, table: string) => ((db as unknown as Record<string, Row[]>)[table] ?? []).filter((r) => !r.deleted_at);
const named = (db: DevDb, table: string, name: string, ws?: string) => {
  const r = rows(db, table).find((x) => x.name === name && (!ws || x.workspace_id === ws));
  if (!r) throw new Error(`The demo has no ${table} named "${name}".`);
  return r;
};

/** A few long names (A8): an entity, an attribute, a project, a canvas and a document section's heading. */
function longNames(db: DevDb, ws: string): void {
  named(db, "entity", "Customer Address", ws).name = "Customer postal address for billing, delivery and returns";
  const customer = named(db, "entity", "Customer", ws);
  const attr = rows(db, "attribute").filter((a) => a.entity_id === customer.id && !a.is_primary_key).sort((a, b) => Number(a.sort_order) - Number(b.sort_order))[1];
  if (attr) attr.name = "preferred_contact_channel_for_marketing_and_service_messages";
  named(db, "project", "Order management", ws).name = "Order management and fulfilment across every sales channel";
  named(db, "canvas", "Order lines & products", ws).name = "Order lines, products and their price history per sales channel";
  const doc = named(db, "document_definition", "Order management – S2T for the ETL team", ws) as Row & { sections: { heading: string | null }[] };
  if (doc.sections[0]) doc.sections[0].heading = "Source-to-target mapping of every order table into the logical model, with its transformation rules";
}

const attributeOf = (db: DevDb, entity: string, name: string) => rows(db, "attribute").find((a) => a.entity_id === entity && a.name === name)!.id;

/**
 * Slice 42: an entry with everything the box draws, in the check's own file: a description of several lines with a long
 * word, three examples (a real one, a long value, a note), five tags (one of 40 characters), on Customer.segment_code.
 */
function richEntry(db: DevDb, ws: string): void {
  const entity = named(db, "entity", "Customer", ws).id;
  const at = new Date().toISOString();
  const by = SEED_IDS.userAnna;
  const columns = ["concept_id", "entity_id", "attribute_id", "relationship_id", "source_system_id", "source_table_id", "source_column_id", "mapping_id", "requirement_id", "classification_id", "stereotype_id"];
  const entries = ((db as unknown as Record<string, Row[]>).catalog_entry ??= []);
  entries.push({
    id: uuidv7(),
    workspace_id: ws,
    ...Object.fromEntries(columns.map((c) => [c, null])),
    attribute_id: attributeOf(db, entity, "segment_code"),
    description:
      "The marketing segment the CRM gives a customer every night.\nSegments: VIP, Regular, Occasional and Dormant; a customer without orders for two years becomes Dormant.\n\nThe code is the CRM's segmentationcodewithoutanyspacesatall, unchanged.",
    examples: [
      { value: "VIP", note: "the top 2 % by turnover", made_up: false },
      { value: "REGULAR-WITH-A-VERY-LONG-SEGMENT-CODE-FROM-THE-CRM-EXPORT", note: null, made_up: true },
      { value: "DORMANT", note: "no order for two years; the note of an example may be a little longer than the value", made_up: true },
    ],
    tags: ["Core", "CRM", "Marketing", "Zażółć gęślą jaźń", "A tag of exactly forty characters, long!"],
    // slice 44: an owner of 80 characters with Polish letters, and a steward from outside InfoLabs
    owner_text: "Zespół hurtowni danych – Łódź, Gdańsk i Kraków; opiekunowie segmentów klientów ż",
    steward_text: "Ewa Zielińska (ERP, outside InfoLabs)",
    version: 1,
    created_at: at,
    created_by: by,
    updated_at: at,
    updated_by: by,
    deleted_at: null,
  });
}

/** Slice 66: customers.email_addr → Customer.email keeps the rule it had as a transformation, as `S66-look` does. */
function keptRuleScreen(db: DevDb): void {
  const ws = named(db, "workspace", "Retail Co – DWH").id;
  const customer = named(db, "entity", "Customer", ws).id;
  const email = rows(db, "attribute").find((a) => a.entity_id === customer && a.name === "email")!.id;
  Object.assign(rows(db, "mapping").find((m) => m.attribute_id === email && m.status === "approved" && m.kind === "direct")!, { rule_expression: "TRIM(email_addr)" });
}

/**
 * Slice 67: Sales Order.order_number a foreign key that is no copy, pasted into Order Line (the dialog names it), and Order
 * Line's key as before the slice, when a primary key could be empty (the home's «Turn off»).
 */
function linkScreens(db: DevDb): void {
  const ws = named(db, "workspace", "Retail Co – DWH").id;
  const logical = (name: string) => rows(db, "entity").find((e) => e.workspace_id === ws && e.name === name && e.model_level === "logical")!.id;
  const number = rows(db, "attribute").find((a) => a.entity_id === logical("Sales Order") && a.name === "order_number")!;
  number.is_foreign_key = true;
  const line = logical("Order Line");
  (db as unknown as Record<string, Row[]>).attribute!.push({ ...number, id: uuidv7(), entity_id: line, sort_order: 90, copied_from_attribute_id: number.id });
  rows(db, "attribute").find((a) => a.id === attributeOf(db, line, "order_line_id"))!.is_nullable = true;
}

function idsOf(db: DevDb): Ids {
  const ws = named(db, "workspace", "Retail Co – DWH").id;
  const project = named(db, "project", "Customer 360", ws).id;
  const canvas = named(db, "canvas", "Customer & orders", ws).id;
  const star = named(db, "canvas", "Sales star", ws).id;
  const narrow = named(db, "canvas", "Order lines, products and their price history per sales channel", ws).id;
  const link = rows(db, "project_canvas").find((l) => l.canvas_id === star);
  const entity = named(db, "entity", "Customer", ws).id;
  const items = rows(db, "canvas_item").filter((i) => i.canvas_id === canvas);
  const onCanvas = new Set(items.map((i) => i.entity_id).filter(Boolean));
  const mapping = rows(db, "mapping").find((m) => m.workspace_id === ws && onCanvas.has(rows(db, "attribute").find((a) => a.id === m.attribute_id)?.entity_id as string));
  const tableItem = items.find((i) => i.source_table_id);
  const cube = rows(db, "cube_entity").filter((c) => c.workspace_id === ws);
  return {
    ws,
    project,
    canvas,
    starProject: (link?.project_id as string) ?? project,
    narrow,
    star,
    entity,
    attribute: (mapping?.attribute_id as string) ?? rows(db, "attribute").find((a) => a.entity_id === entity)!.id,
    table: (tableItem?.source_table_id as string) ?? rows(db, "source_table").find((t) => t.workspace_id === ws)!.id,
    mapping: mapping!.id,
    ruleMapping: rows(db, "mapping").find((m) => m.workspace_id === ws && m.kind === "direct" && m.rule_expression)!.id,
    requirement: rows(db, "requirement").find((r) => r.workspace_id === ws)!.id,
    note: rows(db, "note").find((n) => n.canvas_id === canvas)?.id ?? null,
    cubeMapping: rows(db, "cube_mapping").find((m) => m.workspace_id === ws)!.id,
    fact: cube.find((c) => c.role === "fact")!.entity_id as string,
    dimension: cube.find((c) => c.role === "dimension")!.entity_id as string,
    document: named(db, "document_definition", "Order management – S2T for the ETL team", ws).id,
    dictionary: named(db, "document_definition", "Retail Co – data dictionary", ws).id,
    segmentCode: attributeOf(db, entity, "segment_code"),
    primaryKey: attributeOf(db, entity, "customer_id"),
    unlinkedKey: rows(db, "attribute").find((a) => a.workspace_id === ws && a.name === "order_number" && a.is_foreign_key && !a.copied_from_attribute_id)!.id,
    email: attributeOf(db, entity, "email"),
    noEntry: attributeOf(db, entity, "last_order_id"),
    crm: named(db, "source_system", "CRM", ws).id,
    frame: (rows(db, "frame").find((f) => f.canvas_id === canvas && f.deleted_at === null)?.id as string) ?? null,
    label: (rows(db, "label").find((l) => l.workspace_id === ws && l.deleted_at === null)?.id as string) ?? null,
    crmTable: named(db, "source_table", "customers", ws).id,
    crmColumn: rows(db, "source_column").find((c) => c.source_table_id === named(db, "source_table", "customers", ws).id && c.deleted_at === null)!.id,
    salesMapping: (() => {
      const so = rows(db, "entity").find((e) => e.workspace_id === ws && e.name === "Sales Order" && e.model_level === "logical")!.id;
      const attributes = new Set(rows(db, "attribute").filter((a) => a.entity_id === so).map((a) => a.id));
      return rows(db, "mapping").find((m) => m.deleted_at === null && attributes.has(m.attribute_id as string))!.id;
    })(),
    conceptCustomer: named(db, "concept", "Customer", ws).id,
    conceptSales: named(db, "concept", "Sales", ws).id,
    conceptDocument: named(db, "document_definition", CONCEPT_DOCUMENT, ws).id,
    relationship: rows(db, "relationship").find((r) => r.workspace_id === ws && (r.from_entity_id === entity || r.to_entity_id === entity))!.id,
    nowhereColumn: (() => {
      const shown = new Set(rows(db, "canvas_item").map((i) => i.source_table_id).filter(Boolean));
      const table = rows(db, "source_table").find((t) => t.workspace_id === ws && !shown.has(t.id));
      return table ? rows(db, "source_column").find((c) => c.source_table_id === table.id)!.id : "";
    })(),
  };
}

/** Slice 43: a shared document of the check's own with the sections a concept's definition shows in. */
const CONCEPT_DOCUMENT = "Concept definitions check";
function conceptDocument(db: DevDb, ws: string) {
  const docs = (db as unknown as { document_definition: Record<string, unknown>[] }).document_definition;
  const from = docs.find((d) => d.workspace_id === ws && d.name === "Retail Co – data dictionary" && !d.deleted_at)!;
  const section = (type: string, options: Record<string, unknown>) => ({ id: uuidv7(), type, on: true, heading: null, newPage: true, options });
  docs.push({
    ...structuredClone(from),
    id: uuidv7(),
    name: CONCEPT_DOCUMENT,
    version: 1,
    sections: [
      section("overview", { ...OVERVIEW_DEFAULTS }),
      section("dict", { ...DICTIONARY_DEFAULTS }),
      section("ready", { ...READINESS_DEFAULTS }),
    ],
  });
}

/**
 * fix/12px-rest: a re-import of CRM's customers for the review step's screen: a changed type, a key, classifications,
 * a new column and a file object, so every kind of chip the review draws shows.
 */
const IMPORT_CHECK_FILE = [
  "database,schema,table,object_type,file_format,row_count,table_comment,column,ordinal,data_type,length,precision,scale,nullable,primary_key,fk_name,fk_ref_schema,fk_ref_table,fk_ref_column,column_comment,classifications",
  "crmprod,dbo,customers,table,,184120,Customer master,cust_id,1,int,,,,no,yes,,,,,,",
  "crmprod,dbo,customers,table,,184120,,cust_no,2,varchar(40),,,,no,no,,,,,Customer number shown to the customer,BK",
  "crmprod,dbo,customers,table,,184120,,fname,3,nvarchar(50),,,,yes,no,,,,,,PII",
  "crmprod,dbo,customers,table,,184120,,loyalty_tier,4,varchar(10),,,,yes,no,,,,,,",
  "crmprod,dbo,segments_export,file,csv,1200,Nightly segment export,segment_code,1,varchar(10),,,,no,no,,,,,,",
].join("\n");
/** fix/check-box-targets: the same file with a new table whose one primary key is unclassified: the review suggests it. */
const IMPORT_SUGGESTION_FILE = `${IMPORT_CHECK_FILE}\ncrmprod,dbo,orders,table,,10,Orders,order_id,1,int,,,,no,yes,,,,,,`;

/** fix/12px-rest: in the check's own file, Łukasz an admin of "Sales analytics" and an own stereotype in Retail Co. */
function twelvePxScreens(db: DevDb): void {
  const d = db as unknown as Record<string, Row[]>;
  const member = d.workspace_member!.find((m) => m.workspace_id === SEED_IDS.wsSales && m.user_id === SEED_IDS.userLukasz);
  if (!member) throw new Error('The demo has no membership of Łukasz in "Sales analytics".');
  member.role = "admin";
  const at = new Date().toISOString();
  const by = SEED_IDS.userLukasz;
  d.stereotype!.push({ id: uuidv7(), workspace_id: SEED_IDS.wsRetailDwh, version: 1, created_at: at, created_by: by, updated_at: at, updated_by: by, deleted_at: null, code: "CHECKED", name: "Checked stereotype", name_key: normClassification("Checked stereotype"), definition: "An own stereotype for the check's screens.", origin: "own" });
}

/** Slice 63: the preset «Data warehouse» in Retail Co (the check's own file), so the box and the lines show filled. */
function namingScreens(db: DevDb): void {
  const d = db as unknown as Record<string, Row[]>;
  const at = new Date().toISOString();
  const by = SEED_IDS.userLukasz;
  d.naming_rule ??= [];
  for (const r of DATA_WAREHOUSE_PRESET) d.naming_rule.push({ id: uuidv7(), workspace_id: SEED_IDS.wsRetailDwh, version: 1, created_at: at, created_by: by, updated_at: at, updated_by: by, deleted_at: null, ...r });
}

/** Slice 69: agent access on in Retail Co, so the settings box shows its whole text and a token may list the workspace. */
function agentScreens(db: DevDb): void {
  const d = db as unknown as Record<string, Row[]>;
  const at = new Date().toISOString();
  const by = SEED_IDS.userLukasz;
  d.agent_read_workspace ??= [];
  d.agent_read_workspace.push({ id: uuidv7(), workspace_id: SEED_IDS.wsRetailDwh, version: 1, created_at: at, created_by: by, updated_at: at, updated_by: by, deleted_at: null });
}

/** The token dialog on its form. */
async function newToken(page: Page): Promise<void> {
  await hydratedClick(page, '[data-testid="indicator-user"]').catch(() => page.getByTestId("indicator-user").click());
  await page.getByTestId("button-access-tokens").click();
  await page.locator('[data-testid="button-new-token"]:enabled').click();
  await page.getByTestId("input-token-name").fill(`My AI tool ${Date.now()}`);
}

/** A new token, shown once with a way to connect; its text is replaced before the picture. */
async function connectTool(page: Page, tool: string): Promise<void> {
  await newToken(page);
  await page.getByTestId("button-create-token").click();
  const token = (await page.getByTestId("text-token").textContent())!.trim();
  await page.locator(`[data-testid="seg-token-tool"] [data-value="${tool}"]`).click();
  await page.locator(`[data-testid="section-connect"][data-tool="${tool}"]`).waitFor();
  await page.getByTestId("dialog-access-tokens").evaluate((el, from) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.nodeValue = walk.currentNode.nodeValue!.replaceAll(from, "x".repeat(from.length));
  }, token);
}

/**
 * Slice 64: Łukasz hides "Customer & orders" and the narrow canvas from his tabs in the star's project (Order management):
 * its home's tiles faded and counted, the star's strip with «+2 hidden ▾», the narrow canvas a temporary tab.
 */
function hiddenTabsScreens(db: DevDb): void {
  const d = db as unknown as Record<string, Row[]>;
  const ws = named(db, "workspace", "Retail Co – DWH").id;
  const star = named(db, "canvas", "Sales star", ws).id;
  const project = d.project_canvas!.find((l) => l.canvas_id === star)!.project_id as string;
  const at = new Date().toISOString();
  const by = SEED_IDS.userLukasz;
  d.canvas_tab_hidden ??= [];
  for (const l of d.project_canvas!.filter((x) => x.project_id === project && x.canvas_id !== star && !x.deleted_at)) {
    d.canvas_tab_hidden.push({ id: uuidv7(), workspace_id: ws, version: 1, created_at: at, created_by: by, updated_at: at, updated_by: by, deleted_at: null, user_id: by, project_id: project, canvas_id: l.canvas_id });
  }
}

// ---------- the screens ----------
interface Screen {
  readonly id: string;
  readonly path: string;
  /** What shows the screen is ready. */
  readonly ready: string;
  /** Clicks after the page is ready (a tab, a dialog). */
  readonly then?: (page: Page) => Promise<void>;
  /** Not shown below this width (the left panel and its tabs: hidden up to 1000 px). */
  readonly minWidth?: number;
}

/** Slice 48: the help's example's places (its overview, a term's object), the same in every deployment. */
const EXAMPLE_PLACES = helpPlaces();

/** Slice 48: a click once React has hydrated the button (a click before is lost). */
async function hydratedClick(page: Page, selector: string): Promise<void> {
  await page.waitForFunction((sel) => {
    const b = document.querySelector(sel);
    return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps$"));
  }, selector);
  await page.locator(selector).first().click();
}

function screens(ids: Ids, wsTabs: readonly string[], leftTabs: readonly string[]): Screen[] {
  const w = `/w/${ids.ws}`;
  const canvas = `${w}/p/${ids.project}/c/${ids.canvas}`;
  const star = `${w}/p/${ids.starProject}/c/${ids.star}`;
  const NODE = ".react-flow__node";
  const CHAT_NO_KEY = '[data-testid="page-agent"][data-state="no-key"]';
  return [
    { id: "workspace-home", path: w, ready: '[data-testid="page-workspace-home"]' },
    ...wsTabs.map((tab) => ({ id: `workspace-${tab}`, path: `${w}?tab=${tab}`, ready: '[data-testid="page-workspace-home"]' })),
    // slice 37, step 5: the homes' dialogs
    {
      id: "dialog-new-organization",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await page.getByTestId("switcher-organization").click();
        await page.getByTestId("menu-item-new-organization").click();
        await page.getByRole("dialog").waitFor();
      },
    },
    {
      id: "dialog-compare-baseline",
      path: `${w}?tab=baselines`,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await page.getByTestId("button-baseline-compare").first().click();
        await page.getByRole("dialog").waitFor();
      },
    },
    // slice 61: the model export's dialog, with its counts read
    {
      id: "dialog-model-export",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-export-model"]');
        await page.getByTestId("dialog-model-export").waitFor();
        await page.locator('[data-testid="model-export-counts"] [data-count]').first().waitFor();
      },
    },
    { id: "project-home", path: `${w}/p/${ids.project}`, ready: '[data-testid="page-project-home"]' },
    // slice 49, before the merge: the star's project (Order management) too, whose "Other projects" lies below the fold
    { id: "project-home-star", path: `${w}/p/${ids.starProject}`, ready: '[data-testid="page-project-home"]' },
    // slice 63: the project home's BK and naming groups opened, their lines with «Mark as business key» and «Rename to …»
    {
      id: "project-home-checks",
      // Order management: the demo's Product_Name and the concept «Reference data» break the preset
      path: `${w}/p/${SEED_IDS.projOrderManagement}`,
      ready: '[data-testid="check-group"][data-group="names"]',
      then: async (page) => {
        for (const group of ["bk", "names"]) {
          const g = page.locator(`[data-testid="check-group"][data-group="${group}"]`);
          if ((await g.getAttribute("data-open")) !== "true") await g.getByTestId("check-fold").click();
          await g.getByTestId("button-check-fix").first().waitFor();
        }
        await page.locator('[data-testid="check-group"][data-group="bk"]').scrollIntoViewIfNeeded();
      },
    },
    // slice 66: «Not finished yet» opened with one of its kinds
    {
      id: "project-home-unfinished",
      path: `${w}/p/${SEED_IDS.projOrderManagement}`,
      ready: '[data-testid="unfinished-fold"]',
      then: async (page) => {
        for (const at of ['[data-testid="unfinished-fold"]', '[data-testid="unfinished-kind"][data-kind="nosource"]']) {
          const fold = page.locator(at);
          if ((await fold.getAttribute("data-open")) !== "true") await hydratedClick(page, `${at} [data-testid="check-fold"]`);
        }
        await page.locator('[data-testid="button-unfinished-all"]').first().waitFor();
        await page.locator('[data-testid="section-unfinished"]').scrollIntoViewIfNeeded();
      },
    },
    // slice 67: «Turn off» in «Primary keys that may be empty»
    {
      id: "project-home-empty-keys",
      path: `${w}/p/${SEED_IDS.projOrderManagement}`,
      ready: '[data-testid="unfinished-fold"]',
      then: async (page: Page) => {
        for (const at of ['[data-testid="unfinished-fold"]', '[data-testid="unfinished-kind"][data-kind="pkempty"]']) {
          if ((await page.locator(at).getAttribute("data-open")) !== "true") await hydratedClick(page, `${at} [data-testid="check-fold"]`);
        }
        await page.getByTestId("button-turn-off-empty").scrollIntoViewIfNeeded();
      },
    },
    { id: "canvas", path: canvas, ready: NODE },
    ...leftTabs.map((tab) => ({
      id: `canvas-left-${tab.replace(/^tab-/, "")}`,
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      // slice 49 (S49-03): a tab that does not fit the row is chosen from "More ▾"
      then: async (page: Page) => {
        const inRow = page.locator(`[data-testid="panel-left"] [data-testid="${tab}"]`);
        if (await inRow.count()) return inRow.click();
        await page.locator('[data-testid="panel-left"] [data-testid="button-tabs-more"]').click();
        await page.getByTestId(`menu-item-${tab}`).click();
      },
    })),
    { id: "canvas-entity", path: `${canvas}?card=entity:${ids.entity}`, ready: NODE },
    { id: "canvas-attribute", path: `${canvas}?row=${ids.attribute}`, ready: NODE },
    { id: "canvas-source-table", path: `${canvas}?card=source:${ids.table}`, ready: NODE },
    { id: "canvas-mapping", path: `${canvas}?map=${ids.mapping}`, ready: NODE },
    // slice 66: the checks' box and «Remove the rule» in the mapping panel
    { id: "canvas-mapping-rule", path: `${canvas}?map=${ids.ruleMapping}`, ready: '[data-testid="button-remove-rule"]' },
    // slice 67: a primary key's disabled box with its reason, a foreign key's «Link as a copy of…», and the dialog with a
    // difference and a copy below
    { id: "canvas-attribute-key", path: `${canvas}?row=${ids.primaryKey}`, ready: '[data-testid="hint-never-empty"]' },
    { id: "canvas-attribute-link", path: `${canvas}?row=${ids.unlinkedKey}`, ready: '[data-testid="button-link-copy"]' },
    {
      id: "dialog-link-copy",
      path: `${canvas}?row=${ids.unlinkedKey}`,
      ready: '[data-testid="button-link-copy"]',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-link-copy"]');
        await page.locator('[data-testid="item-link-key"][data-key="Customer.customer_id"] input').check();
        await page.getByTestId("link-copies").waitFor();
      },
    },
    { id: "canvas-requirement", path: `${canvas}?req=${ids.requirement}`, ready: NODE },
    // slice 47: "Show on canvas" in the column's and the relationship's panels, and disabled for a column on no canvas
    { id: "canvas-column", path: `${canvas}?row=${ids.crmColumn}`, ready: NODE },
    { id: "canvas-relationship", path: `${canvas}?rel=${ids.relationship}`, ready: NODE },
    // slice 49 (step 8): the frame's (by `?frame=`), the label's and the source system's panels
    ...(ids.frame ? [{ id: "canvas-frame", path: `${canvas}?frame=${ids.frame}`, ready: NODE }] : []),
    ...(ids.label ? [{ id: "canvas-label", path: `${canvas}?label=${ids.label}`, ready: NODE }] : []),
    { id: "canvas-system", path: `${canvas}?system=${ids.crm}`, ready: NODE },
    // slice 48, step 5: the help page (a guide, a term with its figure), the "?" pop-overs (a term, a module) and the
    // example's own window (its bar, its overview, a term's object selected)
    {
      id: "help-page",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.getByTestId("help-page").waitFor();
      },
    },
    {
      id: "help-term",
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator('[data-testid="help-topic"][data-topic="direct"]').click();
        await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    },
    // slice 50: chapter B's eight topics on the help page, a term with its figure drawn
    ...["b_systems", "b_import", "b_changes", "b_states", "b_rels", "b_class", "b_notes", "b_dvread"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        if (topic !== "b_systems" && topic !== "b_import") await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // slice 51: chapter C's eleven topics, a term with its figure drawn (Metadata conventions is a guide: none)
    ...["c_concepts", "c_entities", "c_attrs", "c_copy", "c_aliases", "c_rels", "c_roles", "c_self", "c_context", "c_informative", "c_conventions"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        if (topic !== "c_conventions") await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // slice 53: chapter G's eleven topics, each term with its figure drawn (The bus matrix is a guide, without one)
    ...["g_createdim", "g_feeds", "g_lookups", "g_calcmeasure", "g_outriggers", "g_junk", "g_periodic", "g_accumulating", "g_factless", "g_aggregate", "g_busmatrix"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        if (topic !== "g_busmatrix") await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // slice 55: chapters E's six topics (terms, each with its figure drawn) and I's two guides (without one)
    ...["e_kinds", "e_breakdown", "e_linking", "e_coverage", "e_cards", "e_focus", "i_create", "i_compare"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        if (topic.startsWith("e_")) await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // slice 56: chapter F's nine topics, each a term with its figure drawn
    ...["f_frames", "f_notes", "f_labels", "f_live", "f_focus", "f_changes", "f_names", "f_notation", "f_outline"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // slice 57: chapter H's seven topics, guides without a figure (the seventh is listed in chapter I too: chapter H's button)
    ...["h_documents", "h_sections", "h_figures", "h_language", "h_print", "h_markdown", "h_baseline_docs"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-chapter"][data-chapter="H"] [data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
      },
    })),
    // slice 58: chapter J's seven topics, guides without a figure
    ...["j_entry", "j_search", "j_lineage", "j_table", "j_people", "j_completeness", "j_concept"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-chapter"][data-chapter="J"] [data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
      },
    })),
    // slice 59: chapter K's four topics and chapter L's module, guides and a module without a figure; the navigation's end
    // with nothing greyed (Help complete)
    ...([["K", "k_roles"], ["K", "k_archive"], ["K", "k_settings"], ["K", "k_theme"], ["L", "m_dv2"]] as const).map(([chapter, topic]) => ({
      id: `help-${chapter.toLowerCase()}-${topic.replace(/^[a-z]_/, "")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-chapter"][data-chapter="${chapter}"] [data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        await page.locator(`[data-testid="help-chapter"][data-chapter="L"]`).scrollIntoViewIfNeeded();
      },
    })),
    // slice 52: chapter D's five topics, each a term with its figure drawn
    ...["d_combined", "d_statuses", "d_typecheck", "d_sentback", "d_notes"].map((topic) => ({
      id: `help-${topic.replace("_", "-")}`,
      path: canvas,
      ready: NODE,
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator(`[data-testid="help-topic"][data-topic="${topic}"]`).click();
        await page.locator(`[data-testid="help-page"][data-topic="${topic}"]`).waitFor();
        await page.locator('[data-testid="help-figure"][data-state="drawn"]').waitFor();
      },
    })),
    // fix/help-1-content: a module's page in the richer form (callout, walk-through, rules, notes, related topics)
    {
      id: "help-module",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator('[data-testid="help-topic"][data-topic="m_baselines"]').click();
        await page.locator('[data-testid="help-page"][data-topic="m_baselines"]').waitFor();
      },
    },
    {
      id: "help-popover-term",
      path: `${canvas}?map=${ids.mapping}`,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help-term"][data-term="carried"]');
        await page.getByTestId("popover-help-term").waitFor();
      },
    },
    // slice 69: the settings box with agent access on, the token dialog's form and its ways to connect, the guide
    { id: "agents-box", path: `${w}?tab=settings`, ready: '[data-testid="box-agent-access"][data-on="true"]', then: scrollTo('[data-testid="box-agent-access"]', "end") },
    { id: "agents-new-token", path: w, ready: '[data-testid="page-workspace-home"]', then: newToken },
    ...["any", "claude-desktop", "claude-code", "vs-code"].map((tool) => ({
      id: `agents-token-${tool}`,
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      then: (page: Page) => connectTool(page, tool),
    })),
    {
      id: "help-k-mcp",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator('[data-testid="help-topic"][data-topic="k_mcp"]').click();
        await page.locator('[data-testid="help-page"][data-topic="k_mcp"]').waitFor();
      },
    },
    // slice 70: the guide «Asking the agent», and the chat's window without a key, with its dialog, its "?" and a made-up
    // key connected (nothing asks the provider before a question is sent)
    {
      id: "help-k-agent",
      path: w,
      ready: '[data-testid="page-workspace-home"]',
      minWidth: 762,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help"]');
        await page.locator('[data-testid="help-topic"][data-topic="k_agent"]').click();
        await page.locator('[data-testid="help-page"][data-topic="k_agent"]').waitFor();
      },
    },
    { id: "chat-no-key", path: `${w}/ask`, ready: CHAT_NO_KEY },
    {
      id: "chat-help-term",
      path: `${w}/ask`,
      ready: CHAT_NO_KEY,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help-term"][data-term="askAgent"]');
        await page.getByTestId("popover-help-term").waitFor();
      },
    },
    {
      id: "chat-key-dialog",
      path: `${w}/ask`,
      ready: CHAT_NO_KEY,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-chat-connect"]');
        await page.getByTestId("dialog-chat-key").waitFor();
      },
    },
    {
      id: "chat-ready",
      path: `${w}/ask`,
      ready: CHAT_NO_KEY,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-chat-connect"]');
        await page.getByTestId("input-chat-key").fill("a-made-up-text-for-the-check");
        await page.getByTestId("check-chat-consent").check();
        await page.getByTestId("button-chat-key-save").click();
        await page.locator('[data-testid="page-agent"][data-state="ready"]').waitFor();
      },
    },
    {
      id: "help-popover-module",
      path: `${w}?tab=settings`,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-help-term"][data-term="infoCube"]');
        await page.getByTestId("popover-help-term").waitFor();
      },
    },
    { id: "example-overview", path: EXAMPLE_PLACES[EXAMPLE_OVERVIEW_PLACE]!.href, ready: NODE },
    { id: "example-term", path: EXAMPLE_PLACES.direct!.href, ready: NODE },
    // fix/help-1-content: the example window on each kind of place, its Documentation and Baselines tabs, its catalog
    { id: "example-home", path: EXAMPLE_PLACES.a_orgs!.href, ready: '[data-testid="page-workspace-home"]' },
    { id: "example-docs", path: EXAMPLE_PLACES.m_infodoc!.href, ready: '[data-testid="list-shared-documents"]' },
    { id: "example-baselines", path: EXAMPLE_PLACES.m_baselines!.href, ready: '[data-testid="page-workspace-home"]' },
    { id: "example-project", path: EXAMPLE_PLACES.a_projects!.href, ready: '[data-testid="page-project-home"]' },
    { id: "example-empty-canvas", path: EXAMPLE_PLACES.a_show!.href, ready: NODE },
    { id: "example-table", path: EXAMPLE_PLACES.m_dv2!.href, ready: '[data-testid="section-dv-reading"]' },
    // slice 50: the two new kinds of place, a source system's panel (`?system=`) and a source column (`?row=`)
    { id: "example-sources", path: EXAMPLE_PLACES.b_systems!.href, ready: NODE },
    { id: "example-relationships", path: EXAMPLE_PLACES.b_rels!.href, ready: '[data-testid="panel-source-table"]' },
    { id: "example-booking", path: EXAMPLE_PLACES.b_import!.href, ready: '[data-testid="panel-source-system"]' },
    { id: "example-fleet", path: EXAMPLE_PLACES.b_changes!.href, ready: '[data-testid="panel-source-system"]' },
    { id: "example-column", path: EXAMPLE_PLACES.b_class!.href, ready: '[data-testid="panel-source-column"]' },
    { id: "example-catalog", path: EXAMPLE_PLACES.m_infocatalog!.href, ready: '[data-testid="drawer-catalog"]' },
    // slice 59: chapter K's places as the example's reader: the People tab (the "?" in the table's header) and the
    // Settings tab (the "?" of Documentation language), each with its pop-over too
    { id: "example-k-people", path: EXAMPLE_PLACES.k_roles!.href, ready: '[data-testid="table-people"]' },
    { id: "example-k-settings", path: EXAMPLE_PLACES.k_settings!.href, ready: '[data-testid="form-workspace-settings"]' },
    ...([["k_roles", "personRole", "people"], ["k_settings", "workspaceLanguage", "settings"]] as const).map(([topic, term, name]) => ({
      id: `example-k-${name}-help-term`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: '[data-testid="page-workspace-home"]',
      then: async (page: Page) => {
        await hydratedClick(page, `[data-testid="button-help-term"][data-term="${term}"]`);
        await page.getByTestId("popover-help-term").waitFor();
      },
    })),
    // slice 58: chapter J's places in the example's catalog (the drawer's three "?"), the search, the lineage table, a "?"
    // pop-over and the help page over the catalog, and the details window with its "?"
    ...(["j_lineage", "j_people", "j_completeness", "j_concept"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
    })),
    { id: "example-j-search", path: EXAMPLE_PLACES.j_search!.href, ready: '[data-testid="row-catalog-result"]' },
    { id: "example-j-table", path: EXAMPLE_PLACES.j_table!.href, ready: '[data-testid="row-lineage"]' },
    {
      id: "example-catalog-help-term",
      path: EXAMPLE_PLACES.j_people!.href,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="drawer-catalog"] [data-testid="button-help-term"][data-term="responsibility"]');
        await page.getByTestId("popover-help-term").waitFor();
      },
    },
    {
      id: "example-catalog-help-page",
      path: EXAMPLE_PLACES.j_people!.href,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="drawer-catalog"] [data-testid="button-help-term"][data-term="completeness"]');
        await page.getByTestId("button-help-term-see").click();
        await page.locator('[data-testid="help-page"][data-topic="j_completeness"]').waitFor();
      },
    },
    {
      id: "example-catalog-window",
      path: EXAMPLE_PLACES.j_people!.href.replace("/catalog?", "/catalog/window?") + "&ch=ui-check-window",
      ready: '[data-testid="page-catalog-window"]',
    },
    // slice 51: chapter C's places in the example: an entity, an attribute, a relationship (one to itself), the two-row
    // canvas, the Metadata conventions tab
    ...(["c_concepts", "c_entities", "c_attrs", "c_copy", "c_aliases", "c_rels", "c_roles", "c_self", "c_context", "c_informative"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: NODE,
    })),
    { id: "example-conventions", path: EXAMPLE_PLACES.c_conventions!.href, ready: '[data-testid="page-conventions"]' },
    // slice 52: chapter D's places in the example, each a mapping selected on its canvas (the panel's two new "?")
    ...(["d_combined", "d_statuses", "d_typecheck", "d_sentback", "d_notes"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: '[data-testid="panel-mapping"]',
    })),
    // slice 53: chapter G's places in the example (the new "?"), and the bus matrix opened by its link
    ...(["g_createdim", "g_feeds", "g_lookups", "g_calcmeasure", "g_outriggers", "g_junk", "g_periodic", "g_accumulating", "g_factless", "g_aggregate"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: NODE,
    })),
    { id: "example-g-busmatrix", path: EXAMPLE_PLACES.g_busmatrix!.href, ready: '[data-testid="dialog-bus-matrix"]' },
    // slice 55: chapter E's places (a requirement selected, its "?"), the Baselines tab with two rows and Stage 1 sign-off's
    // Compare opened by its link
    ...(["e_kinds", "e_breakdown", "e_linking", "e_coverage", "e_cards", "e_focus"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: NODE,
    })),
    { id: "example-i-create", path: EXAMPLE_PLACES.i_create!.href, ready: '[data-testid="baseline-row"]' },
    { id: "example-i-compare", path: EXAMPLE_PLACES.i_compare!.href, ready: '[data-testid="text-compare-line"]' },
    // slice 56: chapter F's places (a frame and a note selected by their arrivals, the live canvas, the "?" of Stands for,
    // Attached to and Labels)
    ...(["f_frames", "f_notes", "f_labels", "f_live", "f_focus", "f_changes", "f_names", "f_notation", "f_outline"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: NODE,
    })),
    // slice 57: chapter H's places: the Documentation tab, the documents' editors (a section selected by `?section=`) and
    // pages, each laid out; and the dictionary's pages, which no place opens
    { id: "example-h-documents", path: EXAMPLE_PLACES.h_documents!.href, ready: '[data-testid="row-document"]' },
    ...(["h_sections", "h_figures", "h_markdown", "h_baseline_docs"] as const).map((topic) => ({
      id: `example-${topic.replace("_", "-")}`,
      path: EXAMPLE_PLACES[topic]!.href,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.getByTestId("text-pages").filter({ hasText: /^\d+ pages?$/ }).waitFor({ timeout: 60_000 });
      },
    })),
    ...([
      ["example-h-language", EXAMPLE_PLACES.h_language!.href],
      ["example-h-print", EXAMPLE_PLACES.h_print!.href],
      ["example-h-dictionary-pages", `${EXAMPLE_PLACES.h_markdown!.href}/view`],
    ] as const).map(([id, path]) => ({ id, path, ready: '[data-testid="document-pages"][data-state="done"]' })),
    ...(ids.nowhereColumn ? [{ id: "canvas-column-nowhere", path: `${canvas}?row=${ids.nowhereColumn}`, ready: NODE }] : []),
    ...(ids.note ? [{ id: "canvas-note", path: `${canvas}?note=${ids.note}`, ready: NODE }] : []),
    // slice 46 (B4): an attribute's armed delete, its text wrapping in the details panel
    {
      id: "canvas-attribute-armed",
      path: `${canvas}?row=${ids.attribute}`,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("panel-attribute").getByRole("button", { name: /^Delete/ }).click();
        await page.locator('[data-testid="panel-attribute"] button[data-armed="true"]').waitFor();
      },
    },
    {
      id: "dialog-delete-entity",
      path: `${canvas}?card=entity:${ids.entity}`,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("button-delete-entity").click();
        await page.getByRole("dialog").waitFor();
      },
    },
    // slice 64: «+N hidden ▾» open on the star's strip, a hidden canvas as a temporary tab, «Add context…»'s dialog from the
    // entity panel's button (the kind line with both buttons is canvas-entity's and canvas-source-table's)
    {
      id: "canvas-hidden-tabs",
      path: star,
      ready: NODE,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="button-hidden-tabs"]');
        await page.getByTestId("menu-hidden-tabs").waitFor();
      },
    },
    { id: "canvas-temporary-tab", path: `${w}/p/${ids.starProject}/c/${ids.narrow}`, ready: '[data-testid="tab-canvas"][data-temporary="true"]' },
    {
      id: "dialog-add-context",
      path: `${canvas}?card=entity:${ids.entity}`,
      ready: NODE,
      then: async (page: Page) => {
        await hydratedClick(page, '[data-testid="panel-inspector"] [data-testid="button-add-context"]');
        await page.getByTestId("dialog-add-context").waitFor();
      },
    },
    // slice 37, step 3b: the toolbox, a concept's menu, the import wizard, the rich-text dialog and the concept picker
    {
      id: "canvas-toolbox",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        const pane = page.locator(".react-flow__pane");
        const box = (await pane.boundingBox())!;
        await page.mouse.click(box.x + 24, box.y + box.height - 40, { button: "right" });
        await page.getByTestId("menu-toolbox").waitFor();
      },
    },
    {
      id: "canvas-concept-menu",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        await page.getByTestId("tree-concept-head").first().hover();
        await page.getByTestId("button-concept-menu").first().click();
        await page.getByRole("menu").waitFor();
      },
    },
    {
      id: "dialog-import",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-sources"]').click();
        await page.getByTestId("button-import-sources").click();
        await page.getByTestId("dialog-import").waitFor();
      },
    },
    {
      id: "dialog-rich-text",
      path: `${canvas}?card=entity:${ids.entity}`,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("field-entity-definition-view").click();
        await page.getByTestId("dialog-rich-text").waitFor();
      },
    },
    // fix/12px-rest: the screens whose text was under 12 px and that no screen opened (D-102's rule by the source:
    // tests/text-size-guard.test.ts)
    {
      id: "sign-in-organizations",
      path: "/sign-in",
      ready: '[data-testid="panel-sign-in"]',
      then: async (page: Page) => {
        await page.getByTestId("input-sign-in-email").fill("lukasz@infomate.pl");
        await hydratedClick(page, '[data-testid="button-sign-in-continue"]');
        await page.getByTestId("list-sign-in-organizations").waitFor();
      },
    },
    // Łukasz is an admin of "Sales analytics" in the check's own file: the archive box's owner-only hint
    { id: "workspace-archive-hint", path: `/w/${SEED_IDS.wsSales}`, ready: '[data-testid="hint-archive-owner-only"]' },
    // an own stereotype ("Checked stereotype") in the check's own file: its chip
    { id: "workspace-stereotype-own", path: `${w}?tab=conventions`, ready: '[data-testid="chip-own"]' },
    {
      id: "dialog-delete-concept",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        await page.getByTestId("tree-concept-head").first().hover();
        await page.getByTestId("button-concept-menu").first().click();
        await page.getByRole("menuitem", { name: "Delete concept…" }).click();
        await page.getByTestId("dialog-delete-concept").waitFor();
      },
    },
    {
      id: "dialog-new-source-table",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-sources"]').click();
        await page.getByTestId("button-new-source-table").click();
        await page.getByTestId("dialog-new-source-table").waitFor();
      },
    },
    ...(
      [
        ["new-system", async (page: Page) => {
          await page.getByText("A new system", { exact: true }).click();
          await page.getByTestId("input-new-system-name").waitFor();
        }],
        ["query", async (page: Page) => {
          await page.getByTestId("radio-channel-query").check({ force: true });
          await page.getByTestId("select-vendor").waitFor();
        }],
        ["ddl", async (page: Page) => {
          await page.getByTestId("radio-channel-ddl").check({ force: true });
          await page.getByTestId("input-ddl-database").waitFor();
        }],
        // fix/check-box-targets: the scope step's table and column check boxes
        ["scope", async (page: Page) => {
          await page.getByText("An existing system", { exact: true }).click();
          await page.getByTestId("system-choice").filter({ hasText: "CRM" }).getByTestId("radio-system").check({ force: true });
          await page.getByTestId("input-import-file").setInputFiles({ name: "crm-check.csv", mimeType: "text/plain", buffer: Buffer.from(IMPORT_CHECK_FILE, "utf8") });
          await page.getByTestId("import-loaded").waitFor();
          await page.getByTestId("button-wizard-next").click();
          await page.locator('[data-testid="wizard-step-2"][aria-current="step"]').waitFor();
        }],
        ["review", async (page: Page) => {
          await page.getByText("An existing system", { exact: true }).click();
          await page.getByTestId("system-choice").filter({ hasText: "CRM" }).getByTestId("radio-system").check({ force: true });
          await page.getByTestId("input-import-file").setInputFiles({ name: "crm-check.csv", mimeType: "text/plain", buffer: Buffer.from(IMPORT_CHECK_FILE, "utf8") });
          await page.getByTestId("import-loaded").waitFor();
          await page.getByTestId("button-wizard-next").click();
          await page.getByTestId("button-wizard-next").click();
          await page.locator('[data-testid="wizard-step-3"][aria-current="step"]').waitFor();
        }],
      ] as const
    ).map(([step, act]) => ({
      id: `dialog-import-${step}`,
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-sources"]').click();
        await page.getByTestId("button-import-sources").click();
        await page.getByTestId("dialog-import").waitFor();
        await act(page);
      },
    })),
    // slice 62: the model import's dialog, its File step (empty, a file with mistakes) and its Review (the Bike rental sample)
    ...(
      [
        ["file", async () => {}],
        ["errors", async (page: Page) => {
          await page.getByTestId("input-ldm-file").setInputFiles({ name: "with-mistakes.yaml", mimeType: "text/plain", buffer: Buffer.from(LDM_SAMPLE("with-mistakes.yaml"), "utf8") });
          await page.getByTestId("ldm-errors").waitFor();
        }],
        ["review", async (page: Page) => {
          await page.getByTestId("input-ldm-file").setInputFiles({ name: "bike-rental.yaml", mimeType: "text/plain", buffer: Buffer.from(LDM_SAMPLE("bike-rental.yaml"), "utf8") });
          await page.getByTestId("ldm-loaded").waitFor();
          await page.getByTestId("button-ldm-next").click();
          await page.locator('[data-testid="model-import-step-2"][aria-current="step"]').waitFor();
        }],
      ] as const
    ).map(([step, act]) => ({
      id: `dialog-model-import-${step}`,
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        await page.getByTestId("button-import-model").click();
        await page.getByTestId("dialog-model-import").waitFor();
        await page.locator('[data-testid="button-ldm-copy"]:not([disabled])').waitFor();
        await act(page);
      },
    })),
    {
      // D-48: a column dropped on an attribute mapped from another system asks how to map it
      id: "canvas-map-choice",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        const row = (cardName: string, rowName: string) =>
          page.locator(".react-flow__node").filter({ has: page.getByTestId("card-name").getByText(cardName, { exact: true }) }).locator(".row[data-row]").filter({ has: page.locator(`.nm[title="${rowName}"]`) });
        // S1B-02's view (below the toolbar), where both cards' rows are drawn
        await page.evaluate(([k, v]) => localStorage.setItem(k, v), [`infomapper:view:${ids.canvas}`, JSON.stringify({ x: 0, y: 30, zoom: 0.8 })] as const);
        await page.reload();
        await page.locator('[data-testid="area-canvas"][data-ready="true"]').waitFor();
        const from = row("web_users", "cust_no"), to = row("Customer", "customer_number");
        const a = (await from.boundingBox())!, b = (await to.boundingBox())!;
        const start = { x: a.x + Math.min(40, a.width / 2), y: a.y + a.height / 2 }, end = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        for (let i = 1; i <= 12; i++) await page.mouse.move(start.x + ((end.x - start.x) * i) / 12, start.y + ((end.y - start.y) * i) / 12);
        await page.mouse.up();
        await page.getByTestId("popover-map-choice").waitFor();
      },
    },
    {
      // the requirement picker: its items' keys
      id: "canvas-requirement-picker",
      path: `${canvas}?card=entity:${ids.entity}`,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("button-link-requirements").click();
        await page.locator('[data-testid="picker-requirements"][data-shown="true"]').waitFor();
      },
    },
    {
      id: "star-create-dimension",
      path: star,
      ready: NODE,
      then: async (page: Page) => {
        const name = page.locator(".react-flow__node").filter({ has: page.getByTestId("card-name").getByText("Product", { exact: true }) }).getByTestId("card-name");
        await name.click({ button: "right" });
        await page.getByTestId("menu-toolbox").getByRole("menuitem", { name: "Create dimension from this…", exact: true }).click();
        await page.getByTestId("dialog-create-dimension").waitFor();
      },
    },
    // slice 37, step 4: the top bar's menus and switches, a view-state chip, the Changes bar
    {
      id: "canvas-focus",
      path: `${canvas}?card=entity:${ids.entity}`,
      ready: NODE,
      then: async (page: Page) => {
        const focus = page.getByTestId("button-focus");
        if (await focus.isVisible()) await focus.click();
        else {
          await page.getByTestId("button-more-tools").click();
          await page.getByTestId("more-focus").click();
        }
        await page.locator('[data-testid^="chip-"]').first().waitFor();
      },
    },
    {
      id: "canvas-changes",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        const changes = page.getByTestId("button-changes");
        if (await changes.isVisible()) await changes.click();
        else {
          await page.getByTestId("button-more-tools").click();
          await page.getByTestId("more-changes").click();
        }
        await page.getByTestId("bar-changes").waitFor();
      },
    },
    {
      id: "canvas-user-menu",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("indicator-user").click();
        await page.getByTestId("menu-user").waitFor();
      },
    },
    {
      id: "canvas-switcher",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        await page.getByTestId("switcher-workspace").click();
        await page.getByRole("menu").waitFor();
      },
    },
    {
      id: "canvas-more",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        const more = page.getByTestId("button-more-tools");
        if (await more.isVisible()) {
          await more.click();
          await page.getByRole("menu").waitFor();
        }
      },
    },
    // slice 38: “Names ▾” open; “More” on a narrow canvas (the right panel at its 640 px, a cookie on that canvas's path
    // only, so no other screen of the run sees it)
    {
      id: "canvas-names-menu",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        const names = page.getByTestId("button-names");
        if (await names.isVisible()) {
          await names.click();
          await page.getByTestId("menu-names").waitFor();
        }
      },
    },
    {
      id: "canvas-narrow-more",
      path: `${w}/p/${ids.starProject}/c/${ids.narrow}`,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        const u = new URL(page.url());
        await page.context().addCookies([{ name: `im-panels.${SEED_IDS.userLukasz}`, value: "l1.r1.264.640", domain: u.hostname, path: u.pathname }]);
        await page.reload();
        await page.locator(NODE).first().waitFor();
        const more = page.getByTestId("button-more-tools");
        if (await more.isVisible()) {
          await more.click();
          await page.getByRole("menu").waitFor();
        }
      },
    },
    { id: "star", path: star, ready: NODE },
    {
      id: "star-picker",
      path: star,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [role="tab"]').filter({ hasText: "Cube" }).click();
        await page.getByTestId("button-new-fact").click();
        await page.locator('[data-testid="picker-concept"][data-shown="true"]').waitFor();
      },
    },
    { id: "star-cube-mapping", path: `${star}?ext=cube_mapping:${ids.cubeMapping}`, ready: NODE },
    { id: "star-fact", path: `${star}?card=entity:${ids.fact}`, ready: NODE },
    { id: "star-dimension", path: `${star}?card=entity:${ids.dimension}`, ready: NODE },
    {
      id: "star-bus-matrix",
      path: star,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [role="tab"]').filter({ hasText: "Cube" }).click();
        await page.getByTestId("button-bus-matrix").click();
        await page.getByTestId("dialog-bus-matrix").waitFor();
      },
    },
    { id: "editor", path: `${w}/d/${ids.document}`, ready: '[data-testid="page-document-editor"]' },
    // slice 39: the landing zone and InfoCatalog's search (empty, a search, a long list past the first 200)
    { id: "landing", path: "/", ready: '[data-testid="page-landing"]' },
    { id: "catalog-empty", path: `/catalog?org=${SEED_IDS.orgInfoMate}`, ready: '[data-testid="box-catalog-empty"]' },
    { id: "catalog-search", path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=customer`, ready: '[data-testid="row-catalog-result"]' },
    { id: "catalog-long", path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=e`, ready: '[data-testid="row-catalog-result"]' },
    { id: "catalog-workspace", path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=customer&scope=${ids.ws}`, ready: '[data-testid="row-catalog-result"]' },
    // slice 39, step 6: the details drawer over the results (an entity with its context; a source table's facts)
    ...(["entity", "source_table"] as const).map((kind) => ({
      id: `catalog-drawer-${kind === "entity" ? "entity" : "table"}`,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=customer&scope=${ids.ws}`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.locator(`[data-testid="row-catalog-result"][data-kind="${kind}"]`).first().click();
        await page.locator('[data-testid="details-catalog-item"]:not([aria-busy])').waitFor();
        // slid in: its right edge at the window's
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
      },
    })),
    // slice 40, step 3: the drawer's Lineage (Customer, InfoCube on) and Impact (a column up to the documents), each
    // scrolled into view in the drawer
    ...([
      ["lineage", "customer", "entity", "Customer"],
      ["impact", "email_addr", "source_column", "email_addr"],
    ] as const).map(([section, q, kind, name]) => ({
      id: `catalog-drawer-${section}`,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=${q}&scope=${ids.ws}`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.locator(`[data-testid="row-catalog-result"][data-kind="${kind}"]`).filter({ has: page.getByTestId("text-result-name").getByText(name, { exact: true }) }).first().click();
        await page.locator('[data-testid="details-catalog-item"]:not([aria-busy])').waitFor();
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
        await page.getByTestId(`section-drawer-${section}`).evaluate((e) => e.scrollIntoView({ block: "start" }));
      },
    })),
    // slice 41, step 3: the lineage table (Full path with every Show tick, one workspace) and its empty state (no column)
    {
      id: "catalog-lineage",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&tab=lineage&cols=table%2Ccol%2Cmap%2Centity%2Cattr%2Creq&show=types%2Cstatus%2Cclasses`,
      ready: '[data-testid="row-lineage"]',
    },
    { id: "catalog-lineage-empty", path: `/catalog?org=${SEED_IDS.orgInfoMate}&tab=lineage&cols=`, ready: '[data-testid="box-table-empty"]' },
    // slice 41, step 7: the table from an item (its name a link) with the item in the drawer: its rows highlighted, the
    // drawer's "Previous item" and "Next item"
    {
      id: "catalog-lineage-drawer",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&tab=lineage&start=${encodeURIComponent(`entity:${ids.ws}:${ids.entity}`)}&cols=entity%2Cattr%2Creq&item=${encodeURIComponent(`entity:${ids.ws}:${ids.entity}`)}`,
      ready: '[data-testid="row-lineage"][data-current="true"]',
      then: async (page: Page) => {
        await page.locator('[data-testid="details-catalog-item"]:not([aria-busy])').waitFor();
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
      },
    },
    // slice 41, step 5: the details window (an entity, its Lineage and Impact; two columns from 900 px)
    {
      id: "catalog-window",
      path: `/catalog/window?org=${SEED_IDS.orgInfoMate}&item=${encodeURIComponent(`entity:${ids.ws}:${ids.entity}`)}&ch=ui-check-window`,
      ready: '[data-testid="page-catalog-window"]',
    },
    // slice 41, step 4: the export dialog over the table (its Markdown, the preview and the line)
    {
      id: "catalog-export",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&tab=lineage&cols=table%2Ccol%2Cmap%2Centity%2Cattr%2Creq`,
      ready: '[data-testid="row-lineage"]',
      then: async (page: Page) => {
        await page.locator('[data-testid="button-export"][data-what="table"][data-format="md"]').click();
        await page.getByTestId("dialog-export").waitFor();
      },
    },
    // slice 40, step 4: the filters open with two values ticked, and a chip's pop-over open over them
    ...(["open", "popover"] as const).map((what) => ({
      id: `catalog-filters-${what}`,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&kind=columns&f=class%3APII&f=system%3Acrm`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("row-catalog-facets").waitFor();
        if (what === "popover") {
          await page.locator('[data-testid="button-catalog-facet"][data-facet="system"]').click();
          await page.getByTestId("popover-catalog-facet").waitFor();
        }
      },
    })),
    // slice 40, step 5: two conditions (has, has no) with the query line, and the condition dialog open
    ...(["open", "dialog"] as const).map((what) => ({
      id: `catalog-conditions-${what}`,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&kind=attributes&c=has.pii&c=no.requirement.kind%3Adq_rule%7Cbusiness_rule`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("line-catalog-query").waitFor();
        if (what === "dialog") {
          await page.getByTestId("button-catalog-add-condition").click();
          const d = page.getByTestId("dialog-catalog-condition");
          await chooseOption(d.getByTestId("select-condition-layer"), "requirement");
          await chooseOption(d.getByTestId("select-condition-field"), "kind");
          await d.locator('[data-testid="check-condition-value"][data-value="dq_rule"]').check();
        }
      },
    })),
    // slice 42, step 6: the Catalog box (a rich entry, none, a personal-data item with its examples shut and open), the
    // entry dialog (examples and the tag chips; a personal-data item with "Real value" disabled), a source system's
    // details, and results with the mark "Catalog" and their tags
    ...([
      ["catalog-entry-box", `attribute:${ids.ws}:${ids.segmentCode}`, null],
      ["catalog-entry-none", `attribute:${ids.ws}:${ids.noEntry}`, null],
      ["catalog-entry-pii", `attribute:${ids.ws}:${ids.email}`, null],
      ["catalog-entry-pii-open", `attribute:${ids.ws}:${ids.email}`, "show"],
      ["catalog-entry-dialog", `attribute:${ids.ws}:${ids.segmentCode}`, "dialog"],
      ["catalog-entry-dialog-pii", `attribute:${ids.ws}:${ids.email}`, "dialog"],
      ["catalog-system", `source_system:${ids.ws}:${ids.crm}`, "top"],
    ] as const).map(([id, item, what]) => ({
      id,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&item=${encodeURIComponent(item)}`,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
      then: async (page: Page) => {
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
        // hydrated: a click on a button the server drew is lost before it
        await page.waitForFunction(() => {
          const b = document.querySelector('[data-testid="section-drawer-catalog"] button');
          return !b || Object.keys(b).some((k) => k.startsWith("__reactProps$"));
        });
        if (what === "top") return;
        const box = page.getByTestId("section-drawer-catalog");
        if (what === "show") await box.getByTestId("button-catalog-show-examples").click();
        if (what === "dialog") {
          await box.getByTestId("button-catalog-edit").click();
          await page.locator('[data-testid="list-catalog-org-tags"][data-loaded="true"]').waitFor();
          if (item.includes(ids.email)) await page.getByTestId("button-catalog-example-add").click();
          return;
        }
        await box.evaluate((e) => e.scrollIntoView({ block: "start" }));
      },
    })),
    { id: "catalog-results-tags", path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=%23Core`, ready: '[data-testid="row-catalog-result"]' },
    // slice 44, step 6: the drawer's Responsibility (set here with a long name, inherited, a mapping, a requirement),
    // the entry dialog opened by "Set owner and steward" (a table: both hint sentences; an 80-character owner), the
    // organization menu, its settings dialog, InfoCatalog's editors list, the facet "Owner or steward" open, the
    // people conditions' chips and results with "Owner: …"
    ...([
      ["catalog-resp-here", `attribute:${ids.ws}:${ids.segmentCode}`, "resp"],
      ["catalog-resp-inherited", `source_column:${ids.ws}:${ids.crmColumn}`, "resp"],
      ["catalog-resp-mapping", `mapping:${ids.ws}:${ids.salesMapping}`, "resp"],
      ["catalog-resp-requirement", `requirement:${ids.ws}:${ids.requirement}`, "resp"],
      ["catalog-resp-dialog", `source_table:${ids.ws}:${ids.crmTable}`, "dialog"],
      ["catalog-resp-dialog-long", `attribute:${ids.ws}:${ids.segmentCode}`, "dialog"],
    ] as const).map(([id, item, what]) => ({
      id,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&item=${encodeURIComponent(item)}`,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
      then: async (page: Page) => {
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
        await page.waitForFunction(() => {
          const b = document.querySelector('[data-testid="section-drawer-responsibility"] button');
          return !b || Object.keys(b).some((k) => k.startsWith("__reactProps$"));
        });
        const section = page.getByTestId("section-drawer-responsibility");
        if (what === "dialog") {
          await section.getByTestId("button-responsibility-edit").click();
          // a <datalist> is never visible: wait until it is there with the names
          await page.locator('[data-testid="list-catalog-people"][data-loaded="true"]').waitFor({ state: "attached" });
          return;
        }
        await section.evaluate((e) => e.scrollIntoView({ block: "start" }));
      },
    })),
    {
      id: "org-menu",
      path: w,
      ready: '[data-testid="switcher-organization"]',
      then: async (page: Page) => {
        await page.getByTestId("switcher-organization").click();
        await page.getByTestId("menu-item-organization-settings").waitFor();
      },
    },
    {
      id: "org-settings",
      path: w,
      ready: '[data-testid="switcher-organization"]',
      then: async (page: Page) => {
        await page.getByTestId("switcher-organization").click();
        await page.getByTestId("menu-item-organization-settings").click();
        await page.locator('[data-testid="section-catalog-editors"][data-loaded="true"]').waitFor();
      },
    },
    {
      id: "catalog-editors",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}`,
      ready: '[data-testid="button-catalog-editors"]',
      then: async (page: Page) => {
        await page.waitForFunction(() => {
          const b = document.querySelector('[data-testid="button-catalog-editors"]');
          return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps$"));
        });
        await page.getByTestId("button-catalog-editors").click();
        await page.locator('[data-testid="dialog-catalog-editors"][data-loaded="true"]').waitFor();
      },
    },
    {
      id: "catalog-facet-owner",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=order&f=owner%3Afinance%20team`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("row-catalog-facets").waitFor();
        await page.locator('[data-testid="button-catalog-facet"][data-facet="owner"]').click();
        await page.getByTestId("popover-catalog-facet").waitFor();
      },
    },
    {
      id: "catalog-conditions-people",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&c=no.people.role%3Asteward&c=has.people.role%3Aowner`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("line-catalog-query").waitFor();
      },
    },
    { id: "catalog-results-owner", path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=order`, ready: '[data-testid="text-result-owner"]' },
    // slice 45, step 2: the drawer's completeness (the header's meter: orange on an attribute with gaps, green on a
    // complete table; the section scrolled into view), the results' "{met}/{total} filled", the facets Tag and
    // Completeness open, the condition "Catalog entry" and Show's Tags and Owner and steward
    ...([
      ["catalog-comp-meter", `attribute:${ids.ws}:${ids.segmentCode}`, false],
      ["catalog-comp-attribute", `attribute:${ids.ws}:${ids.segmentCode}`, true],
      ["catalog-comp-table", `source_table:${ids.ws}:${ids.crmTable}`, true],
    ] as const).map(([id, item, scroll]) => ({
      id,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&item=${encodeURIComponent(item)}`,
      ready: '[data-testid="details-catalog-item"]:not([aria-busy])',
      then: async (page: Page) => {
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
        if (scroll) await page.getByTestId("section-drawer-completeness").evaluate((e) => e.scrollIntoView({ block: "start" }));
      },
    })),
    { id: "catalog-results-comp", path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=order`, ready: '[data-testid="text-result-completeness"]' },
    ...(["tag", "comp"] as const).map((facet) => ({
      id: `catalog-facet-${facet}`,
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&f=tag%3Acore&f=comp%3Amissing2`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("row-catalog-facets").waitFor();
        await page.locator(`[data-testid="button-catalog-facet"][data-facet="${facet}"]`).click();
        await page.getByTestId("popover-catalog-facet").waitFor();
      },
    })),
    {
      id: "catalog-conditions-entry",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&q=customer&c=no.entry&f=comp%3Amissing1`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.getByTestId("button-catalog-filters").click();
        await page.getByTestId("line-catalog-query").waitFor();
      },
    },
    {
      id: "catalog-lineage-show",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&scope=${ids.ws}&tab=lineage&cols=system%2Ctable%2Ccol%2Centity%2Cattr&show=status%2Ctags%2Cpeople`,
      ready: '[data-testid="row-lineage"]',
      then: async (page: Page) => {
        await page.waitForFunction(() => {
          const b = document.querySelector('[data-testid="button-table-show"]');
          return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps$"));
        });
        await page.getByTestId("button-table-show").click();
        await page.getByTestId("popover-table-show").waitFor();
      },
    },
    // slice 37, step 6: the Markdown dialog and the list of section types
    {
      id: "editor-markdown",
      path: `${w}/d/${ids.document}`,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.getByTestId("button-markdown").click();
        await page.getByRole("dialog").waitFor();
      },
    },
    {
      id: "editor-add-section",
      path: `${w}/d/${ids.document}`,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.getByTestId("button-add-section").click();
        await page.getByTestId("list-add-section").waitFor();
      },
    },
    // slice 46 (D1): the data dictionary's options with Alias among the entity fields and the columns
    {
      id: "editor-dict-options",
      path: `${w}/d/${ids.dictionary}`,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.locator('[data-testid="editor-section"][data-section="dict"]').first().dblclick();
        await page.getByTestId("checks-dict-entity").waitFor();
      },
    },
    {
      id: "editor-section",
      path: `${w}/d/${ids.document}`,
      ready: '[data-testid="page-document-editor"]',
      then: (page: Page) => page.getByTestId("editor-section").nth(1).click(),
    },
    // slice 43: a concept's definition. The menu with "Write a definition…" (Sales) and "Edit definition…" (Customer),
    // the dialog with two paragraphs, bold, a list and Polish letters, the Model tab with a concept's head hovered (its
    // tooltip is the browser's own: a screenshot does not show it, S43-02 checks its text), a document's Overview,
    // dictionary and readiness, and InfoCatalog's concept drawer with its Definition
    ...([
      ["write", "conceptSales"],
      ["edit", "conceptCustomer"],
    ] as const).map(([which, key]) => ({
      id: `concept-menu-${which}`,
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        const group = page.locator(`[data-testid="tree-concept"][data-concept-id="${ids[key]}"]`);
        await group.hover();
        await group.getByTestId("button-concept-menu").click();
        await page.getByRole("menuitem", { name: which === "write" ? "Write a definition…" : "Edit definition…" }).waitFor();
      },
    })),
    {
      id: "concept-definition-dialog",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        const group = page.locator(`[data-testid="tree-concept"][data-concept-id="${ids.conceptSales}"]`);
        await group.hover();
        await group.getByTestId("button-concept-menu").click();
        await page.getByRole("menuitem", { name: "Write a definition…" }).click();
        const editor = page.getByTestId("dialog-rich-text").getByTestId("rte-content");
        await editor.waitFor();
        await editor.click();
        await page.keyboard.type("Sprzedaż: zamówienia i ich pozycje, ");
        await page.keyboard.press("Control+b");
        await page.keyboard.type("co sprzedaliśmy");
        await page.keyboard.press("Control+b");
        await page.keyboard.type(", kiedy i komu. Zażółć gęślą jaźń.");
        await page.keyboard.press("Enter");
        await page.keyboard.type("- zamówienia sklepu internetowego");
        await page.keyboard.press("Enter");
        await page.keyboard.type("zamówienia z oddziałów");
      },
    },
    {
      id: "concept-tooltip",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-model"]').click();
        await page.locator(`[data-testid="tree-concept"][data-concept-id="${ids.conceptCustomer}"] [data-testid="tree-concept-head"]`).hover();
      },
    },
    ...(["overview", "dict", "ready"] as const).map((type) => ({
      id: `concept-document-${type}`,
      path: `${w}/d/${ids.conceptDocument}`,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.locator('[data-testid="document-pages"][data-state="done"]').waitFor({ timeout: 60_000 });
        await page.locator(`[data-testid="editor-section"][data-section="${type}"]`).first().click();
        // the preview scrolls to the section (slice 26): let it settle
        await page.waitForTimeout(600);
      },
    })),
    {
      id: "catalog-drawer-concept",
      path: `/catalog?org=${SEED_IDS.orgInfoMate}&q=customer&scope=${ids.ws}&kind=concepts`,
      ready: '[data-testid="row-catalog-result"]',
      then: async (page: Page) => {
        await page.locator('[data-testid="row-catalog-result"][data-kind="concept"]').filter({ has: page.getByTestId("text-result-name").getByText("Customer", { exact: true }) }).first().click();
        await page.locator('[data-testid="details-catalog-item"]:not([aria-busy])').waitFor();
        await page.waitForFunction(() => {
          const d = document.querySelector('[data-testid="drawer-catalog"]');
          return !!d && Math.round(d.getBoundingClientRect().right) === window.innerWidth;
        });
      },
    },
    // slice 54: the portfolio under the start page's tiles (the flow, then What comes next) and the page /infolabs
    { id: "landing-portfolio", path: "/", ready: '[data-testid="section-portfolio"]', then: scrollTo('[data-testid="section-portfolio"]', "start") },
    { id: "landing-next", path: "/", ready: '[data-testid="section-portfolio"]', then: scrollTo('[data-testid="section-portfolio-next"]', "end") },
    { id: "infolabs", path: "/infolabs", ready: '[data-testid="page-infolabs"]' },
    { id: "infolabs-across", path: "/infolabs", ready: '[data-testid="page-infolabs"]', then: scrollTo('[data-testid="section-portfolio-across"]', "end") },
    // slice 54 (D-P2): the start page greyed for a reader of no catalog. Last: it signs in as Kasia (a member of Retail Co,
    // which holds no licence), so every screen after it in this view would be hers
    {
      id: "landing-greyed",
      path: "/",
      ready: '[data-testid="page-landing"]',
      then: async (page: Page) => {
        await page.goto(new URL("/sign-in", page.url()).href);
        await page.getByTestId("button-dev-user").filter({ hasText: "Kasia Zielińska" }).click();
        await page.locator('[data-testid="bar-top"], [data-testid="page-landing"]').first().waitFor({ timeout: 120_000 });
        await page.goto(new URL("/?to=apps", page.url()).href);
        await page.locator('[data-testid="tile-infocatalog"][data-off]').waitFor();
        await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
      },
    },
    // fix/check-box-targets: the native check boxes below the fold or deeper in a panel, each scrolled into view: Settings'
    // Methodology and Process (as an Owner, active), the canvas overview's «Show resolved notes on the canvas», the import
    // review's suggested classifications and a Figure section's figure editor (the example's, read-only)
    { id: "checks-settings-lower", path: `${w}?tab=settings`, ready: '[data-testid="page-workspace-home"]', then: scrollTo('[data-testid="box-process"]', "end") },
    { id: "checks-overview-notes", path: canvas, ready: NODE, minWidth: 1001, then: scrollTo('[data-testid="checkbox-show-resolved"]', "end") },
    {
      id: "checks-import-suggestions",
      path: canvas,
      ready: NODE,
      minWidth: 1001,
      then: async (page: Page) => {
        await page.locator('[data-testid="panel-left"] [data-testid="tab-sources"]').click();
        await page.getByTestId("button-import-sources").click();
        await page.getByTestId("dialog-import").waitFor();
        await page.getByText("An existing system", { exact: true }).click();
        await page.getByTestId("system-choice").filter({ hasText: "CRM" }).getByTestId("radio-system").check({ force: true });
        await page.getByTestId("input-import-file").setInputFiles({ name: "crm-check.csv", mimeType: "text/plain", buffer: Buffer.from(IMPORT_SUGGESTION_FILE, "utf8") });
        await page.getByTestId("import-loaded").waitFor();
        await page.getByTestId("button-wizard-next").click();
        await page.getByTestId("button-wizard-next").click();
        await page.locator('[data-testid="wizard-step-3"][aria-current="step"]').waitFor();
        await scrollTo('[data-testid="review-suggestions"]', "end")(page);
      },
    },
    {
      id: "checks-figures",
      path: EXAMPLE_PLACES.h_figures!.href,
      ready: '[data-testid="page-document-editor"]',
      then: async (page: Page) => {
        await page.getByTestId("text-pages").filter({ hasText: /^\d+ pages?$/ }).waitFor({ timeout: 60_000 });
        await scrollTo('[data-testid="figure-entry"]', "start")(page);
      },
    },
    // slice 60 (D-105): a canvas tab's menu as an editor, «Open in a new window» first; the toast after the window
    // opened (the window itself closed again); the canvas page as its window shows it (`--widths 1400`)
    { id: "tabmenu-editor", path: canvas, ready: NODE, then: openTabMenu },
    {
      id: "window-opened",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        await openTabMenu(page);
        const [popup] = await Promise.all([page.context().waitForEvent("page"), page.getByTestId("menu-item-open-window").click()]);
        await popup.close();
        await page.locator('[data-testid="toast"][data-visible="true"]').waitFor();
      },
    },
    { id: "window-canvas", path: canvas, ready: NODE },
    // slice 60 (W5): a reader's tab menu, the item alone. Last: it signs in as Kasia (Retail Co's reader), so every screen
    // after it in this view would be hers
    {
      id: "tabmenu-reader",
      path: canvas,
      ready: NODE,
      then: async (page: Page) => {
        await page.goto(new URL("/sign-in", page.url()).href);
        await page.getByTestId("button-dev-user").filter({ hasText: "Kasia Zielińska" }).click();
        await page.locator('[data-testid="bar-top"], [data-testid="page-landing"]').first().waitFor({ timeout: 120_000 });
        await page.goto(new URL(canvas, page.url()).href);
        await page.locator(NODE).first().waitFor({ timeout: 120_000 });
        await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
        await openTabMenu(page);
      },
    },
  ];
}

/** Slice 60: opens the open canvas's tab menu (its ⋯ shows on the open tab). */
async function openTabMenu(page: Page): Promise<void> {
  await hydratedClick(page, '[data-testid="tab-canvas"][aria-selected="true"] [data-testid="button-canvas-menu"]');
  await page.getByTestId("menu-canvas").waitFor();
}

/** Slice 54: scrolls an element to the window's top or bottom before the check. */
const scrollTo = (selector: string, block: "start" | "end") => async (page: Page) => {
  await page.locator(selector).first().evaluate((el, b) => el.scrollIntoView({ block: b }), block);
};

// ---------- in the page ----------
interface Collected {
  /** Each control with its text's parts (`shownText` makes its `textBox`); `under` is filled from `covers`. */
  controls: (Control & { textParts: TextPart[] })[];
  /** The surfaces lying over the page, in document order (fix/ui-check-cover). */
  covers: Cover[];
  cut: { testId: string | null; tag: string; text: string; box: TextBox }[];
  scrollWidth: number;
  innerWidth: number;
  /** Each tab row (A7): how wide its tabs are, how wide it is, and whether it fades at its end. */
  tabRows: { testId: string | null; scrollWidth: number; clientWidth: number; fades: boolean }[];
}

/** The controls as the rules read them: the text as shown and the covers over each (fix/ui-check-cover). */
function judged(got: Collected): Control[] {
  return got.controls.map(({ textParts, ...c }) => ({
    ...c,
    textBox: shownText(c.rect, textParts),
    under: coversOver(c.cover ?? null, c.visible, got.covers),
  }));
}

/** Runs in the page as plain JavaScript (a string, so no build helper is serialised into it). */
/**
 * Slice 49 (step 8, the 12 px rule as a measurement): every visible text under 12 px, by its element's computed font
 * size. Left out, as the other checks leave them out: what scales with the canvas's zoom (React Flow's viewport: cards,
 * lines, their pills), generated documents, and text something else lies over (a dialog, a drawer, a pop-over). Each entry: a short selector (the nearest test id, then the element),
 * the size and the text (60 characters).
 */
interface SmallText {
  selector: string;
  size: number;
  text: string;
}
const SMALL_TEXT = String.raw`(() => {
  // D-102's two named exceptions are left out too (fix/12px-panel-and-catalog): the drag grip "⋮⋮" ([data-grip]) and
  // React Flow's attribution link
  const EXEMPT = ".react-flow__viewport, .pagedjs_pages, .dpages, [data-testid=document-host], [data-testid=document-quick-box], .react-flow__attribution, [data-grip]";
  const out = [];
  const seen = new Set();
  const modals = [...document.querySelectorAll('[aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || el.closest(EXEMPT) || el.closest("script, style, noscript, template")) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (!(size < 11.95)) continue;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || el.closest("[inert]")) continue;
    // the whole page, not only the window (slice 49, before the merge: the project home's "Other projects" lay below
    // the fold and its "canvas" at 11.5 px was never read): text the person reaches by scrolling counts too
    const inWindow = r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    if (inWindow) {
      // under a dialog, a drawer, a pop-over or an overlay: not what the screen shows (as the covers rule of the checks)
      const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      const hit = document.elementFromPoint(x, y);
      if (hit && !el.contains(hit) && !hit.contains(el)) continue;
    } else if (modals.some((m) => !m.contains(el))) continue; // below the fold behind an open modal dialog
    seen.add(el);
    const owner = el.closest("[data-testid]");
    const own = el.tagName.toLowerCase() + (el.getAttribute("data-testid") ? "[data-testid=" + el.getAttribute("data-testid") + "]" : "");
    const selector = owner && owner !== el ? "[data-testid=" + owner.getAttribute("data-testid") + "] " + own : own;
    out.push({ selector, size: Math.round(size * 10) / 10, text: el.textContent.replace(/\s+/g, " ").trim().slice(0, 60) });
  }
  return out;
})()`;

const COLLECT = String.raw`(() => {
  const SEL = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="tab"], [role="button"], summary, [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"]';
  const EXEMPT = [[".react-flow__node", "canvas card (scales with zoom)"], [".pagedjs_pages, .dpages, [data-testid=document-host], [data-testid=document-quick-box]", "generated document"], [".react-flow__attribution", "a library's link (React Flow's attribution, kept as its licence asks)"]];
  const els = [...document.querySelectorAll(SEL)];
  const ids = new Map(els.map((e, i) => [e, i + 1]));
  const shown = (e) => {
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0 || n.hasAttribute("inert") || n.getAttribute("aria-hidden") === "true") return false;
    }
    return true;
  };
  const clipOf = (e, r) => {
    let x = r.left, y = r.top, rt = r.right, b = r.bottom;
    for (let n = e.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX !== "visible" || s.overflowY !== "visible" || s.contain.includes("paint") || s.contain === "strict") {
        const c = n.getBoundingClientRect();
        if (s.overflowX !== "visible" || s.contain === "strict" || s.contain.includes("paint")) { x = Math.max(x, c.left); rt = Math.min(rt, c.right); }
        if (s.overflowY !== "visible" || s.contain === "strict" || s.contain.includes("paint")) { y = Math.max(y, c.top); b = Math.min(b, c.bottom); }
      }
    }
    return rt - x > 0.5 && b - y > 0.5 ? { x, y, w: rt - x, h: b - y } : null;
  };
  const kindOf = (e) => {
    const t = e.tagName.toLowerCase(), type = (e.getAttribute("type") || "text").toLowerCase(), role = e.getAttribute("role");
    if (t === "select") return ["select", "select"];
    // slice 49 (AD-47): the shared drop-down is a button with the combobox role
    if (role === "combobox" && t === "button") return ["select", "button[combobox]"];
    if (t === "textarea") return ["field", "textarea"];
    if (t === "input") return type === "checkbox" || type === "radio" ? ["check", "input[" + type + "]"] : type === "button" || type === "submit" ? ["button", "input[" + type + "]"] : ["field", "input[" + type + "]"];
    if (role === "tab") return ["tab", t + "[tab]"];
    if (t === "a") return ["link", "a"];
    return ["button", t === "button" ? "button" : t + "[" + (role || "button") + "]"];
  };
  const inlineLink = (e) => {
    if (e.tagName !== "A") return false;
    const p = e.parentElement;
    if (!p || !["P", "LI", "SPAN", "TD", "DD", "LABEL"].includes(p.tagName)) return false;
    return [...p.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  };
  // fix/ui-check-cover: the surfaces that hide the page under them, in document order (a portal, later, lies over the
  // rest): a side panel open over the canvas, a drawer while its scrim shows (the element after a shown "-scrim"), an
  // open pop-over (slice 49: the app's own picker too, a role dialog shown, src/ui/pick-popover.tsx)
  const coverEls = [...document.querySelectorAll('aside[data-overlay="true"], [data-radix-popper-content-wrapper], [role="dialog"][data-shown="true"]'),
    ...[...document.querySelectorAll('[data-testid$="-scrim"]')].filter((n) => getComputedStyle(n).display !== "none").map((n) => n.nextElementSibling).filter(Boolean)]
    .filter((n) => shown(n) && n.getBoundingClientRect().width > 0.5)
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const coverOf = (n) => { const i = coverEls.findIndex((c) => c.contains(n)); return i < 0 ? null : i; };
  const covers = coverEls.map((c) => { const b = c.getBoundingClientRect(); return { box: { x: b.left, y: b.top, w: b.width, h: b.height } }; });
  const contentBox = (n) => { const b = n.getBoundingClientRect(), t = getComputedStyle(n); const l = b.left + (parseFloat(t.borderLeftWidth) || 0) + (parseFloat(t.paddingLeft) || 0), r = b.right - (parseFloat(t.borderRightWidth) || 0) - (parseFloat(t.paddingRight) || 0); return { x: l, y: b.top, w: Math.max(0, r - l), h: b.height }; };
  // a control's text nodes as laid out, each with the content boxes of what clips it up to the control itself
  const textParts = (e) => {
    const out = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (!t.textContent.trim() || !shown(t.parentElement)) continue;
      const g = document.createRange(); g.selectNodeContents(t); const b = g.getBoundingClientRect();
      if (b.width <= 0) continue;
      const clips = [];
      for (let n = t.parentElement; n; n = n === e ? null : n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === "hidden" || o === "clip") clips.push(contentBox(n)); }
      out.push({ box: { x: b.left, y: b.top, w: b.width, h: b.height }, clips });
    }
    return out;
  };
  const controls = [];
  for (const e of els) {
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 0.5 || r.height < 0.5) continue;
    const s = getComputedStyle(e);
    const [kind, tag] = kindOf(e);
    const inside = [];
    for (let n = e.parentElement; n; n = n.parentElement) if (ids.has(n)) inside.push(ids.get(n));
    const ex = EXEMPT.find(([sel]) => e.closest(sel));
    const bw = Math.max(parseFloat(s.borderTopWidth) || 0, parseFloat(s.borderBottomWidth) || 0);
    controls.push({
      id: ids.get(e), kind, tag, testId: e.getAttribute("data-testid"),
      text: (e.getAttribute("aria-label") || (kind === "check" ? (e.closest("label")?.innerText || (e.id && document.querySelector("label[for=\"" + e.id + "\"]")?.innerText) || "") : "") || e.innerText || (kind === "field" || kind === "select" ? "" : e.value) || e.getAttribute("title") || "").slice(0, 80),
      rect: { x: r.left, y: r.top, w: r.width, h: r.height }, visible: clipOf(e, r), inside, inline: inlineLink(e), exempt: ex ? ex[1] : null,
      floating: (() => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return true; return false; })(),
      // fix/check-box-targets: a check box or a radio with the label that wraps or names it is one target
      target: (() => {
        if (kind !== "check") return null;
        const lab = e.closest("label") || (e.id ? document.querySelector("label[for=\"" + CSS.escape(e.id) + "\"]") : null);
        if (!lab || !shown(lab)) return null;
        const b = lab.getBoundingClientRect();
        const x = Math.min(b.left, r.left), y = Math.min(b.top, r.top);
        return { x, y, w: Math.max(b.right, r.right) - x, h: Math.max(b.bottom, r.bottom) - y };
      })(),
      spill: s.overflowX === "visible" && e.tagName !== "INPUT" && e.tagName !== "SELECT" && e.tagName !== "TEXTAREA" ? Math.max(0, e.scrollWidth - e.clientWidth) : 0,
      // the text as shown, in Node by shownText: a name cut with an ellipsis ends inside its clip's padding (slice 37's
      // step 4 cut it at the control's edge; fix/ui-check-cover at the clip's content box); text out of its box is "spill"
      textBox: null,
      textParts: (e.innerText || "").trim() ? textParts(e) : [],
      cover: coverOf(e),
      // slice 38 (S38-06): a side panel open over the canvas on a narrow screen (data-overlay) covers what lies under it,
      // as a dialog does: a control below it is not seen; fix/ui-check-cover: so does any cover the control is not in
      coveredBy: (() => { const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || h === e || e.contains(h)) return null; const over = coverEls.find((c) => c.contains(h)); if (over && !over.contains(e)) return "other"; for (let n = h; n; n = n.parentElement) if (ids.has(n)) return n.contains(e) ? null : ids.get(n); return e.contains(h) ? null : "other"; })(),
      look: { height: r.height, fontSize: parseFloat(s.fontSize), radius: parseFloat(s.borderTopLeftRadius) || 0, borderWidth: bw, borderColor: bw > 0 ? s.borderTopColor : "" },
    });
  }
  const cut = [];
  for (const e of document.body.querySelectorAll("*")) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0)) continue;
    const s = getComputedStyle(e);
    if (s.overflowX !== "hidden" && s.overflowX !== "clip") continue;
    if (e.scrollWidth <= e.clientWidth + 1) continue;
    if (EXEMPT.some(([sel]) => e.closest(sel)) || !shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width <= 1.5 || r.height <= 1.5 || r.bottom < 0 || r.top > innerHeight) continue; // screen-reader-only text is 1 px
    cut.push({ testId: e.getAttribute("data-testid") || e.closest("[data-testid]")?.getAttribute("data-testid") || null, tag: e.tagName.toLowerCase(), text: e.innerText.replace(/\s+/g, " ").slice(0, 80),
      box: { overflowX: s.overflowX, textOverflow: s.textOverflow, scrollWidth: e.scrollWidth, clientWidth: e.clientWidth } });
  }
  const tabRows = [...document.querySelectorAll('[role="tablist"]')].filter((e) => shown(e)).map((e) => {
    const s = getComputedStyle(e);
    return { testId: e.getAttribute("data-testid"), scrollWidth: e.scrollWidth, clientWidth: e.clientWidth, fades: (s.maskImage || s.webkitMaskImage || "none") !== "none" };
  });
  return { controls, covers, cut, scrollWidth: document.documentElement.scrollWidth, innerWidth, tabRows };
})()`;

// ---------- the server ----------
const portInUse = (port: number) =>
  new Promise<boolean>((resolve) => {
    const s = net.connect(port, HOST);
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });

async function startServer(): Promise<ChildProcess> {
  if (await portInUse(PORT)) throw new Error(`Port ${PORT} is in use. Stop the server there first, or pass --url.`);
  const next = path.resolve("node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [next, "dev", "-p", String(PORT), "-H", HOST], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, INFOMAPPER_DEV_DB: DATA, NEXT_DIST_DIR: ".next-ui-check", PORT: String(PORT), INFOMAPPER_TEST_HOOKS: "", INFOMAPPER_AGENT_READ: "on" },
  });
  const log: string[] = [];
  child.stdout!.on("data", (d) => log.push(String(d)));
  child.stderr!.on("data", (d) => log.push(String(d)));
  const until = Date.now() + 180_000;
  while (Date.now() < until) {
    if (child.exitCode !== null) throw new Error(`The server stopped:\n${log.join("").slice(-2000)}`);
    try {
      const r = await fetch(`http://${HOST}:${PORT}/sign-in`);
      if (r.ok) return child;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("The server did not answer within 180 s.");
}

function stopServer(child: ChildProcess) {
  if (child.exitCode !== null || !child.pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

// ---------- one screen ----------
interface Result {
  screen: string;
  view: View;
  file: string;
  controls: Control[];
  overlaps: ReturnType<typeof overlaps>;
  spills: Control[];
  crowded: ReturnType<typeof crowdedTexts>;
  past: Control[];
  small: ReturnType<typeof smallTargets>;
  cut: Collected["cut"];
  pageWider: number;
  tabRows?: Collected["tabRows"];
  /** Slice 49: visible text under 12 px. */
  smallText: SmallText[];
  error?: string;
}

async function signIn(context: BrowserContext, base: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${base}/sign-in`, { timeout: 180_000 });
  await page.getByTestId("button-dev-user").filter({ hasText: "Łukasz" }).click();
  // slice 39: with InfoCatalog's licence the sign-in lands on the landing zone
  await page.locator('[data-testid="bar-top"], [data-testid="page-landing"]').first().waitFor({ timeout: 120_000 });
  return page;
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

async function check(page: Page, base: string, screen: Screen, view: View, dir: string): Promise<Result> {
  const name = `${screen.id}--${view.width}-${view.theme}`;
  const file = `${name}.png`;
  try {
    await page.goto(base + screen.path, { timeout: 180_000 });
    await page.locator(screen.ready).first().waitFor({ timeout: 120_000 });
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await settle(page);
    if (screen.then) {
      await screen.then(page);
      await settle(page);
    }
    await page.mouse.move(view.width - 2, view.height - 2);
    const collected = (await page.evaluate(COLLECT)) as Collected;
    const got = { ...collected, controls: judged(collected) };
    const smallText = (await page.evaluate(SMALL_TEXT)) as SmallText[];
    await page.screenshot({ path: path.join(dir, file) });
    return {
      screen: screen.id,
      view,
      file,
      controls: got.controls,
      overlaps: overlaps(got.controls),
      spills: spilling(got.controls),
      crowded: crowdedTexts(got.controls),
      past: pastTheEdge(got.controls, view.width),
      small: smallTargets(got.controls),
      cut: got.cut.filter((c) => isCutWithoutEllipsis(c.box)),
      pageWider: Math.max(0, got.scrollWidth - got.innerWidth),
      tabRows: got.tabRows,
      smallText,
    };
  } catch (e) {
    return { screen: screen.id, view, file: "", controls: [], overlaps: [], spills: [], crowded: [], past: [], small: [], cut: [], pageWider: 0, smallText: [], error: e instanceof Error ? e.message.split("\n")[0] : String(e) };
  }
}

// ---------- the report ----------
const viewName = (v: View) => `${v.width} ${v.theme}`;

function kindTable(counts: readonly KindCount[]): string[] {
  return ["| Kind | Count | Example |", "| --- | --- | --- |", ...counts.map((k) => `| ${k.key} | ${k.count} | ${k.example.replace(/\|/g, "\\|")} |`)];
}

function report(results: readonly Result[], label: string, started: Date): string {
  const all = results.flatMap((r) => r.controls);
  const lines: string[] = [];
  lines.push(`# UI check: ${label}`, "", `${started.toISOString()}; ${results.length} screen views; the rules: scripts/lib/ui-check-rules.ts.`, "");
  lines.push("## Summary", "", "| Screen | View | Overlaps | Text out of its control | Words run together | Past the edge | Under 24 px (not spaced) | Cut text | Page wider by |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const r of results)
    lines.push(`| ${r.screen} | ${viewName(r.view)} | ${r.error ? `**error:** ${r.error}` : r.overlaps.length} | ${r.spills.length} | ${r.crowded.length} | ${r.past.length} | ${r.small.length} (${r.small.filter((s) => !s.spaced).length}) | ${r.cut.length} | ${r.pageWider ? `${r.pageWider} px` : "–"} |`);
  lines.push("", "## Kinds over every screen", "", "A control counts once per screen view it shows on.", "");
  for (const [group, ks] of Object.entries(GROUPS)) {
    const counts = kinds(all.filter((c) => ks.includes(c.kind)));
    lines.push(`### ${group}: ${counts.length} kinds`, "", ...kindTable(counts), "");
  }
  lines.push("## Kinds per screen (at 1440 light)", "");
  for (const r of results.filter((x) => x.view.width === 1440 && x.view.theme === "light")) {
    const by = Object.entries(GROUPS).map(([g, ks]) => `${g} ${kinds(r.controls.filter((c) => ks.includes(c.kind))).length}`);
    lines.push(`- **${r.screen}:** ${by.join(", ")}`);
  }
  // slice 49 (step 8): the 12 px rule, measured
  const small = results.filter((r) => r.smallText.length);
  lines.push("", "## Text under 12 px", "", `${results.reduce((n, r) => n + r.smallText.length, 0)} texts on ${small.length} of ${results.length} screen views (the canvas's zoomed viewport and generated documents left out).`, "");
  for (const r of small) {
    lines.push(`### ${r.screen}, ${viewName(r.view)}`, "");
    for (const s of r.smallText) lines.push(`- ${s.size} px \`${s.selector}\`: "${s.text.replace(/\|/g, "\\|")}"`);
    lines.push("");
  }
  lines.push("", "## Findings", "");
  for (const r of results) {
    const any = r.overlaps.length || r.spills.length || r.crowded.length || r.past.length || r.small.length || r.cut.length || r.pageWider;
    if (!any) continue;
    lines.push(`### ${r.screen}, ${viewName(r.view)} ([screenshot](${r.file}))`, "");
    for (const o of r.overlaps) lines.push(`- overlap ${o.w} × ${o.h} px: ${describe(o.a)} and ${describe(o.b)}`);
    for (const c of r.spills) lines.push(`- text out of its control by ${Math.round(c.spill)} px: ${describe(c)}`);
    for (const c of r.crowded) lines.push(`- words ${c.gap} px apart: ${describe(c.a)} and ${describe(c.b)}`);
    for (const c of r.past) lines.push(`- past the edge: ${describe(c)} (x ${Math.round(c.visible!.x)} to ${Math.round(c.visible!.x + c.visible!.w)})`);
    for (const s of r.small) lines.push(`- ${Math.round(s.control.rect.w)} × ${Math.round(s.control.rect.h)} px${s.spaced ? " (spaced)" : ""}: ${describe(s.control)}`);
    for (const c of r.cut) lines.push(`- cut: ${c.testId ? `[${c.testId}] ` : ""}${c.tag} "${c.text.slice(0, 60)}" (${c.box.scrollWidth} in ${c.box.clientWidth} px)`);
    if (r.pageWider) lines.push(`- the page is ${r.pageWider} px wider than the screen`);
    for (const t of r.tabRows ?? []) if (t.scrollWidth > t.clientWidth + 1) lines.push(`- a tab row${t.testId ? ` [${t.testId}]` : ""} scrolls: ${t.scrollWidth} px in ${t.clientWidth}${t.fades ? ", with a fade at its end" : ", without a fade"}`);
    lines.push("");
  }
  return lines.join("\n");
}

/** A finding of a report, as one line, and the slice that owns it (slice 37, step 8: Łukasz's side-by-side page). */
interface Finding {
  readonly kind: string;
  readonly text: string;
  readonly view: string;
}
type Stored = Omit<Result, "controls"> & { controls: number; kinds?: KindCount[] };
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function findingsOf(r: Stored): Finding[] {
  const view = viewName(r.view);
  const out: Finding[] = [];
  for (const o of r.overlaps) out.push({ kind: "overlap", text: `${describe(o.a)} and ${describe(o.b)}`, view });
  for (const c of r.spills) out.push({ kind: "text out of its control", text: describe(c), view });
  for (const c of r.crowded) out.push({ kind: "words run together", text: `${describe(c.a)} and ${describe(c.b)}`, view });
  for (const c of r.past) out.push({ kind: "past the edge", text: describe(c), view });
  for (const t of r.small) if (!t.spaced) out.push({ kind: "under 24 px, not spaced", text: `${describe(t.control)} ${Math.round(t.control.rect.w)} × ${Math.round(t.control.rect.h)}`, view });
  for (const c of r.cut) out.push({ kind: "cut text", text: `${c.testId ?? c.tag} "${c.text.slice(0, 40)}"`, view });
  if (r.pageWider) out.push({ kind: "page wider than the screen", text: `${r.pageWider} px`, view });
  return out;
}

/**
 * The side-by-side page's words per slice (`--slice`, 37 by default; slice 38 step 7): its name, the runs it compares and
 * who owns a finding left after it. Slice 37 left the phone's width to slice 38's layout (A7).
 */
const SLICE_PAGES: Record<string, { name: string; before: string; after: string; ownerOf: (f: Finding) => string }> = {
  "37": {
    name: "the design system's foundation",
    before: "step 2a, before any change of the slice",
    after: "step 8",
    ownerOf: (f) => (f.view.startsWith("390") ? "Slice 38: the phone's layout (the top bar, the navigation row, a panel over the canvas)" : "Open in slice 37"),
  },
  "38": { name: "the design system's layout", before: "step 2, dev's look before any change of the slice", after: "step 7", ownerOf: () => "Open after slice 38" },
};
const slicePage = () => {
  const n = arg("slice") ?? "37";
  const p = SLICE_PAGES[n];
  if (!p) throw new Error(`--slice takes ${Object.keys(SLICE_PAGES).join(" or ")}.`);
  return { n, ...p };
};

/** Łukasz's side-by-side page: the summary, the findings left with their owner, each screen before and after. */
function compare(a: string, b: string): void {
  const rel = (d: string) => path.relative(OUT_ROOT, d).replace(/\\/g, "/");
  const load = (d: string) => JSON.parse(readFileSync(path.join(d, "report.json"), "utf8")) as { results: Stored[] };
  const ra = load(a), rb = load(b);
  const sp = slicePage();
  const ownerOf = sp.ownerOf;
  const key = (r: Stored) => `${r.screen}|${r.view.width}|${r.view.theme}`;
  const before = new Map(ra.results.map((r) => [key(r), r]));
  const sum = (rs: Stored[]) => {
    const n = (f: (r: Stored) => number) => rs.reduce((t, r) => t + f(r), 0);
    return {
      views: rs.length,
      overlaps: n((r) => r.overlaps.length),
      spills: n((r) => r.spills.length),
      crowded: n((r) => r.crowded.length),
      past: n((r) => r.past.length),
      small: n((r) => r.small.filter((s) => !s.spaced).length),
      spaced: n((r) => r.small.filter((s) => s.spaced).length),
      cut: n((r) => r.cut.length),
      wider: n((r) => (r.pageWider ? 1 : 0)),
    };
  };
  // the same views on both sides for the counts: the screens step 2a knew
  const both = rb.results.filter((r) => before.has(key(r)));
  const sa = sum(both.map((r) => before.get(key(r))!)), sb = sum(both), sAll = sum(rb.results);
  // kinds (height, text size, radius, edge) over the same light views on both sides, by group
  const kindsIn = (rs: Stored[], group: keyof typeof GROUPS) =>
    new Set(rs.filter((r) => r.view.theme === "light").flatMap((r) => (r.kinds ?? []).filter((k) => GROUPS[group].includes(k.kind)).map((k) => k.key))).size;
  const kb4 = (g: keyof typeof GROUPS) => kindsIn(both.map((r) => before.get(key(r))!), g);
  const kaf = (g: keyof typeof GROUPS) => kindsIn(both, g);
  const rows: [string, number, number][] = [
    ["Kinds of button (light views)", kb4("buttons"), kaf("buttons")],
    ["Kinds of field (light views)", kb4("fields"), kaf("fields")],
    ["Kinds of drop-down (light views)", kb4("drop-downs"), kaf("drop-downs")],
    ["Kinds of check box (light views)", kb4("check boxes"), kaf("check boxes")],
    ["Kinds of link (light views)", kb4("links"), kaf("links")],
    ["Views compared", sa.views, sb.views],
    ["Overlaps", sa.overlaps, sb.overlaps],
    ["Text out of its control", sa.spills, sb.spills],
    ["Words run together", sa.crowded, sb.crowded],
    ["Past the screen's edge", sa.past, sb.past],
    ["Targets under 24 px, failing WCAG", sa.small, sb.small],
    ["Targets under 24 px, passing by spacing", sa.spaced, sb.spaced],
    ["Text cut without an ellipsis", sa.cut, sb.cut],
    ["Pages wider than the screen", sa.wider, sb.wider],
  ];
  const left = new Map<string, { f: Finding; owner: string; views: Set<string>; screens: Set<string> }>();
  for (const r of rb.results)
    for (const f of findingsOf(r)) {
      const owner = ownerOf(f);
      const k = `${owner}|${f.kind}|${f.text}`;
      const e = left.get(k) ?? { f, owner, views: new Set<string>(), screens: new Set<string>() };
      e.views.add(f.view);
      e.screens.add(r.screen);
      left.set(k, e);
    }
  const owners = [...new Set([...left.values()].map((e) => e.owner))].sort();
  const shown = (r: Stored) => r.view.width === 1440 || (r.view.width === 390 && r.view.theme === "light");
  const screens = [...new Set(rb.results.map((r) => r.screen))];
  const img = (d: string, f: string, alt: string) => `<a href="${rel(d)}/${f}"><img loading="lazy" src="${rel(d)}/${f}" alt="${alt}"></a>`;
  const findings = owners
    .map(
      (o) =>
        `<h3>${esc(o)}</h3><table><tr><th>Kind</th><th>What</th><th>Where</th></tr>${[...left.values()]
          .filter((e) => e.owner === o)
          .map((e) => `<tr><td>${esc(e.f.kind)}</td><td>${esc(e.f.text)}</td><td>${esc([...e.screens].join(", "))} at ${esc([...e.views].join(", "))}</td></tr>`)
          .join("")}</table>`,
    )
    .join("");
  const pictures = screens
    .map((s) => {
      const vs = rb.results.filter((r) => r.screen === s && shown(r));
      return `<h3 id="${s}">${s}</h3>${vs
        .map((r) => {
          const bf = before.get(key(r));
          const pair = `${bf?.file ? img(a, bf.file, "before") : `<div class="none">a screen added after step 2a: no before</div>`}${r.file ? img(b, r.file, "after") : `<div class="none">no screenshot</div>`}`;
          return `<p class="lab">${viewName(r.view)}: before | after</p><div class="pair${r.view.width === 390 ? " phone" : ""}">${pair}</div>`;
        })
        .join("")}`;
    })
    .join("\n");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Slice ${sp.n}: before and after</title>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1500px;padding:16px 24px 64px;background:#fff;color:#18212c}
h1{font-size:22px;margin:8px 0}h2{font-size:17px;margin:32px 0 8px}h3{font-size:14px;margin:22px 0 6px}p{max-width:90ch;color:#4a5563}
table{border-collapse:collapse;margin:6px 0 12px}td,th{padding:3px 14px 3px 0;border-bottom:1px solid #e2e6eb;text-align:left;vertical-align:top}td.n{text-align:right;font-variant-numeric:tabular-nums}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.pair.phone{grid-template-columns:repeat(2,minmax(0,280px))}.pair img{width:100%;border:1px solid #d6dbe1;border-radius:6px}
.lab{font-size:12px;color:#5b6573;margin:10px 0 2px}.none{display:grid;place-items:center;min-height:120px;border:1px dashed #c3cad2;border-radius:6px;color:#8a95a3;font-size:12px}
nav a{margin-right:10px;white-space:nowrap}code{font-size:12px}</style>
<h1>Slice ${sp.n}, ${sp.name}: before and after</h1>
<p>Before: <code>${rel(a)}</code> (${sp.before}). After: <code>${rel(b)}</code> (${sp.after}). Each screen shows 1,440 px light and dark and the phone (390 px, light), before on the left; every width (1,280, 1,440 and 1,920 px, light and dark, and 390 px) is in the two folders next to this page. Click a picture to open it full size.</p>
<h2>Summary</h2>
<p>Counts over the ${sb.views} views both runs have (the screens the before run knew). The screens added since are after only: ${sAll.views - sb.views} views more, with ${sAll.overlaps - sb.overlaps} overlaps, ${sAll.small - sb.small} targets failing WCAG and ${sAll.crowded - sb.crowded} words run together.${sp.n === "37" ? ` Before, "words run together" also counted a switcher's whole name, the part its ellipsis hides included (the script measured clipped text until step 4).` : ""}</p>
<table><tr><th></th><th>Before</th><th>After</th></tr>${rows.map(([t, x, y]) => `<tr><td>${t}</td><td class="n">${x}</td><td class="n">${y}</td></tr>`).join("")}</table>
<h2>Findings left after the slice</h2>
${left.size ? findings : "<p>None.</p>"}
<h2>Screens</h2>
<nav>${screens.map((s) => `<a href="#${s}">${s}</a>`).join(" ")}</nav>
${pictures}
</html>`;
  const file = path.join(OUT_ROOT, `slice-${sp.n}-before-and-after.html`);
  writeFileSync(file, html);
  console.log(`Written ${path.resolve(file)} (${screens.length} screens, ${left.size} findings left).`);
}

// ---------- main ----------
async function main() {
  const cmp = argv.indexOf("--compare");
  if (cmp >= 0) return compare(path.resolve(argv[cmp + 1]!), path.resolve(argv[cmp + 2]!));

  const label = arg("label") ?? "run";
  if (!/^[\w-]+$/.test(label)) throw new Error("--label takes letters, digits, - and _.");
  const only = list(arg("only"));
  const widths = list(arg("widths"))?.map(Number);
  const themes = list(arg("themes"));
  const views = ALL_VIEWS.filter((v) => (!widths || widths.includes(v.width)) && (!themes || themes.includes(v.theme)));
  // slice 54: the phone in dark too, only when both are asked for (`--widths 390,… --themes light,dark`)
  if (widths?.includes(390) && themes?.includes("dark")) views.push({ width: 390, height: 844, theme: "dark" });
  // slice 60: the canvas window's size (1,400 × 900, D-S4), only when asked for
  if (widths?.includes(1400)) for (const theme of themes ?? ["light", "dark"]) views.push({ width: 1400, height: 900, theme: theme as Theme });
  const external = arg("url");

  if (REFUSED.includes(DATA.toLowerCase())) throw new Error(`${DATA} is not the check's own data file.`);
  let db: DevDb | undefined;
  await resetDevData(DATA, (d) => {
    // slice 42: with InfoCatalog's demo entries and one more that draws every part of the box
    addNewestDemoData(d);
    longNames(d, named(d, "workspace", "Retail Co – DWH").id);
    richEntry(d, named(d, "workspace", "Retail Co – DWH").id);
    // slice 43: a document with Overview, dictionary and readiness, where Customer's definition shows
    conceptDocument(d, named(d, "workspace", "Retail Co – DWH").id);
    // fix/12px-rest: an admin's archive hint and an own stereotype
    twelvePxScreens(d);
    // slice 63: the preset «Data warehouse» in Retail Co: the conventions tab's box with its rules and count, and the
    // project home's naming and BK lines with their buttons
    namingScreens(d);
    // slice 64: canvases hidden from Łukasz's tabs in Order management
    hiddenTabsScreens(d);
    agentScreens(d);
    keptRuleScreen(d);
    linkScreens(d);
    // slice 49 (step 8): a free frame far from the cards of "Customer & orders", for the frame panel's screen
    {
      const ws = named(d, "workspace", "Retail Co – DWH").id;
      const canvas = named(d, "canvas", "Customer & orders", ws).id;
      const at = new Date().toISOString();
      d.frame.push({ id: uuidv7(), workspace_id: ws, version: 1, created_at: at, created_by: SEED_IDS.userLukasz, updated_at: at, updated_by: SEED_IDS.userLukasz, deleted_at: null, canvas_id: canvas, name: "Checked frame", kind: "free", concept_id: null, source_system_id: null, color: null, x: -1600, y: -1200, width: 360, height: 220, collapsed: false });
    }
    // slice 49 (S49-06): `--wide-bus` adds 30 dimensions and 8 facts to the star's workspace, for the bus matrix's screen
    if (process.argv.includes("--wide-bus")) addWideBus(d as Parameters<typeof addWideBus>[0], { workspaceId: named(d, "workspace", "Retail Co – DWH").id, authorId: SEED_IDS.userAnna });
    // slice 39: InfoMate holds InfoCatalog's licence in the check's own file, for the landing zone and the search
    const at = new Date().toISOString();
    const owner = SEED_IDS.userLukasz;
    d.organization_licence.push({ id: uuidv7(), version: 1, created_at: at, created_by: owner, updated_at: at, updated_by: owner, deleted_at: null, organization_id: SEED_IDS.orgInfoMate, module: "infocatalog" });
    db = d;
  });
  const ids = idsOf(db!);

  const started = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  const stamp = `${started.getFullYear()}${two(started.getMonth() + 1)}${two(started.getDate())}-${two(started.getHours())}${two(started.getMinutes())}`;
  const dir = path.join(OUT_ROOT, `${label}-${stamp}`);
  mkdirSync(dir, { recursive: true });

  const server = external ? null : await startServer();
  const base = external ?? `http://${HOST}:${PORT}`;
  let browser: Browser | null = null;
  const results: Result[] = [];
  try {
    browser = await chromium.launch();
    for (const view of views) {
      const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, colorScheme: "light", locale: "en-GB", timezoneId: "Europe/Warsaw" });
      await context.addCookies([{ name: "im-theme", value: view.theme, url: base + "/" }]);
      // slice 49 (S49-03): `--left-width <px>` draws the canvas pages with the left panel at that width (200 to 520)
      const leftWidth = arg("left-width");
      if (leftWidth) await context.addCookies([{ name: `im-panels.${SEED_IDS.userLukasz}`, value: `l1.r1.${Number(leftWidth)}.340`, url: base + "/" }]);
      const page = await signIn(context, base);
      // the tabs the pages show (the workspace home's and the left panel's), read once per view
      await page.goto(`${base}/w/${ids.ws}`);
      await page.getByTestId("page-workspace-home").waitFor();
      const wsTabs = (await page.locator('[role="tablist"] [role="tab"]').evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href, location.href).searchParams.get("tab")))).filter((t): t is string => !!t);
      await page.goto(`${base}/w/${ids.ws}/p/${ids.project}/c/${ids.canvas}`);
      await page.locator(".react-flow__node").first().waitFor({ timeout: 120_000 });
      const leftTabs = await page.locator('[data-testid="panel-left"] [role="tab"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid") ?? "").filter(Boolean));
      // slice 49 (S49-03): the tabs in "More ▾" too, when the left panel is too narrow for all of them
      const more = page.locator('[data-testid="panel-left"] [data-testid="button-tabs-more"]');
      if (await more.count()) {
        await more.click();
        const inMenu = await page.locator('[data-testid^="menu-item-tab-"]').evaluateAll((els) => els.map((e) => (e.getAttribute("data-testid") ?? "").replace(/^menu-item-/, "")));
        leftTabs.push(...inMenu);
        await page.keyboard.press("Escape");
      }
      for (const screen of screens(ids, wsTabs, leftTabs)) {
        if (only && !only.some((o) => screen.id.startsWith(o))) continue;
        if (screen.minWidth && view.width < screen.minWidth) continue;
        const r = await check(page, base, screen, view, dir);
        results.push(r);
        console.log(`${r.screen} ${viewName(view)}: ${r.error ? `error: ${r.error}` : `${r.controls.length} controls, ${r.overlaps.length} overlaps, ${r.spills.length} spill, ${r.crowded.length} crowded, ${r.past.length} past, ${r.small.length} small, ${r.cut.length} cut, ${r.smallText.length} text under 12 px`}`);
      }
      await context.close();
    }
  } finally {
    await browser?.close();
    if (server) stopServer(server);
  }
  const all = results.flatMap((r) => r.controls);
  const kindCounts = Object.fromEntries(Object.entries(GROUPS).map(([g, ks]) => [g, kinds(all.filter((c) => ks.includes(c.kind))).length]));
  writeFileSync(path.join(dir, "report.md"), report(results, label, started));
  writeFileSync(path.join(dir, "report.json"), JSON.stringify({ label, started, kinds: kindCounts, results: results.map(({ controls, ...r }) => ({ ...r, controls: controls.length, kinds: kinds(controls) })) }, null, 1));
  console.log(`\nKinds: ${Object.entries(kindCounts).map(([g, n]) => `${g} ${n}`).join(", ")}`);
  console.log(`Report: ${path.relative(process.cwd(), path.join(dir, "report.md"))}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
