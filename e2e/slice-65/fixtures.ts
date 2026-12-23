// Every slice 65 test starts from freshly seeded data, as slice 46's (`seed` "plain" by default), and without the calls an
// earlier test's agent made: the local call log is a file beside the data file, which a reseed does not touch.

import { rm } from "node:fs/promises";
import { agentCallsFile } from "../../src/data/local/agent-access";
import { E2E_DB } from "../config";
import { test as base } from "../slice-46/fixtures";

export const test = base.extend<{ noCalls: void }>({
  noCalls: [
    async ({ freshSeed }, use) => {
      void freshSeed;
      await rm(agentCallsFile(E2E_DB), { force: true });
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
