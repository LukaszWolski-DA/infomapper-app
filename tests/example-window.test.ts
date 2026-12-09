// The help's example window (slice 48, step 2c; H5.2): one named window, reused; a blocked window says so; the example's
// plain workspace id the proxy reads; "Approved by {person} · {date}" (Łukasz's answer 4).

import { describe, expect, it, vi } from "vitest";
import { approvedByLine } from "@/app/_panels/approved-by";
import { exampleId } from "@/data/example/ids";
import { EXAMPLE_WORKSPACE_ID } from "@/data/example/workspace-id";
import { EXAMPLE_WINDOW_FEATURES, EXAMPLE_WINDOW_NAME, EXAMPLE_WINDOW_TEXTS, openExampleWindow } from "@/ui/example-window";

describe("the example window", () => {
  it("opens the example's place in the one named window and brings it to the front", () => {
    const focus = vi.fn();
    const open = vi.fn(() => ({ focus }) as unknown as Window);
    const say = vi.fn();
    expect(openExampleWindow("/w/x/p/y/c/z?map=m", say, open)).toBe(true);
    expect(open).toHaveBeenCalledWith("/w/x/p/y/c/z?map=m", EXAMPLE_WINDOW_NAME, EXAMPLE_WINDOW_FEATURES);
    expect(focus).toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith("The example opened in its own window. Your work here stays as it is.");
  });

  it("says the browser blocked it, when it did (null, or a throw)", () => {
    const say = vi.fn();
    expect(openExampleWindow("/w/x", say, () => null)).toBe(false);
    expect(
      openExampleWindow("/w/x", say, () => {
        throw new Error("blocked");
      }),
    ).toBe(false);
    expect(say).toHaveBeenNthCalledWith(1, "The browser blocked the new window. Allow pop-ups for this page, then try again.");
    expect(say).toHaveBeenCalledTimes(2);
    expect(EXAMPLE_WINDOW_TEXTS.mark).toBe("Example · the same for everyone · read-only");
  });

  it("keeps the proxy's plain workspace id equal to the example's", () => {
    expect(EXAMPLE_WORKSPACE_ID).toBe(exampleId("workspace"));
  });
});

describe("Approved by", () => {
  const people = { sam: "Sam Reviewer" };
  const approved = { status: "approved", approved_by: "sam", approved_at: "2026-12-08T10:00:00.000Z" };
  it("names the approver and the day of an approved mapping", () => {
    expect(approvedByLine(approved, people)).toBe("Approved by Sam Reviewer · 2026-12-08");
  });
  it("says nothing for a mapping not approved, without an approver, or one the page does not know", () => {
    expect(approvedByLine({ ...approved, status: "review" }, people)).toBeNull();
    expect(approvedByLine({ ...approved, approved_by: null }, people)).toBeNull();
    expect(approvedByLine({ ...approved, approved_at: null }, people)).toBeNull();
    expect(approvedByLine({ ...approved, approved_by: "gone" }, people)).toBeNull();
  });
});
