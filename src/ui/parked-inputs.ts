// A mapping's parked input (slice 46, B6): a column picked as a further input of a mapping without a rule waits in the
// mapping's panel for the rule it needs (D-48, D-49) and is stored only with it. Before slice 46 it was the panel's own
// state: selecting anything else, closing the panel or moving to another page dropped it without a word. Now a panel
// that goes with an input parked leaves it here, keyed by the mapping, and the mapping's panel takes it back when it
// opens again, on any canvas of the workspace (a mapping is the model's, not a canvas's). While any input is parked,
// leaving or reloading the page asks first (`leave-guard.ts`). Only in the page's memory, never in the browser's storage.

import type { Uuid } from "@/domain/ids";
import { hold, release } from "./leave-guard";

const parked = new Map<Uuid, Uuid>();

const guardParked = (): void => (parked.size ? hold(parked) : release(parked));

/** Leaves `columnId` parked for mapping `mappingId` (its panel went while the input waited for its rule). */
export function parkInput(mappingId: Uuid, columnId: Uuid): void {
  parked.set(mappingId, columnId);
  guardParked();
}

/** Takes the input parked for `mappingId` out of the store, if any (its panel opened again). */
export function takeParkedInput(mappingId: Uuid): Uuid | null {
  const columnId = parked.get(mappingId) ?? null;
  parked.delete(mappingId);
  guardParked();
  return columnId;
}

/** The input parked for `mappingId`, left in the store. */
export const parkedInputOf = (mappingId: Uuid): Uuid | null => parked.get(mappingId) ?? null;

/** Drops what is parked for `mappingId` (the mapping was deleted). */
export function dropParkedInput(mappingId: Uuid): void {
  parked.delete(mappingId);
  guardParked();
}

/** Every parked input, for tests. */
export const parkedInputs = (): ReadonlyMap<Uuid, Uuid> => parked;
