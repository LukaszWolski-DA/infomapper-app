import path from "node:path";

// Which tests the pause trap watches (fix/e2e-freeze-stack, e2e/settle.ts): both page freezes in CI came in InfoCatalog's
// specs (S41-05 in run 47695684224, S41-01 in run 47707442713), so by default the Debugger is enabled only there and in
// the trap's own self-check; since chore/pause-trap-slice-48 also the help's (slice-48: S48-03-figures' example window
// waited 60 s for its help twice in local runs, its trace lost). E2E_PAUSE_TRAP=all turns it on for every test; MEASURE (any value) turns it off, so no timing
// runs with the Debugger on.

/** The spec folders the trap watches by default: the help's (slice 48) and InfoCatalog's (slices 39 to 45). */
export const TRAP_FOLDERS = ["slice-48", "slice-39", "slice-40", "slice-41", "slice-42", "slice-43", "slice-44", "slice-45"] as const;
/** Single files the trap watches by default, relative to `e2e/`. */
export const TRAP_FILES = ["fixes/settle-page-not-answering.spec.ts"] as const;

/** Whether the spec file `file` (absolute, or relative to the repository) runs with the pause trap. */
export function pauseTrapOn(file: string, env: Record<string, string | undefined> = process.env): boolean {
  if (env.MEASURE) return false;
  if (env.E2E_PAUSE_TRAP === "all") return true;
  const parts = path.normalize(file).split(/[\\/]/);
  const at = parts.lastIndexOf("e2e");
  if (at < 0) return false;
  const inside = parts.slice(at + 1);
  if ((TRAP_FOLDERS as readonly string[]).includes(inside[0] ?? "")) return true;
  return (TRAP_FILES as readonly string[]).includes(inside.join("/"));
}
