// Slice 65 (step 2): the demo's model export byte for byte. The SHA-256 of its YAML and its JSON, taken on `dev`'s code
// (f2722c9c, 23 December 2026) before the agent's read tools were written: they call the export and never change it. A
// later intended change of the format or of the demo updates these hashes in the same pull request, with its reason.
// Slice 66: the demo changed (four copied keys may not be empty, three business keys on its dimensions; D-S4 b, D-S9 c); with
// the old seeds the export hashes as before (checked when the hashes changed).

import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { modelExportFile, modelExportText } from "@/compose/model-export";
import { demoDb, DEMO_WS, LIVE, snapshotOf } from "./lib/model-export";

const sha = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

const EXPECTED = { yaml: "31dcbfd3a43ef38b3e5e05393dd00d45eccdf63db345b68757fd9dfab0dbbc8e", json: "d3648b8f02016a864a2256f8a35b7a2c35beefb818e8fdccd5f72d33c8f843ee" };

describe("the demo's model export, byte for byte (slice 65)", () => {
  it("its YAML and JSON change only for the reasons above", () => {
    const file = modelExportFile(snapshotOf(demoDb(), DEMO_WS), LIVE);
    expect({ yaml: sha(modelExportText(file, "yaml")), json: sha(modelExportText(file, "json")) }).toEqual(EXPECTED);
  });
});
