// Slice 69 uses slice 65's fixture: freshly seeded data, without the calls an earlier test's agent made. The policy's
// specs (S69-07) use slice 40's: the full demo, with documents, figures and InfoCatalog's items.

export { expect, test, type Page } from "../slice-65/fixtures";
export { test as testWithDemo } from "../slice-40/fixtures";
