// The local data file's upgrade from format 18 to 19 (slice 63): the table `naming_rule`, empty; nothing else changes,
// no change event and no log line; the file is written back at once.

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedDevData } from "./dev-data";
import { readDb } from "./file";
import { DEV_DB_FORMAT, findViolation, type DevDb } from "./schema";

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "infomapper-upgrade19-"));
  file = path.join(dir, "dev-db.json");
  await seedDevData(file);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(dir, { recursive: true, force: true });
});

describe("the upgrade to format 19 (slice 63)", () => {
  it("adds the naming rules, empty, and changes nothing else; no change event, no log line", async () => {
    const db = await readDb(file);
    const old = Object.fromEntries(Object.entries({ ...db, format: 18 }).filter(([k]) => k !== "naming_rule" && k !== "canvas_tab_hidden"));
    await writeFile(file, JSON.stringify(old), "utf8");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    const upgraded = await readDb(file);

    expect(DEV_DB_FORMAT).toBe(20);
    expect(upgraded.naming_rule).toEqual([]);
    expect(upgraded).toEqual(db);
    expect(log).not.toHaveBeenCalled();
    expect(findViolation(upgraded)).toBeNull();
    const onDisk = JSON.parse(await readFile(file, "utf8")) as DevDb;
    expect(onDisk.format).toBe(DEV_DB_FORMAT);
    expect(onDisk.naming_rule).toEqual([]);
  });

  it("refuses a second live rule of one kind in a workspace, as the unique index does", async () => {
    const db = await readDb(file);
    const ws = db.workspace[0]!;
    const by = db.app_user[0]!.id;
    const rule = (id: string) => ({
      id,
      workspace_id: ws.id,
      kind: "attribute",
      style: "snake",
      max_length: null,
      pk_suffix: "_id",
      bk_suffixes: "_number, _code",
      version: 1,
      created_at: "2026-12-17T10:00:00.000Z",
      created_by: by,
      updated_at: "2026-12-17T10:00:00.000Z",
      updated_by: by,
      deleted_at: null,
    });
    const one = { ...db, naming_rule: [rule("01a1c063-0000-7000-8000-000000000001")] } as DevDb;
    expect(findViolation(one)).toBeNull();
    const two = { ...db, naming_rule: [rule("01a1c063-0000-7000-8000-000000000001"), rule("01a1c063-0000-7000-8000-000000000002")] } as DevDb;
    expect(findViolation(two)).not.toBeNull();
    const suffixOnEntity = { ...db, naming_rule: [{ ...rule("01a1c063-0000-7000-8000-000000000003"), kind: "entity" }] } as DevDb;
    expect(JSON.stringify(findViolation(suffixOnEntity))).toMatch(/naming_rule_suffixes_ck/);
  });
});
