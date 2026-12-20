// THROWAWAY (chore/e2e-part-timeout, the proof): a test that never ends, to show the step's limit stops the part and the
// artifacts still name it. Removed again in the next commit.
import { test } from "@playwright/test";

test("hangs forever", async () => {
  test.setTimeout(0);
  await new Promise(() => {});
});
