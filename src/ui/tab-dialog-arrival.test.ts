import { describe, expect, it } from "vitest";
import { dialogArrival, withoutDialog } from "./tab-dialog-arrival";

describe("a tab dialog opened by the address (slice 53, D-T6)", () => {
  it("opens a dialog a tab of the page offers", () => {
    expect(dialogArrival("?dialog=bus-matrix", ["bus-matrix"])).toBe("bus-matrix");
    expect(dialogArrival("?entity=x&dialog=bus-matrix", ["bus-matrix"])).toBe("bus-matrix");
  });

  it("opens nothing for no parameter, an empty one, or a key no tab offers here", () => {
    expect(dialogArrival("", ["bus-matrix"])).toBeNull();
    expect(dialogArrival("?dialog=", ["bus-matrix"])).toBeNull();
    expect(dialogArrival("?dialog=nothing", ["bus-matrix"])).toBeNull();
    // InfoCube off: its tab and its action are not on the page
    expect(dialogArrival("?dialog=bus-matrix", [])).toBeNull();
  });

  it("drops the parameter and keeps the rest of the address", () => {
    expect(withoutDialog("http://h/w/1/p/2/c/3?dialog=bus-matrix")).toBe("/w/1/p/2/c/3");
    expect(withoutDialog("http://h/w/1/p/2/c/3?row=a&dialog=x#k")).toBe("/w/1/p/2/c/3?row=a#k");
    expect(withoutDialog("http://h/w/1/p/2/c/3?row=a")).toBeNull();
  });
});
