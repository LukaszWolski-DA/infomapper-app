import { describe, expect, it } from "vitest";
import { ruleProblem } from "./rule-text";

describe("a rule's certain mistakes (slice 66, E3)", () => {
  it("finds a searched CASE with a bare value, also signed, a string or nested", () => {
    expect(ruleProblem("CASE WHEN x = -1 THEN 1 WHEN 0 THEN 0 END")).toEqual({ t: "bareWhen", value: "0" });
    expect(ruleProblem("case when x > 0 then 1 when -1 then 0 end")).toEqual({ t: "bareWhen", value: "-1" });
    expect(ruleProblem("CASE WHEN a = 1 THEN 'x' WHEN 'open' THEN 'y' END")).toEqual({ t: "bareWhen", value: "'open'" });
    expect(ruleProblem("CASE WHEN a = 1 THEN CASE b WHEN 0 THEN 1 END WHEN 2 THEN 3 END")).toEqual({ t: "bareWhen", value: "2" });
    expect(ruleProblem("CASE a WHEN 1 THEN CASE WHEN b = 1 THEN 1 WHEN 7 THEN 0 END END")).toEqual({ t: "bareWhen", value: "7" });
  });
  it("finds CASE( where CAST( was meant", () => {
    expect(ruleProblem("CASE(x AS int)")).toEqual({ t: "caseCast" });
    expect(ruleProblem("COALESCE(CASE ( TRIM(x) AS decimal(10,2) ), 0)")).toEqual({ t: "caseCast" });
  });
  it("leaves valid SQL alone", () => {
    for (const rule of [
      null,
      "",
      "CASE status WHEN 0 THEN 'a' WHEN 1 THEN 'b' END",
      "CASE (a) WHEN 1 THEN 2 END",
      "CASE (CAST(a AS int)) WHEN 1 THEN 2 END",
      "CASE WHEN 0 = x THEN 1 WHEN x IN (1, 2) THEN 2 ELSE 3 END",
      "CASE WHEN a = 1 THEN CASE b WHEN 0 THEN 1 END ELSE 2 END",
      "CAST(x AS int)",
      "lower_case(x)",
    ])
      expect(ruleProblem(rule), String(rule)).toBeNull();
  });
  it("skips strings, quoted names and comments", () => {
    expect(ruleProblem("CASE WHEN a = 'x WHEN 0 THEN 1' THEN 1 END")).toBeNull();
    expect(ruleProblem("CASE WHEN a = 1 THEN 1 -- WHEN 0 THEN 0\n ELSE 2 END")).toBeNull();
    expect(ruleProblem("CASE WHEN a = 1 /* WHEN 0 THEN 0 */ THEN 1 END")).toBeNull();
    expect(ruleProblem('"CASE"(x AS int)')).toBeNull();
  });
  it("leaves rules in plain words alone", () => {
    for (const rule of ["In case the customer's name is empty, take the e-mail", "CASE (same as before) use the booking's date", "Upper case when it is a code"]) expect(ruleProblem(rule), rule).toBeNull();
  });
});
