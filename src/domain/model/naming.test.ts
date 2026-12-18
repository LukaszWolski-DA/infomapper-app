import { describe, expect, it } from "vitest";
import type { NamingRuleKind, NamingStyle } from "../types";
import {
  CORE_DATA_WAREHOUSE,
  fitsStyle,
  judgeName,
  nameLineDetail,
  namingRulesInWords,
  nameWords,
  normalSuffix,
  normalSuffixes,
  rulesByKind,
  styled,
  SUFFIX_REFUSAL,
  SUFFIXES_TOO_MANY,
  type KeyFacts,
  type NamingRuleShape,
} from "./naming";

const rule = (kind: NamingRuleKind, style: NamingStyle, more: Partial<NamingRuleShape> = {}): NamingRuleShape => ({
  kind,
  style,
  max_length: null,
  pk_suffix: null,
  bk_suffixes: null,
  ...more,
});
const ATTR = rule("attribute", "snake", { pk_suffix: "_id", bk_suffixes: "_number, _code" });
const keys = (k: Partial<KeyFacts>): KeyFacts => ({ singlePrimaryKey: false, primaryKey: false, businessKey: false, foreignOrCopy: false, ...k });

describe("the styles, both ways", () => {
  const cases: [NamingStyle, string[], string[]][] = [
    ["title", ["Sales Order", "CRM Customer", "Zamówienie Klienta", "Straße", "Dim SKU", "Order 2024"], ["Sales order", "sales Order", "Sales  Order", "Sales_Order", "Date of Birth", "Customer & Orders"]],
    ["snake", ["order_date", "address_line2", "kwota_netto", "größe"], ["orderDate", "Order_date", "order__date", "_order", "order date"]],
    ["upper_snake", ["ORDER_DATE", "ŁĄCZNA_KWOTA", "VAT"], ["Order_Date", "ORDER-DATE", "order_date"]],
    ["camel", ["orderDate", "customerID", "żółw"], ["OrderDate", "order_date", "order date"]],
    ["pascal", ["SalesOrder", "CRMCustomer", "Zamówienie"], ["salesOrder", "Sales_Order", "Sales Order"]],
    ["lower", ["places", "belongs to", "has_many", "ma wiele"], ["Places", "belongs To", "Ż"]],
  ];
  for (const [style, yes, no] of cases)
    it(style, () => {
      for (const n of yes) expect(fitsStyle(n, style), n).toBe(true);
      for (const n of no) expect(fitsStyle(n, style), n).toBe(false);
    });

  it("Any fits every name", () => {
    expect(fitsStyle("whatever You_like", "any")).toBe(true);
  });
});

describe("words and proposals", () => {
  it("splits at separators, case changes, digits and acronyms", () => {
    expect(nameWords("CRMCustomer")).toEqual(["CRM", "Customer"]);
    expect(nameWords("customer_ID")).toEqual(["customer", "ID"]);
    expect(nameWords("orderDate")).toEqual(["order", "Date"]);
    expect(nameWords("line2Address")).toEqual(["line2", "Address"]);
    expect(nameWords("Customer & Orders/Lines")).toEqual(["Customer", "Orders", "Lines"]);
  });

  it("writes a name in each style", () => {
    expect(styled("sales order", "title")).toBe("Sales Order");
    expect(styled("CRM customer", "title")).toBe("CRM Customer");
    expect(styled("OrderDate", "snake")).toBe("order_date");
    expect(styled("Product_Name", "snake")).toBe("product_name");
    expect(styled("order date", "upper_snake")).toBe("ORDER_DATE");
    expect(styled("order_date", "camel")).toBe("orderDate");
    expect(styled("sales_order", "pascal")).toBe("SalesOrder");
    expect(styled("Belongs To", "lower")).toBe("belongs to");
    expect(styled("zamówienie klienta", "title")).toBe("Zamówienie Klienta");
    expect(styled("anything", "any")).toBe("anything");
  });

  it("every style's proposal fits its style", () => {
    const names = ["Sales order", "customer_ID", "OrderDate", "größe der Bestellung", "CRMCustomer", "line2Address"];
    for (const style of ["title", "snake", "upper_snake", "camel", "pascal", "lower"] as const)
      for (const n of names) expect(fitsStyle(styled(n, style), style), `${n} → ${style}`).toBe(true);
  });
});

