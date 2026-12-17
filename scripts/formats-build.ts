// `npm run formats:build` (slice 61, D-T11): writes the model export's JSON Schema and the example's export into
// `docs/formats/`, as the code makes them. Run it in the same commit as a change of the format or of the example; the
// unit tests fail while the committed files differ (`tests/model-export.test.ts`).

import { mkdirSync, writeFileSync } from "node:fs";
import { modelExportSchemaText, modelExportText } from "@/compose/model-export";
import { exampleFile } from "../tests/lib/model-export";

mkdirSync("docs/formats", { recursive: true });
writeFileSync("docs/formats/model-v1.schema.json", modelExportSchemaText());
writeFileSync("docs/formats/model-v1.example.yaml", modelExportText(exampleFile(), "yaml"));
console.log("docs/formats/model-v1.schema.json and model-v1.example.yaml written");
