// Slice 65 (step 2): the demo's model export byte for byte. The SHA-256 of its YAML and its JSON, taken on `dev`'s code
// (f2722c9c, 23 December 2026) before the agent's read tools were written: they call the export and never change it. A
// later intended change of the format or of the demo updates these hashes in the same pull request, with its reason.

import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { modelExportFile, modelExportText } from "@/compose/model-export";
import { demoDb, DEMO_WS, LIVE, snapshotOf } from "./lib/model-export";

const sha = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

const EXPECTED = { yaml: "fca7df9239c3d354578e810df8bfd739d70a0bd907c9c1b45b384dc5d1d4716b", json: "a72161499edd71a6771413f0dd9e545cec3d5a72371db4f570ff5b6900900c27" };

describe("the demo's model export, byte for byte (slice 65)", () => {
  it("its YAML and JSON are those of dev before slice 65", () => {
    const file = modelExportFile(snapshotOf(demoDb(), DEMO_WS), LIVE);
    expect({ yaml: sha(modelExportText(file, "yaml")), json: sha(modelExportText(file, "json")) }).toEqual(EXPECTED);
  });
});
