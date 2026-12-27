// Slice 70 uses slice 65's fixture: freshly seeded data, without the calls an earlier test's agent made. And no test reaches
// the AI provider: a request that no stub answers (`provider.ts`) is stopped here and fails the test.

import { expect } from "../base";
import { test as base } from "../slice-65/fixtures";

export const test = base.extend<{ noProvider: void }>({
  noProvider: [
    async ({ context }, use) => {
      const unanswered: string[] = [];
      await context.route("https://api.anthropic.com/**", async (route) => {
        unanswered.push(`${route.request().method()} ${route.request().url()}`);
        await route.abort();
      });
      await use();
      expect(unanswered, "requests to the AI provider that no stub answers").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect, type Page } from "../base";
