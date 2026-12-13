// Slice 57's steps: chapter H's topics, the example's three documents and the editor's selected section.

import type { Page } from "@playwright/test";
import seed from "../../src/data/example/example-db.json";
import { EXAMPLE } from "../slice-48/helpers";

/** Chapter H's seven guides, in the help's order. */
export const H_TOPICS = ["h_documents", "h_sections", "h_figures", "h_language", "h_print", "h_markdown", "h_baseline_docs"] as const;

/** A topic's button in one chapter's list (Documents from a baseline and changes since it is in H and in I). */
export const topicIn = (page: Page, chapter: string, id: string) => page.locator(`[data-testid=help-chapter][data-chapter=${chapter}] [data-testid=help-topic][data-topic=${id}]`);

/** The example's documents by name. */
export const DOCUMENTS = {
  dictionary: "Data dictionary for the business",
  signoff: "Sign-off package for the client",
  s2t: "Source-to-target specification for ETL",
} as const;
const docId = (name: string) => seed.document_definition.find((d) => d.name === name)!.id;
export const editorUrl = (name: string, query = "") => `/w/${EXAMPLE.workspace}/d/${docId(name)}${query}`;
export const pagesUrl = (name: string) => `/w/${EXAMPLE.workspace}/d/${docId(name)}/view`;

/** The editor's selected section's type ("doc" for Document). */
export const selectedSection = (page: Page) => page.locator('[data-testid="editor-section"][aria-current]');

/** Escapes a text for a regular expression. */
export const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
