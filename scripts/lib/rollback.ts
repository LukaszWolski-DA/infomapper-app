// Running one rollback script of supabase/rollbacks/ (slice 65, AD-52): the file holds its own transaction, so a failure
// changes nothing.

import fs from "node:fs";
import path from "node:path";
import type { Client } from "pg";

export const ROLLBACKS = path.resolve(__dirname, "../../supabase/rollbacks");

/** The script's file for a migration's name, which must be written out in full; or the refusal. */
export function rollbackFile(args: readonly string[]): { file: string } | { refusal: string } {
  const names = fs.readdirSync(ROLLBACKS).filter((f) => f.endsWith(".sql")).map((f) => f.slice(0, -4));
  if (args.length !== 1 || !names.includes(args[0]!)) return { refusal: `Name the migration to take back, one of: ${names.join(", ")}. Nothing was changed.` };
  return { file: path.join(ROLLBACKS, `${args[0]}.sql`) };
}

export async function runRollback(client: Client, file: string): Promise<void> {
  try {
    await client.query(fs.readFileSync(file, "utf8"));
  } catch (e) {
    await client.query("rollback").catch(() => undefined);
    throw e;
  }
}
