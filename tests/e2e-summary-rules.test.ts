import { describe, expect, it } from "vitest";
import { partsWithoutBlob, unfinishedTests } from "../scripts/lib/e2e-summary-rules";

const line = (o: object) => JSON.stringify({ t: "2026-12-20T16:00:00.000Z", ...o });

describe("unfinishedTests", () => {
  it("names the test that began and never ended", () => {
    const lines = [
      line({ event: "conditions", at: "begin" }),
      line({ event: "begin", n: 1, file: "slice-25/S25-01.spec.ts", line: 8, title: "first" }),
      line({ event: "end", n: 1, status: "passed", ms: 900 }),
      line({ event: "begin", n: 2, file: "slice-25/S25-02.spec.ts", line: 12, title: "hangs" }),
    ];
    expect(unfinishedTests(lines)).toEqual([{ n: 2, file: "slice-25/S25-02.spec.ts", line: 12, title: "hangs" }]);
  });

  it("names none when every test ended, and skips a line cut off mid-write", () => {
    const lines = [line({ event: "begin", n: 1, file: "a.spec.ts", line: 1, title: "a" }), line({ event: "end", n: 1, status: "passed" }), '{"t":"2026-12-20', ""];
    expect(unfinishedTests(lines)).toEqual([]);
  });
});

describe("partsWithoutBlob", () => {
  it("lists the matrix's parts whose blob is missing, by number", () => {
    expect(partsWithoutBlob("[1,2,17,27]", ["part-1.zip", "part-27.zip", "report.json"])).toEqual([2, 17]);
  });

  it("lists none when every blob is there or the matrix does not read", () => {
    expect(partsWithoutBlob("[3]", ["part-3.zip"])).toEqual([]);
    expect(partsWithoutBlob("", [])).toEqual([]);
  });
});
