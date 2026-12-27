// One tool call of the chat «Ask the agent» on its way to InfoMapper's server and back (slice 70, step 2): what the window
// sends to `POST /w/{workspaceId}/agent-tool` and what it can get. Pure; read by the route and by the window.

import { z } from "zod";

/** The most a request may have, in bytes. */
export const TOOL_REQUEST_MAX_BYTES = 256 * 1024;

/**
 * `person`: whom the window was opened for. Someone else may sign in in the same browser while it is open; the window would
 * then read with their rights, so the server refuses when the two differ. The workspace is the address's, never the body's.
 */
export const toolRequestSchema = z.strictObject({
  person: z.uuid(),
  tool: z.string().min(1).max(60),
  input: z.record(z.string(), z.unknown()).default({}),
});
export type ToolRequest = z.input<typeof toolRequestSchema>;

/** Why the server did not run the tool at all; the window says each in its own words. */
export type ToolDenial = "foreign" | "signed_out" | "other_person" | "locked" | "missing" | "off" | "invalid" | "failed";

/** An element the answer names: its id, kind and name as InfoMapper writes it. For the window only; the provider gets the text. */
export type NamedElement = readonly [id: string, kind: string, name: string];

/** The tool's answer as text for the model, its refusal with what to do instead, or why it was not run. */
export type ToolReply = { readonly ok: true; readonly text: string; readonly elements?: readonly NamedElement[] } | { readonly ok: false; readonly message: string } | { readonly denied: ToolDenial };
