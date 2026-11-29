import { describe, expect, it } from "vitest";
import { BOM, csvField, csvText, withoutBom } from "./csv";

describe("CSV for Excel (slice 41, S41-04)", () => {
  it("separates by semicolons, starts with the byte order mark and ends every line with CRLF", () => {
    const text = csvText(["Kind", "Item"], [["Entity", "Customer"], ["Attribute", "Źródło.ilość"]]);
    expect(text).toBe(`${BOM}Kind;Item\r\nEntity;Customer\r\nAttribute;Źródło.ilość\r\n`);
    expect(new TextEncoder().encode(text).slice(0, 3)).toEqual(new Uint8Array([0xef, 0xbb, 0xbf]));
  });

  it("quotes a value with a semicolon, a quote, a line break or an edge space, its quotes doubled", () => {
    expect(csvField("a;b")).toBe('"a;b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField("cr\rhere")).toBe('"cr\rhere"');
    expect(csvField(" lead")).toBe('" lead"');
    expect(csvField("trail ")).toBe('"trail "');
    expect(csvField("plain, with comma")).toBe("plain, with comma");
    expect(csvField("")).toBe("");
  });

  it("guards a value that Excel would run as a formula with a leading apostrophe", () => {
    expect(csvField("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(csvField("+1")).toBe("'+1");
    expect(csvField("-x")).toBe("'-x");
    expect(csvField("@cmd")).toBe("'@cmd");
    expect(csvField("\tx")).toBe("'\tx");
    expect(csvField("\rx")).toBe("\"'\rx\"");
    expect(csvField("=a;b")).toBe("\"'=a;b\"");
    expect(csvField("a=b")).toBe("a=b");
  });

  it("copies without the byte order mark", () => {
    expect(withoutBom(csvText(["A"], []))).toBe("A\r\n");
    expect(withoutBom("no mark")).toBe("no mark");
  });
});
