import { parse } from "yaml";
import { CORE_DATA_WAREHOUSE, type NamingRuleShape } from "../model/naming";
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
    expect(p.counts).toEqual({ concepts: 2, entities: 2, attributes: 7, relationships: 2, keyCopies: 2 });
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

  describe("with naming rules (slice 63, N8)", () => {
    const PRESET = CORE_DATA_WAREHOUSE;
    const OTHER: NamingRuleShape[] = [
      { kind: "entity", style: "pascal", max_length: null, pk_suffix: null, bk_suffixes: null },
      { kind: "attribute", style: "camel", max_length: null, pk_suffix: null, bk_suffixes: null },
      { kind: "relationship", style: "upper_snake", max_length: null, pk_suffix: null, bk_suffixes: null },
    ];
    const ruled = (rules: readonly NamingRuleShape[]) => ({ ...FACTS, namingRules: rules });

    it("the instructions list the rules in plain words before the text; the default sentence goes", () => {
      const md = ldmInstructions(ruled(PRESET));
      const rules = md.indexOf("- Naming rules the app checks (follow them exactly):");
      expect(rules).toBeGreaterThan(-1);
      expect(md).toContain("  - Attributes: snake_case (e.g. order_date); a primary key of one attribute ends with _id; business keys end with _number or _code");
      expect(md.indexOf("- This workspace's naming conventions (follow them):")).toBeGreaterThan(rules);
      const bare = ldmInstructions({ ...ruled(PRESET), namingConventions: null });
      expect(bare).not.toContain("No naming conventions are set");
      expect(ldmInstructions({ ...FACTS, namingConventions: null })).toContain("No naming conventions are set");
    });

    it("the template lists them too, and both examples follow the rules: no warning with the rules", () => {
      for (const rules of [PRESET, OTHER]) {
        const ws = { ...WS, namingRules: rules };
        const t = ldmTemplate(ruled(rules));
        expect(t).toContain("# Naming rules the app checks (follow them exactly):");
        expect(planLdm(readLdm(t), ws).warnings).toEqual([]);
        const md = ldmInstructions(ruled(rules));
        const example = md.slice(md.indexOf("```yaml\n") + 8, md.lastIndexOf("```"));
        const p = planLdm(readLdm(example), ws);
        expect(p.errors).toEqual([]);
        expect(p.warnings).toEqual([]);
      }
      expect(ldmTemplate(ruled(OTHER))).toContain("name: customerNumber");
    });

    it("the review warns once per kind and broken rule, with its count and three names; names are imported as written", () => {
      const file = [
        "infomapper: ldm/v1",
        "concepts: [{ name: sales }]",
        "entities:",
        "  - name: sales order",
        "    concept: sales",
        "    attributes: [{ name: OrderId, type: integer, primary_key: true }, { name: OrderDate, type: date }, { name: TotalAmount, type: decimal }, { name: customerName, type: string }, { name: order_no, type: string, business_key: true }]",
        "relationships: []",
      ].join("\n");
      const p = planLdm(readLdm(file), { ...WS, namingRules: PRESET });
      expect(p.warnings.map((w) => w.message)).toEqual([
        "1 concept name: breaks Title Case (sales). They are imported as written; Model checks then offer “Rename to …”.",
        "1 entity name: breaks Title Case (sales order). They are imported as written; Model checks then offer “Rename to …”.",
        "1 attribute name: breaks snake_case; a primary key ends with _id (OrderId). They are imported as written; Model checks then offer “Rename to …”.",
        "3 attribute names: breaks snake_case (OrderDate, TotalAmount, customerName). They are imported as written; Model checks then offer “Rename to …”.",
        "1 attribute name: a business key ends with _number or _code (order_no). They are imported as written; Model checks then offer “Rename to …”.",
      ]);
      expect(p.entities[0]!.attributes.map((a) => a.name)).toEqual(["OrderId", "OrderDate", "TotalAmount", "customerName", "order_no"]);
    });
  });

  it("the schema lists the workspace's stereotype codes", () => {
    const schema = ldmSchema(FACTS) as { $id: string; title: string; properties: { entities: { items: { properties: { stereotype: { enum: string[] } } } } } };
    expect(schema.$id).toBe("infomapper:ldm/v1");
    expect(schema.title).toBe("InfoMapper logical model (ldm/v1) for Kraków – Hurtownia");
    expect(schema.properties.entities.items.properties.stereotype.enum).toEqual(["object", "link", "hub_x"]);
  });
});
