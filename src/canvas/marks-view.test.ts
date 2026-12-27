// S70-03 (slice 70, step 4): one owner of the fading at a time among Focus, the Changes view and the agent's marks.

import { afterEach, describe, expect, it } from "vitest";
import type { Lit } from "@/domain/model/lit";
import { ALL_OPEN, changesOn } from "./changes-view";
import { focusOn } from "./fade";
import { mark, marksOn, unmark } from "./marks-view";

const lit = {} as Lit;
const on = () => [focusOn.get(), !!changesOn.get(), !!marksOn.get()];

describe("the agent's marks", () => {
  afterEach(() => {
    unmark();
    focusOn.set(false);
    changesOn.set(null);
  });
  it("turn Focus and the Changes view off, and go when either is turned on", () => {
    focusOn.set(true);
    mark(lit);
    expect(on()).toEqual([false, false, true]);
    changesOn.set(ALL_OPEN);
    expect(on()).toEqual([false, true, false]);
    mark(lit);
    expect(on()).toEqual([false, false, true]);
    focusOn.set(true);
    expect(on()).toEqual([true, false, false]);
  });
  it("a new set is told from the one before it", () => {
    mark(lit);
    const first = marksOn.get()!.n;
    mark(lit);
    expect(marksOn.get()!.n).not.toBe(first);
  });
});
