import { describe, expect, it } from "vitest";
import {
  channelName,
  isChannelId,
  MAIN_START,
  mainReduce,
  pickedGoesTo,
  pinStep,
  windowAddress,
  windowMessageOf,
  windowName,
  windowReduce,
  type WindowSide,
} from "./window";

const WS = "01900000-0000-7000-8000-00000000000a";
const A = `entity:${WS}:01900000-0000-7000-8000-00000000000b`;
const B = `attribute:${WS}:01900000-0000-7000-8000-00000000000c`;
const following: WindowSide = { ref: A, pinned: false, mainGone: false };

describe("the window's messages (slice 41, S41-05, § 8)", () => {
  it("names a channel and a window per main tab, and checks an id", () => {
    expect(channelName("ab12cd34")).toBe("infocatalog-window:ab12cd34");
    expect(windowName("ab12cd34")).toBe("infocatalog-details-ab12cd34");
    expect(isChannelId("3f2a9c1e-8b7d-4e6f-9a0b-1c2d3e4f5a6b")).toBe(true);
    expect(isChannelId("x")).toBe(false);
    expect(isChannelId("a b c d e f g h")).toBe(false);
    expect(windowAddress("o", A, "ab12cd34")).toBe(`/catalog/window?org=o&item=${encodeURIComponent(A)}&ch=ab12cd34`);
  });

  it("reads only well-formed messages: an item's address, a place of the app, the lifecycle, a theme", () => {
    expect(windowMessageOf({ t: "show", ref: A })).toEqual({ t: "show", ref: A });
    expect(windowMessageOf({ t: "show", ref: "entity:x:y" })).toBeNull();
    expect(windowMessageOf({ t: "show", ref: A, model: { name: "leak" } })).toEqual({ t: "show", ref: A });
    expect(windowMessageOf({ t: "here", pinned: "yes" })).toEqual({ t: "here", pinned: false });
    expect(windowMessageOf({ t: "open", href: "/w/a/p/b/c/d", workspaceId: WS })).toEqual({ t: "open", href: "/w/a/p/b/c/d", workspaceId: WS });
    expect(windowMessageOf({ t: "open", href: "https://evil.example/", workspaceId: WS })).toBeNull();
    expect(windowMessageOf({ t: "open", href: "//evil.example/", workspaceId: WS })).toBeNull();
    expect(windowMessageOf({ t: "theme", theme: "dark" })).toEqual({ t: "theme", theme: "dark" });
    expect(windowMessageOf({ t: "theme", theme: "pink" })).toBeNull();
    expect(windowMessageOf({ t: "other" })).toBeNull();
    expect(windowMessageOf(null)).toBeNull();
    expect(windowMessageOf("show")).toBeNull();
  });
});

describe("the main tab", () => {
  it("learns that its window is open from here (a reload too), and its pin", () => {
    const open = mainReduce(MAIN_START, { t: "here", pinned: true });
    expect(open.state).toEqual({ open: true, pinned: true });
    expect(pickedGoesTo(open.state)).toBe("window");
    expect(mainReduce(open.state, { t: "pinned", on: false }).state).toEqual({ open: true, pinned: false });
    expect(pickedGoesTo(MAIN_START)).toBe("drawer");
  });

  it("brings the drawer back when its window closes", () => {
    const step = mainReduce({ open: true, pinned: false }, { t: "closed" });
    expect(step.state).toEqual(MAIN_START);
    expect(step.drawerBack).toBe(true);
    expect(mainReduce(MAIN_START, { t: "closed" }).drawerBack).toBeUndefined();
  });

  it("opens InfoMapper when the window asks and answers opened", () => {
    const step = mainReduce({ open: true, pinned: false }, { t: "open", href: "/w/x", workspaceId: WS });
    expect(step.reply).toEqual({ t: "opened" });
    expect(step.navigate).toEqual({ href: "/w/x", workspaceId: WS });
  });

  it("opens the lineage table from the window's item, with the layer clicked, and answers opened (step 5's answers)", () => {
    const step = mainReduce({ open: true, pinned: false }, { t: "table", ref: A, layer: "attributes" });
    expect(step.table).toEqual({ ref: A, layer: "attributes" });
    expect(step.reply).toEqual({ t: "opened" });
    expect(step.state).toEqual({ open: true, pinned: false });
    expect(mainReduce(MAIN_START, { t: "table", ref: A }).table).toEqual({ ref: A });
    expect(windowMessageOf({ t: "table", ref: A, layer: "dimensional" })).toEqual({ t: "table", ref: A, layer: "dimensional" });
    expect(windowMessageOf({ t: "table", ref: A })).toEqual({ t: "table", ref: A });
    expect(windowMessageOf({ t: "table", ref: A, layer: "<b>" })).toBeNull();
    expect(windowMessageOf({ t: "table", ref: "x" })).toBeNull();
  });

  it("ignores its own messages", () => {
    for (const m of [{ t: "show", ref: A }, { t: "hello" }, { t: "main-closed" }, { t: "opened" }, { t: "theme", theme: "dark" }] as const) expect(mainReduce(MAIN_START, m)).toEqual({ state: MAIN_START });
  });
});

describe("the window", () => {
  it("follows a new pick unless pinned; the same item twice is shown once", () => {
    const step = windowReduce(following, { t: "show", ref: B });
    expect(step.show).toBe(B);
    expect(step.state.ref).toBe(B);
    expect(windowReduce(step.state, { t: "show", ref: B }).show).toBeUndefined();
    const pinned = pinStep(following, true);
    expect(pinned.reply).toEqual({ t: "pinned", on: true });
    expect(windowReduce(pinned.state, { t: "show", ref: B }).show).toBeUndefined();
    const again = pinStep(pinned.state, false);
    expect(again.reply).toEqual({ t: "pinned", on: false });
    expect(windowReduce(again.state, { t: "show", ref: B }).show).toBe(B);
  });

  it("answers hello with here and its pin; knows when the main tab went and came back", () => {
    const gone = windowReduce(following, { t: "main-closed" });
    expect(gone.state.mainGone).toBe(true);
    const back = windowReduce({ ...gone.state, pinned: true }, { t: "hello" });
    expect(back.reply).toEqual({ t: "here", pinned: true });
    expect(back.state.mainGone).toBe(false);
  });

  it("takes the main tab's theme (C6)", () => {
    expect(windowReduce(following, { t: "theme", theme: "dark" }).theme).toBe("dark");
  });

  it("ignores its own messages", () => {
    for (const m of [{ t: "here", pinned: false }, { t: "pinned", on: true }, { t: "closed" }, { t: "open", href: "/w/x", workspaceId: WS }, { t: "opened" }, { t: "table", ref: B }] as const)
      expect(windowReduce(following, m)).toEqual({ state: following });
  });
});
