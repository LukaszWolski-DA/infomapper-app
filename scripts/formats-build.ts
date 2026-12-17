// `npm run formats:build` (slice 61, D-T11; slice 62: `ldm/v1`'s schema): writes the model export's JSON Schema and the example's export into
// `docs/formats/`, as the code makes them. Run it in the same commit as a change of the format or of the example; the
// unit tests fail while the committed files differ (`tests/model-export.test.ts`).

import { mkdirSync, writeFileSync } from "node:fs";
import { modelExportSchemaText, modelExportText } from "@/compose/model-export";
import { ldmSchemaText } from "@/domain/ldm/files";
import { exampleFile } from "../tests/lib/model-export";

mkdirSync("docs/formats", { recursive: true });
writeFileSync("docs/formats/model-v1.schema.json", modelExportSchemaText());
writeFileSync("docs/formats/model-v1.example.yaml", modelExportText(exampleFile(), "yaml"));
writeFileSync("docs/formats/ldm-v1.schema.json", ldmSchemaText());
console.log("docs/formats/model-v1.schema.json, model-v1.example.yaml and ldm-v1.schema.json written");
