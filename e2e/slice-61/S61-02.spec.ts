// S61-02 (slice 61, AC-3): the downloaded file. YAML by default, named `{workspace}-model-live-{day}.yaml`; `infomapper:
// model/v1` and the sections in their order; every object with its id and every reference by name and id (each `_id`
// an object of the file); the same text the server's read and writer give for this state; JSON with the same content;
// two downloads byte for byte equal.

import { test, expect } from "./fixtures";
import { checkModelFile } from "../../src/domain/export/check";
import { chooseFormat, downloadBy, openExport, RETAIL, serverFile, signInAs, yamlOf } from "./helpers";

test.use({ seed: "full" });

const DAY = /^\d{4}-\d{2}-\d{2}$/;

test("S61-02: the file's sections, ids and references; YAML and JSON the same content; two downloads the same bytes", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openExport(page);
  const yaml = await downloadBy(page, "button-model-download");
  const [stem, day] = [yaml.name.replace(/-\d{4}-\d{2}-\d{2}\.yaml$/, ""), yaml.name.match(/(\d{4}-\d{2}-\d{2})\.yaml$/)?.[1] ?? ""];
  expect(stem).toBe("retail-co-dwh-model-live");
  expect(day).toMatch(DAY);

  const file = yamlOf(yaml.text) as Record<string, unknown>;
  expect(Object.keys(file)).toEqual(["infomapper", "format_revision", "state", "workspace", "dictionaries", "concepts", "entities", "relationships", "sources", "mappings", "requirements", "projects", "cube"]);
  expect(file.infomapper).toBe("model/v1");
  expect((file.state as { kind: string }).kind).toBe("live");
  expect((file.workspace as { id: string; name: string }).id).toBe(RETAIL);
  expect(checkModelFile(file)).toEqual([]);
  // a reference by name and id: a mapping names its target and its inputs both ways
  const mapping = (file.mappings as { target: string; target_id: string; inputs?: { column: string; column_id: string }[] }[])[0]!;
  expect(mapping.target).toMatch(/^.+\..+$/);
  expect(mapping.target_id).toMatch(/^[0-9a-f-]{36}$/);
  expect(mapping.inputs?.[0]?.column).toMatch(/^.+:.+\..+$/);

  // exactly what the server's read and writer give for this state
  const server = await serverFile(RETAIL, "live");
  expect(yaml.text).toBe(server.yaml);

  // JSON: the same content, its own name
  await chooseFormat(page, "json");
  const json = await downloadBy(page, "button-model-download");
  expect(json.name).toBe(yaml.name.replace(/\.yaml$/, ".json"));
  expect(JSON.parse(json.text)).toEqual(file);
  expect(json.text).toBe(server.json);

  // a second download of each: the same bytes
  expect((await downloadBy(page, "button-model-download")).text).toBe(json.text);
  await chooseFormat(page, "yaml");
  expect((await downloadBy(page, "button-model-download")).text).toBe(yaml.text);
});
