// The help's example "Example – Bike rental" (slice 48, H5.1, H5.4): its fixed ids. The example belongs to no
// organization of anyone's: it is a seed in the repository, built by `buildExampleDb` (`src/compose/example-seed.ts`) and
// committed as `example-db.json` beside this file. Every id is derived from a readable key, so a key names the same row
// in every build (AD-10: UUID v7 layout, made in the application).

import { seedId } from "../local/seed-model";
import { EXAMPLE_WORKSPACE_ID } from "./workspace-id";

/** The namespace every example id is derived from (never a workspace of the database). */
export const EXAMPLE_NAMESPACE = "help-example-bike-rental";

/** A fixed id for a row of the example, from its readable key (`entity:rental`, `mapping:customer.EMAIL>customer.email`). */
export const exampleId = (key: string): string => seedId(EXAMPLE_NAMESPACE, key);

/** When the example's rows were written, and when its approved mappings were approved: fixed, so every build is the same. */
export const EXAMPLE_AT = "2026-12-08T09:00:00.000Z";
export const EXAMPLE_APPROVED_AT = "2026-12-08T10:00:00.000Z";

/**
 * The baseline "Stage 1 sign-off" (fix/help-1-content, B1; D-87): taken by Alex after Sam's approvals. Its content is the
 * model as it was then; after it Alex added Customer.phone with its mapping and rewrote Rental.status's rule
 * (`EXAMPLE_CHANGED_AT`), both In review since. Its document (InfoDocumenter) was made from it at `documentAt`.
 */
export const EXAMPLE_BASELINE = {
  key: "baseline:stage-1",
  name: "Stage 1 sign-off",
  note: "Signed off with the operations team on 8 December 2026.",
  at: "2026-12-08T12:00:00.000Z",
  documentAt: "2026-12-08T13:00:00.000Z",
} as const;
/**
 * The baseline "Hand-over to developers" (slice 55, Help 4a, D-R2, D-T3): taken by Alex on 9 December at 12:00 UTC, after
 * his two changes, the re-imports and the retirement of BIKE.PURCHASED, so Stage 1 sign-off compared with it shows the same
 * nine changes as with Now, and it compared with Now shows none.
 */
export const EXAMPLE_HANDOVER = {
  key: "baseline:handover",
  name: "Hand-over to developers",
  note: "Handed to the build team.",
  at: "2026-12-09T12:00:00.000Z",
} as const;
/** When Alex made the two changes after the sign-off. */
export const EXAMPLE_CHANGED_AT = "2026-12-09T09:00:00.000Z";

/**
 * Chapter B's story (slice 50, D-B3 as extended): what came before the sign-off (BOOKING's and FLEET's first imports with
 * the rows, `EXAMPLE_AT`; the new systems WEATHER and DOCK_FEED, GPS data and the notes) and after it (the re-imports of 9
 * December and Alex's retirement of BIKE.PURCHASED). Times in UTC; the sign-off is 12:00 UTC (13:00 in Warsaw).
 */
export const EXAMPLE_SOURCES_AT = {
  weather: "2026-12-08T11:00:00.000Z",
  dockFeed: "2026-12-08T11:15:00.000Z",
  notes: "2026-12-08T11:30:00.000Z",
  bookingReimport: "2026-12-09T10:00:00.000Z",
  fleetReimport: "2026-12-09T10:30:00.000Z",
  retired: "2026-12-09T11:00:00.000Z",
} as const;

/**
 * Chapter C's story (slice 51, Help 2b; D-T3): the core rows, their lengths, definitions, aliases, the self relationship
 * and the naming conventions are written with the model (`EXAMPLE_AT`, approvals `EXAMPLE_APPROVED_AT`); Weather after
 * WEATHER's import, City Mobility Report after DOCK_FEED's, Sam's approvals of their mappings after both; all before the
 * sign-off (12:00 UTC), so Compare with Stage 1 sign-off does not list them.
 */
