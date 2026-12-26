// Slice 69 (S69-07): every spec collects the Content Security Policy's violations, because every `test` comes from
// `e2e/base.ts` (most through `e2e/settle.ts`). A file that takes `test` from Playwright itself would collect nothing.

import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("no file under e2e/ but the base takes its test from Playwright", () => {
  const files = readdirSync("e2e", { recursive: true, encoding: "utf8" }).map((f) => f.replace(/\\/g, "/")).filter((f) => f.endsWith(".ts") && f !== "base.ts");
  expect(files.length).toBeGreaterThan(300);
  const taking = files.filter((f) => [...readFileSync(`e2e/${f}`, "utf8").matchAll(/(?:import|export)\s+(?!type\b)(\{[^}]*\}|\*[^;]*?)\s+from\s+"@playwright\/test"/g)].some((m) => m[1]!.startsWith("*") || /\btest\b/.test(m[1]!)));
  expect(taking).toEqual([]);
});
