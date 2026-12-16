// A canvas in a window of its own (slice 60, D-S3, D-S4, D-S9, D-T2): one named window per canvas, found again without
// loading anything; a blocked window says so; the toast only when a window opened.

import { describe, expect, it, vi } from "vitest";
import { APP_TITLE, canvasTitle } from "@/ui/titles";
import { CANVAS_WINDOW_FEATURES, CANVAS_WINDOW_TEXTS, canvasWindowName, isCanvasWindowName, openCanvasWindow, showsCanvas } from "@/ui/canvas-window";

const CANVAS = { id: "c1", name: "Customer & orders" };
const HREF = "http://localhost/w/ws/p/pr/c/c1";

/** A window as `window.open` answers it: its address, settable, and `focus`. */
const win = (href: string, pathname = new URL(href, "http://localhost").pathname) => {
  const w = { focus: vi.fn(), location: { href, pathname } };
  return w as unknown as Window & { focus: ReturnType<typeof vi.fn>; location: { href: string } };
};

describe("the canvas window", () => {
  it("opens a new window by the canvas's name at the example's size, sends it to the canvas and says so", () => {
    const w = win("about:blank", "blank");
    const open = vi.fn(() => w);
    const say = vi.fn();
    expect(openCanvasWindow(HREF, CANVAS, say, open)).toBe("opened");
    expect(open).toHaveBeenCalledWith("", "infomapper-canvas-c1", "popup=yes,width=1400,height=900");
    expect(CANVAS_WINDOW_FEATURES).toBe("popup=yes,width=1400,height=900");
    expect(w.location.href).toBe(HREF);
    expect(w.focus).toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith("Customer & orders opened in its own window. Changes show in every window of this browser.");
  });

  it("brings an open window on the canvas forward without loading it, and says nothing", () => {
    const w = win("http://localhost/w/ws/p/other/c/c1?row=x");
    const say = vi.fn();
    expect(openCanvasWindow(HREF, CANVAS, say, () => w)).toBe("raised");
    expect(w.location.href).toBe("http://localhost/w/ws/p/other/c/c1?row=x");
    expect(w.focus).toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
  });

  it("takes an open window that shows another page back to the canvas (D-S9)", () => {
    const elsewhere = win("http://localhost/w/ws/p/pr/c/c2");
    expect(openCanvasWindow(HREF, CANVAS, vi.fn(), () => elsewhere)).toBe("raised");
    expect(elsewhere.location.href).toBe(HREF);
    // left for another site: its address cannot be read, so it is sent back
    const foreign = { focus: vi.fn(), location: {} } as unknown as Window;
    Object.defineProperty(foreign.location, "href", {
      get() {
        throw new Error("cross-origin");
      },
      set: vi.fn(),
    });
    expect(openCanvasWindow(HREF, CANVAS, vi.fn(), () => foreign)).toBe("raised");
  });

  it("says the browser blocked it, when it did (null, or a throw)", () => {
    const say = vi.fn();
    expect(openCanvasWindow(HREF, CANVAS, say, () => null)).toBe("blocked");
    expect(
      openCanvasWindow(HREF, CANVAS, say, () => {
        throw new Error("blocked");
      }),
    ).toBe("blocked");
    expect(say).toHaveBeenNthCalledWith(1, "The browser blocked the new window. Allow pop-ups for this page, then try again.");
    expect(say).toHaveBeenCalledTimes(2);
    expect(CANVAS_WINDOW_TEXTS.item).toBe("Open in a new window");
  });

  it("names and tells canvas windows and canvas paths", () => {
    expect(canvasWindowName("c1")).toBe("infomapper-canvas-c1");
    expect(isCanvasWindowName("infomapper-canvas-c1")).toBe(true);
    expect(isCanvasWindowName("infomapper-canvas-")).toBe(false);
    expect(isCanvasWindowName("infomapper-example")).toBe(false);
    expect(isCanvasWindowName("")).toBe(false);
    expect(showsCanvas("/w/ws/p/pr/c/c1", "c1")).toBe(true);
    expect(showsCanvas("/w/ws/p/pr/c/c10", "c1")).toBe(false);
    expect(showsCanvas("/w/ws/p/pr", "c1")).toBe(false);
  });
});

describe("the canvas page's title (D-S5)", () => {
  it("is «{canvas} · InfoMapper»; every other page keeps the app's", () => {
    expect(canvasTitle("Customer & orders")).toBe("Customer & orders · InfoMapper");
    expect(APP_TITLE).toBe("InfoMapper");
  });
});
