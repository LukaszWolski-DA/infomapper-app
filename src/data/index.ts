// The data store the server uses (slice 29, Q4): the local JSON-file adapter (AD-29) by default, which refuses to start
// in production and on Postgres; the Postgres adapter when `INFOMAPPER_DATA=postgres` (`./mode.ts`), reads only until
// slice B. The two never mix: each mode builds only its own store. Since slice 48 the help's example, read only and
// never stored, stands in front of either (`withExample`).

import { AGENT_HELP_TOPICS } from "@/domain/help/topics";
import { isAgentReadOn } from "./agent-read";
import { helpPlaces as allHelpPlaces, type HelpPlace } from "./example/places";
import { withExample } from "./example/router";
import { devDbPath } from "./local/file";
import { CORE_SCHEMA, type LocalSchema } from "./local/schema";
import { createLocalDataStore } from "./local/store";
import { dataMode } from "./mode";
import type { DataStore } from "./ports";
import { createPostgresDataStore } from "./postgres/store";
import { isTimingOn, timedStore } from "./timing";

export type { DataStore } from "./ports";
export { dataMode, isPostgresMode, type DataMode } from "./mode";
export { EXAMPLE_IDS } from "./example/ids";
export { exampleCatalogReadable, isExampleOrganization, isExampleWorkspace } from "./example/store";
export type { HelpPlace } from "./example/places";

/**
 * The help topics this server offers, each with its place in the example: the topics about agents only where agents
 * may read (slice 65, A12; slice 70). The help lists a topic only while it has a place here.
 */
export function helpPlaces(): Readonly<Record<string, HelpPlace>> {
  const all = allHelpPlaces();
  return isAgentReadOn() ? all : Object.fromEntries(Object.entries(all).filter(([id]) => !AGENT_HELP_TOPICS.includes(id)));
}

/**
 * `schema`: the tables the store knows (slice 15a, AD-33); InfoMapper's alone by default. Code that writes or undoes
 * passes the composition root's (`STORE_SCHEMA` from `@/compose`), so a module's rows are stored and undone.
 */
export function getDataStore(schema?: LocalSchema): DataStore {
  const adapter = dataMode() === "postgres" ? createPostgresDataStore(schema) : createLocalDataStore(devDbPath(), schema);
  // slice 48 (step 2b): the help's example, read only, in front of either adapter (`./example/router.ts`)
  const store = withExample(adapter, schema ?? CORE_SCHEMA);
  // slice 29 (Q9): counted and timed only with INFOMAPPER_TIMING=1
  return isTimingOn() ? timedStore(store) : store;
}
