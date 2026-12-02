// Slice 43's demo: Customer's definition in "Retail Co – DWH", the prototype's two paragraphs (iteration 10, `seed`),
// written by the writer given, as the command stores it (sanitized HTML and its plain text). The other concepts stay
// without one, so Model readiness lists them. Run by `addLatestDemoData` (the seed, the reset, `npm run demo`, `ui:check`)
// and slice 43's fixtures; never by `buildSeed`, an earlier fixture or `pg:seed`. No change event, as the seed's rows.

import { sanitizeRich } from "@/domain/model/rich-text";
import type { Uuid } from "@/domain/ids";
import type { DevDb } from "./schema";

/** Customer's definition in the demo (the prototype's, iteration 10). */
export const DEMO_CONCEPT_DEFINITION =
  "<p>Everyone we sell to: <b>people and organisations</b> with an account, their contact data and their addresses.</p><p>A prospect without an order is a Customer too.</p>";

/** False when the workspace has no live Customer concept or it already has a definition. */
export function addConceptDefinitionsDemo(db: DevDb, workspaceId: Uuid, writerId: Uuid, at: string = new Date().toISOString()): boolean {
  const customer = db.concept.find((c) => c.workspace_id === workspaceId && c.deleted_at === null && c.name === "Customer");
  if (!customer || customer.description_html) return false;
  const { html, text } = sanitizeRich(DEMO_CONCEPT_DEFINITION);
  Object.assign(customer, { description_html: html, description_text: text, version: customer.version + 1, updated_at: at, updated_by: writerId });
  return true;
}
