import { describe, expect, it } from "vitest";
import { addsToSelection, isMacPlatform } from "./platform";

const keys = (over: Partial<{ shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }>) => ({ shiftKey: false, ctrlKey: false, metaKey: false, ...over });

describe("the selection's modifier (slice 63, N1, D-T4)", () => {
  it("Shift everywhere", () => {
    expect(addsToSelection(keys({ shiftKey: true }), false)).toBe(true);
    expect(addsToSelection(keys({ shiftKey: true }), true)).toBe(true);
  });

  it("Ctrl on Windows and Linux; Cmd does nothing there", () => {
    expect(addsToSelection(keys({ ctrlKey: true }), false)).toBe(true);
    expect(addsToSelection(keys({ metaKey: true }), false)).toBe(false);
  });

  it("Cmd on a Mac; Ctrl stays the toolbox (D-19)", () => {
    expect(addsToSelection(keys({ metaKey: true }), true)).toBe(true);
    expect(addsToSelection(keys({ ctrlKey: true }), true)).toBe(false);
  });

  it("a plain click adds nothing", () => {
    expect(addsToSelection(keys({}), false)).toBe(false);
    expect(addsToSelection(keys({}), true)).toBe(false);
  });

  it("reads the platform, the newer word first", () => {
    expect(isMacPlatform({ userAgentData: { platform: "macOS" }, platform: "Win32" })).toBe(true);
    expect(isMacPlatform({ platform: "MacIntel" })).toBe(true);
    expect(isMacPlatform({ platform: "iPad" })).toBe(true);
    expect(isMacPlatform({ userAgentData: { platform: "Windows" } })).toBe(false);
    expect(isMacPlatform({ platform: "Linux x86_64" })).toBe(false);
    expect(isMacPlatform(undefined)).toBe(false);
  });
});