export const EXAMPLE_MODEL_AT = {
  weather: "2026-12-08T11:40:00.000Z",
  report: "2026-12-08T11:45:00.000Z",
  approved: "2026-12-08T11:55:00.000Z",
  /** Slice 52 (Help 2c, D-T1): Alex's first try at Station.geo_point, two Drafts from DOCK_FEED's LAT and LON. */
  drafts: "2026-12-08T11:50:00.000Z",
  /** Slice 53 (Help 3, D-T1): Station Status, after DOCK_FEED's import and with the report; approved with it at 11:55. */
  stationStatus: "2026-12-08T11:46:00.000Z",
  /** Slice 53 (step 2b, D-T1): Fact Station Availability, after Station Status; Sam's approval of its feeds before 12:00. */
  availability: "2026-12-08T11:48:00.000Z",
  availabilityApproved: "2026-12-08T11:58:00.000Z",
  /** Slice 55 (Help 4a, D-T1): BR-6 and BR-7, the city report's need and its data, after the report; agreed by Sam. */
  cityRequirements: "2026-12-08T11:52:00.000Z",
  cityRequirementsAgreed: "2026-12-08T11:56:00.000Z",
} as const;

/**
 * Chapter F's story (slice 56, Help 4b; D-F1, D-T1): the canvas's working layer. Before the sign-off (8 December): the
 * project Learn: F Canvas with its canvases, the frames on Topic: Frames, the two notes, the label BIKE-12. After Alex added
 * Customer.phone (9 December, `EXAMPLE_CHANGED_AT`) and before the hand-over: the label GDPR-3 on Customer's email and
 * phone, their mappings and columns, pinned to Learn: F Canvas, and its live canvas. Labels and notes are no baseline
 * content; canvases, cards and frames are, but Compare compares none of them, so Compare's lines do not change.
 */
export const EXAMPLE_CANVAS_AT = {
  frames: "2026-12-08T10:15:00.000Z",
  notes: "2026-12-08T10:10:00.000Z",
  resolved: "2026-12-08T10:40:00.000Z",
  bikeLabel: "2026-12-08T10:20:00.000Z",
  gdprLabel: "2026-12-09T11:30:00.000Z",
  live: "2026-12-09T11:35:00.000Z",
} as const;
/** The live canvas of the label GDPR-3 (slice 56, D-T2): made by the app's own `openLiveCanvas`, so its id is its key's. */
export const EXAMPLE_LIVE_CANVAS = { key: "gdpr3", label: "GDPR-3", after: "labels" } as const;

/** The example's two made-up people (round H5.10; Łukasz's answer 5): Alex writes the model, Sam approves it. */
export const EXAMPLE_PEOPLE = {
  alex: { id: exampleId("user:alex"), email: "alex.modeller@example.com", display_name: "Alex Modeller" },
  sam: { id: exampleId("user:sam"), email: "sam.reviewer@example.com", display_name: "Sam Reviewer" },
} as const;

/** The example's projects (H5.7: one "Learn: …" project per chapter) and canvases, by key. */
export const EXAMPLE_PROJECTS = ["a", "b", "c", "d", "e", "f", "g"] as const;
export type ExampleProject = (typeof EXAMPLE_PROJECTS)[number];
export const EXAMPLE_CANVASES = ["overview", "sources", "reimport", "states", "relationships", "classifications", "notes", "dvreading", "direct", "transform", "inputs", "calc", "keys", "fact", "measures", "scd", "roles", "unknown", "concepts", "entities", "attributes", "copy", "aliases", "lrels", "lroles", "self", "context", "informative", "combined", "statuses", "typecheck", "sentback", "mapnotes", "createdim", "dimmaps", "lookups", "calcmeasure", "outriggers", "junk", "periodic", "accumulating", "factless", "aggregate", "reqkinds", "breakdown", "linking", "coverage", "reqcards", "reqfocus", "frames", "canvasnotes", "labels", "layers", "changes", "names", "notation", "outline"] as const;
export type ExampleCanvas = (typeof EXAMPLE_CANVASES)[number];

export const EXAMPLE_IDS = {
  organization: exampleId("organization"),
  workspace: EXAMPLE_WORKSPACE_ID,
  project: (key: ExampleProject) => exampleId(`project:${key}`),
  canvas: (key: ExampleCanvas) => exampleId(`canvas:${key}`),
} as const;