describe("judgeName", () => {
  it("passes a name that fits, and every name without a rule", () => {
    expect(judgeName(rule("entity", "title"), "Sales Order")).toBeNull();
    expect(judgeName(undefined, "sales order")).toBeNull();
    expect(judgeName(rule("entity", "any"), "sales order")).toBeNull();
  });

  it("proposes the styled name", () => {
    const j = judgeName(rule("concept", "title"), "Reference data")!;
    expect(j.problems).toEqual([{ t: "style", style: "title" }]);
    expect(j.proposal).toBe("Reference Data");
    expect(nameLineDetail("concept", j)).toBe("concept name breaks Title Case; e.g. Reference Data");
  });

  it("offers no proposal when the styled name is the same, or still breaks a rule", () => {
    // only punctuation to drop would leave nothing new: `&` is dropped, so a proposal exists
    expect(judgeName(rule("entity", "title"), "Customer & Orders")!.proposal).toBe("Customer Orders");
    // too long either way
    const long = judgeName(rule("entity", "title", { max_length: 5 }), "sales order")!;
    expect(long.problems.map((p) => p.t)).toEqual(["style", "length"]);
    expect(long.proposal).toBeNull();
    expect(nameLineDetail("entity", long)).toBe("entity name breaks Title Case; longer than 5 characters");
    // a suffix that cannot fit the style
    const pascal = judgeName(rule("attribute", "pascal", { pk_suffix: "_id" }), "CustomerKey", keys({ singlePrimaryKey: true, primaryKey: true }))!;
    expect(pascal.proposal).toBeNull();
  });

  it("counts the length in characters, not bytes", () => {
    expect(judgeName(rule("entity", "any", { max_length: 6 }), "Łączna")).toBeNull();
    expect(judgeName(rule("entity", "any", { max_length: 5 }), "Łączna")!.proposal).toBeNull();
  });

  describe("key suffixes (N4, D-S5 a)", () => {
    it("a single primary key ends with the suffix", () => {
      const j = judgeName(ATTR, "customer_key", keys({ singlePrimaryKey: true, primaryKey: true }))!;
      expect(j.problems).toEqual([{ t: "pk", suffix: "_id" }]);
      expect(j.proposal).toBe("customer_id");
      expect(judgeName(ATTR, "customer", keys({ singlePrimaryKey: true, primaryKey: true }))!.proposal).toBe("customer_id");
      expect(judgeName(ATTR, "customer_id", keys({ singlePrimaryKey: true, primaryKey: true }))).toBeNull();
    });

    it("compares ignoring case and writes the suffix in the style's case", () => {
      const upper = rule("attribute", "upper_snake", { pk_suffix: "_id" });
      expect(judgeName(upper, "CUSTOMER_ID", keys({ singlePrimaryKey: true, primaryKey: true }))).toBeNull();
      expect(judgeName(upper, "CUSTOMER", keys({ singlePrimaryKey: true, primaryKey: true }))!.proposal).toBe("CUSTOMER_ID");
    });

    it("(b) a primary key ending with a business key suffix passes", () => {
      expect(judgeName(ATTR, "country_code", keys({ singlePrimaryKey: true, primaryKey: true, businessKey: true }))).toBeNull();
    });

    it("a part of a key of several attributes is judged by style and length only (D-S5 a)", () => {
      expect(judgeName(ATTR, "obs_date", keys({ primaryKey: true }))).toBeNull();
    });

    it("a business key that is no primary key ends with a business key suffix", () => {
      const j = judgeName(ATTR, "customer_no", keys({ businessKey: true }))!;
      expect(j.problems).toEqual([{ t: "bk", suffixes: ["_number", "_code"] }]);
      expect(j.proposal).toBe("customer_no_number");
      expect(nameLineDetail("attribute", j)).toBe("attribute name a business key ends with _number or _code; e.g. customer_no_number");
      expect(judgeName(ATTR, "customer_number", keys({ businessKey: true }))).toBeNull();
    });

    it("(a) keys at the logical level only: a dimension's attribute (no key facts) by style only", () => {
      expect(judgeName(ATTR, "customer_key", null)).toBeNull();
      expect(judgeName(ATTR, "CustomerKey", null)!.proposal).toBe("customer_key");
    });

    it("foreign keys and copies by style and length only", () => {
      expect(judgeName(ATTR, "customer_key", keys({ singlePrimaryKey: true, primaryKey: true, foreignOrCopy: true }))).toBeNull();
    });

    it("styles and fixes the suffix in one proposal", () => {
      const j = judgeName(ATTR, "CustomerKey", keys({ singlePrimaryKey: true, primaryKey: true }))!;
      expect(j.problems.map((p) => p.t)).toEqual(["style", "pk"]);
      expect(j.proposal).toBe("customer_id");
    });
  });
});

describe("suffixes as typed", () => {
  it("normalises the business key suffixes", () => {
    expect(normalSuffixes(" _number,_code  _NUMBER ")).toEqual({ ok: true, value: "_number, _code" });
    expect(normalSuffixes("")).toEqual({ ok: true, value: null });
    expect(normalSuffixes("_a, _b, _c, _d, _e, _f")).toEqual({ ok: false, message: SUFFIXES_TOO_MANY });
    expect(normalSuffixes("_nr.")).toEqual({ ok: false, message: SUFFIX_REFUSAL });
    expect(normalSuffix("  _id ")).toEqual({ ok: true, value: "_id" });
    expect(normalSuffix("")).toEqual({ ok: true, value: null });
    expect(normalSuffix("_i d")).toEqual({ ok: false, message: SUFFIX_REFUSAL });
  });
});

describe("the workspace's rules", () => {
  it("keeps only live rules that say something", () => {
    const rules = rulesByKind([
      { ...rule("concept", "title"), deleted_at: null },
      { ...rule("entity", "any"), deleted_at: null },
      { ...rule("attribute", "snake"), deleted_at: "2026-12-17T00:00:00.000Z" },
      { ...rule("relationship", "any", { max_length: 30 }), deleted_at: null },
    ]);
    expect([...rules.keys()]).toEqual(["concept", "relationship"]);
  });

  it("says the preset in plain words", () => {
    const words = namingRulesInWords(rulesByKind(CORE_DATA_WAREHOUSE), ["concept", "entity", "attribute", "relationship"]);
    expect(words).toEqual([
      "Concepts: Title Case (e.g. Sales Order)",
      "Entities: Title Case (e.g. Sales Order)",
      "Attributes: snake_case (e.g. order_date); a primary key of one attribute ends with _id; business keys end with _number or _code",
      "Relationship labels: lower case (e.g. places)",
    ]);
    expect(namingRulesInWords(rulesByKind([]), ["concept"])).toEqual([]);
  });
});
