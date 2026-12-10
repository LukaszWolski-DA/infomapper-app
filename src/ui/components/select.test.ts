// Slice 49 (S49-01, step 2a): the drop-down's pure rules: its options in order, the search, a typed prefix, the steps.
import { describe, expect, it } from "vitest";
import { filterOptions, flatOptions, SEARCH_FROM, searchOf, stepEnabled, typedMatch, type SelectItems } from "./select";

const ITEMS: SelectItems = [
  { value: "", label: "None" },
  { label: "dbo.customers", options: [{ value: "c1", label: "cust_no" }, { value: "c2", label: "first  name" }] },
  { label: "dbo.orders", options: [{ value: "o1", label: "order_no", disabled: true }, { value: "o2", label: "customer_no" }] },
];

describe("the drop-down's options (S49-01)", () => {
  it("lists every option in order, each with its group", () => {
    expect(flatOptions(ITEMS).map((x) => [x.option.value, x.group])).toEqual([
      ["", ""],
      ["c1", "dbo.customers"],
      ["c2", "dbo.customers"],
      ["o1", "dbo.orders"],
      ["o2", "dbo.orders"],
    ]);
  });

  it("searches the options' own names only, never a group's name, case and extra spaces ignored (Łukasz, 9 December)", () => {
    expect(filterOptions(ITEMS, "  CUST ").map((x) => x.option.value)).toEqual(["c1", "o2"]);
    expect(filterOptions(ITEMS, "first name").map((x) => x.option.value)).toEqual(["c2"]);
    expect(filterOptions(ITEMS, "orders")).toEqual([]);
    expect(filterOptions(ITEMS, "").length).toBe(5);
    expect(filterOptions(ITEMS, "nothing like it")).toEqual([]);
  });

  it("a dot searches within a group: the group's name before it, the option's after it", () => {
    expect(filterOptions(ITEMS, "customers.").map((x) => x.option.value)).toEqual(["c1", "c2"]);
    expect(filterOptions(ITEMS, "customers.no").map((x) => x.option.value)).toEqual(["c1"]);
    expect(filterOptions(ITEMS, "ORDERS . cust").map((x) => x.option.value)).toEqual(["o2"]);
    expect(filterOptions(ITEMS, "dbo.").length).toBe(4);
    expect(filterOptions(ITEMS, "nowhere.no")).toEqual([]);
  });

  it("a column's type is shown, never searched (Łukasz, 9 December 2026)", () => {
    const cols: SelectItems = [{ label: "CRM / customers", options: [{ value: "a", label: "cust_id", detail: "int" }, { value: "b", label: "points", detail: "integer" }] }];
    expect(filterOptions(cols, "int").map((x) => x.option.value)).toEqual(["b"]);
    expect(filterOptions(cols, "customers.cu").map((x) => x.option.value)).toEqual(["a"]);
  });

  it("a dot in a list without groups is part of the name", () => {
    const flat: SelectItems = [{ value: "a", label: "v1.2" }, { value: "b", label: "v12" }];
    expect(filterOptions(flat, "1.2").map((x) => x.option.value)).toEqual(["a"]);
    expect(searchOf("a.b", false)).toEqual({ group: null, option: "a.b" });
    expect(searchOf(" Cust .Em ", true)).toEqual({ group: "cust", option: "em" });
  });

  it("a search field from ten options (Łukasz, 8 December 2026)", () => {
    expect(SEARCH_FROM).toBe(10);
  });

  it("a typed prefix jumps to the next enabled option that starts with it, wrapping", () => {
    const labels = flatOptions(ITEMS).map((x) => x.option);
    expect(typedMatch(labels, "c", 0)).toBe(1);
    expect(typedMatch(labels, "c", 2)).toBe(4);
    expect(typedMatch(labels, "c", 5)).toBe(1);
    expect(typedMatch(labels, "o", 0)).toBe(-1); // order_no is disabled
    expect(typedMatch(labels, "x", 0)).toBe(-1);
  });

  it("the arrows step over disabled options and stay at the ends", () => {
    const opts = flatOptions(ITEMS).map((x) => x.option);
    expect(stepEnabled(opts, 2, 1)).toBe(4);
    expect(stepEnabled(opts, 4, -1)).toBe(2);
    expect(stepEnabled(opts, 4, 1)).toBe(4);
    expect(stepEnabled(opts, 0, -1)).toBe(0);
    expect(stepEnabled(opts, -1, 1)).toBe(0);
  });
});
