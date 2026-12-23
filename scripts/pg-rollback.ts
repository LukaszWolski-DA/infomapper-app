// npx tsx scripts/pg-rollback.ts <migration>   (slice 65, AD-52)
//
// Takes one migration back in infomapper-dev with its script in supabase/rollbacks/. Run only on Łukasz's command, after
// `npm run pg:backup` and before the slice's merge is reverted. The target is INFOMAPPER_MIGRATION_URL
// (`.env.postgres.local`), refused unless it is infomapper-dev (`devTargetRefusal`, as pg:kb). Prints the target as
// host/database and the outcome only. Deliberately no npm script: it is not a routine step.

import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { pgClientConfig } from "../src/data/postgres/config";
import { devTargetRefusal, loadPgEnv, required, targetName } from "./lib/pg-env";
import { rollbackFile, runRollback } from "./lib/rollback";

async function main(): Promise<void> {
  const chosen = rollbackFile(process.argv.slice(2));
  if ("refusal" in chosen) throw new Error(chosen.refusal);
  if (fs.existsSync(".env.postgres.local")) loadPgEnv();
  const url = required("INFOMAPPER_MIGRATION_URL");
  const refusal = devTargetRefusal({ migrationUrl: url, supabaseUrl: process.env.SUPABASE_URL, serverName: process.env.INFOMAPPER_SERVER_NAME });
  if (refusal) throw new Error(refusal);
  const client = new Client(pgClientConfig(url));
  await client.connect();
  console.log(`Target: ${targetName(url)}`);
  try {
    await runRollback(client, chosen.file);
    console.log(`Took back ${path.basename(chosen.file)}.`);
  } finally {
    await client.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : "Failed.");
  process.exitCode = 1;
});
