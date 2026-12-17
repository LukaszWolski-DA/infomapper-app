import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ldmFileNames, ldmInstructions, ldmSchema, ldmTemplate, type LdmFacts } from "./files";
import { LdmV1 } from "./format";
import { planLdm } from "./plan";
import { readLdm } from "./read";

const FACTS: LdmFacts = {
  workspace: "Kraków – Hurtownia",
  language: "pl",
  dataVault: true,
  namingConventions: "- Encje: liczba pojedyncza\n- Atrybuty: snake_case",
  stereotypes: [
    { code: "object", name: "Obiekt", definition: "Rzecz, o której biznes mówi." },
    { code: "link", name: "Powiązanie", definition: null },
    { code: "hub_x", name: "Hub", definition: "Własny." },
  ],
  day: "2026-12-17",
};
const WS = { concepts: [], entities: [], stereotypes: FACTS.stereotypes };

describe("the files for a workspace (L5, AC-2)", () => {
  it("names them after the workspace", () => {
    expect(ldmFileNames(FACTS.workspace)).toEqual({ template: "ldm-krakow-hurtownia.yaml", instructions: "ldm-krakow-hurtownia-instructions.md", schema: "ldm-krakow-hurtownia.schema.json" });
  });

  it("the template carries the workspace's values and reads back with no error or warning", () => {
    const t = ldmTemplate(FACTS);
    expect(t).toContain('Made for the workspace "Kraków – Hurtownia" on 2026-12-17. Write names, definitions and labels in Polish.');
    expect(t).toContain("#   - Encje: liczba pojedyncza");
    expect(t).toContain("Data Vault 2.0 mode is on");
    expect(t).toContain("one of: object (Obiekt), link (Powiązanie), hub_x (Hub)");
    expect(t).not.toMatch(/\b(pk|from_card|to_card)\b|String\(|\.\.\*/);
    const p = planLdm(readLdm(t), WS);
    expect(p.errors).toEqual([]);
    expect(p.warnings).toEqual([]);
    expect(p.counts).toEqual({ concepts: 2, entities: 2, attributes: 6, relationships: 2, keyCopies: 2 });
    expect(LdmV1.safeParse(parse(t)).success).toBe(true);
  });

  it("the instructions hold the rules, the workspace's values and an example that reads with no warning", () => {
    const md = ldmInstructions(FACTS);
    expect(md).toContain("- Write names, definitions and labels in Polish.");
    expect(md).toContain("- `link`: Powiązanie");
    expect(md).toContain("- `object`: Obiekt. Rzecz, o której biznes mówi.");
    expect(md).toContain("| `primary_key` | no | Part of the primary key. |");
    const example = md.slice(md.indexOf("```yaml\n") + 8, md.lastIndexOf("```"));
    const p = planLdm(readLdm(example), WS);
    expect(p.errors).toEqual([]);
    expect(p.warnings).toEqual([]);
  });

  it("the schema lists the workspace's stereotype codes", () => {
    const schema = ldmSchema(FACTS) as { $id: string; title: string; properties: { entities: { items: { properties: { stereotype: { enum: string[] } } } } } };
    expect(schema.$id).toBe("infomapper:ldm/v1");
    expect(schema.title).toBe("InfoMapper logical model (ldm/v1) for Kraków – Hurtownia");
    expect(schema.properties.entities.items.properties.stereotype.enum).toEqual(["object", "link", "hub_x"]);
  });
});
