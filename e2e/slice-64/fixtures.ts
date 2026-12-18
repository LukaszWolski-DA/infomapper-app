// Every slice 64 test starts from freshly seeded data, as slice 46's: `seed` "plain" (slice 0's seed), "docs"
// (InfoDocumenter's demo) or "full" (`addLatestDemoData`: the star, the documents, InfoCatalog's entries). Extends
// `e2e/settle.ts` through slice 46's fixture.

export { expect, test, type Page } from "../slice-46/fixtures";
