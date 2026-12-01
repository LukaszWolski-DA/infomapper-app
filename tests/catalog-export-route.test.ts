// `GET /catalog/export` (slice 41, step 4's answers, deviation 1): the request read as the page's address, the answer
// streamed in pieces with its type and file name, the byte order mark of a CSV kept, 404 for what the reader may not
// read, null (400) for a request that is not one. Over the demo written to a temporary file (never `.data/`); the store
// is the composition root's (`getDataStore`), as the route's.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { uuidv7 } from "@/domain/ids";
import { stateOf } from "@/modules/infocatalog/domain/address";
import { exportAddress, exportRequestOf, type ExportRequest } from "@/modules/infocatalog/domain/export-request";

const AT = "2026-11-28T10:00:00.000Z";
const WS = SEED_IDS.wsRetailDwh;
const ORG = SEED_IDS.orgInfoMate;
const unlocked = new Set([ORG, SEED_IDS.orgRetailCo]);
let dir = "";
let before: string | undefined;
let customer = "";
let c: typeof import("@/compose/catalog");

beforeAll(async () => {
  const db = buildSeed(new Date(AT)) as unknown as Record<string, Record<string, unknown>[]>;
  addSeedDemoData(db as never, AT);
  db.organization_licence!.push({ id: uuidv7(Date.parse(AT)), version: 1, created_at: AT, created_by: SEED_IDS.userLukasz, updated_at: AT, updated_by: SEED_IDS.userLukasz, deleted_at: null, organization_id: ORG, module: "infocatalog" });
  customer = db.entity!.find((e) => e.workspace_id === WS && e.name === "Customer" && e.model_level === "logical")!.id as string;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "im-catalog-export-"));
  const file = path.join(dir, "db.json");
  fs.writeFileSync(file, JSON.stringify(db));
  before = process.env.INFOMAPPER_DEV_DB;
  process.env.INFOMAPPER_DEV_DB = file;
  c = await import("@/compose/catalog");
});
afterAll(() => {
  if (before === undefined) delete process.env.INFOMAPPER_DEV_DB;
  else process.env.INFOMAPPER_DEV_DB = before;
  fs.rmSync(dir, { recursive: true, force: true });
});

const request = ({ params, ...o }: Partial<ExportRequest> & { params?: Record<string, string> }): ExportRequest => ({
  what: "table",
  format: "md",
  state: stateOf({ scope: WS, tab: "lineage", ...params }, ORG),
  generated: "2026-11-30T09:05+01:00",
  offset: 60,
  ...o,
});
async function answer(r: ExportRequest, userId = SEED_IDS.userLukasz) {
  const readable = await c.catalogReadableFor(userId, unlocked);
  return c.catalogExportResponse(userId, unlocked, readable, r);
}
/** Reads a stream to its end: its pieces and their bytes. */
async function pieces(res: Response) {
  const reader = res.body!.getReader();
  const out: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.push(value);
  }
  const bytes = new Uint8Array(out.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of out) {
    bytes.set(p, at);
    at += p.length;
  }
  return { count: out.length, bytes };
}

describe("the export's address (the page builds it, the route reads it)", () => {
  it("round-trips the state, what, format and time", () => {
    const r = request({ params: { q: "customer", cols: "table,col,map,entity,attr,req", lf: "e-mail" }, format: "csv" });
    const back = exportRequestOf(new URL(exportAddress(r), "http://x").searchParams);
    expect(back).toEqual(r);
    expect(exportAddress(r).startsWith("/catalog/export?org=")).toBe(true);
  });

  it("refuses what is not an export: no organization, an unknown kind or format, a CSV of an item, an item without one", () => {
    const of = (q: string) => exportRequestOf(new URLSearchParams(q));
    expect(of("what=table&format=md")).toBeNull();
    expect(of(`org=${ORG}&what=page&format=md`)).toBeNull();
    expect(of(`org=${ORG}&what=table&format=pdf`)).toBeNull();
    expect(of(`org=${ORG}&what=item&format=csv&item=entity:${WS}:${customer}`)).toBeNull();
    expect(of(`org=${ORG}&what=item&format=md`)).toBeNull();
    expect(of(`org=${ORG}&what=table&format=md&offset=99999`)!.offset).toBe(900);
  });
});

describe("GET /catalog/export's answer", () => {
  it("streams the table's Markdown with its type and file name", async () => {
    const res = await answer(request({ params: { cols: "table,col,map,entity,attr,req" } }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/markdown;charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="lineage-all.md"');
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const text = new TextDecoder().decode((await pieces(res)).bytes);
    expect(text.startsWith('---\nview: "Lineage table"')).toBe(true);
    expect(text).toContain('generated: "2026-11-30T09:05+01:00"');
  });

  it("keeps a CSV's byte order mark and sends a long file in pieces", async () => {
    const res = await answer(request({ format: "csv", params: { cols: "table,col,map,concept,entity,attr,req,rel", show: "types,status,classes" } }));
    expect(res.headers.get("Content-Type")).toBe("text/csv;charset=utf-8");
    const { bytes } = await pieces(res);
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    // the stream itself cuts a text into 64 KiB pieces
    const long = await pieces(new Response(c.textStream("é".repeat(100_000))));
    expect(long.count).toBe(Math.ceil(200_000 / c.EXPORT_CHUNK));
    expect(new TextDecoder().decode(long.bytes)).toBe("é".repeat(100_000));
  });

  it("answers an item's Markdown, and 404 for an item, an organization or a scope the reader may not read", async () => {
    const item = await answer(request({ what: "item", state: { ...stateOf({}, ORG), item: `entity:${WS}:${customer}` } }));
    expect(item.status).toBe(200);
    expect(item.headers.get("Content-Disposition")).toBe('attachment; filename="customer.md"');
    expect((await answer(request({ what: "item", state: { ...stateOf({}, ORG), item: `entity:${WS}:${uuidv7(1)}` } }))).status).toBe(404);
    expect((await answer(request({ state: stateOf({}, uuidv7(2)) }))).status).toBe(404);
    expect((await answer(request({ state: stateOf({ scope: uuidv7(3) }, ORG) }))).status).toBe(404);
  });
});
