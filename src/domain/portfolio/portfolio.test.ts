// Slice 54 (S54-03): the portfolio's one data file: its shape, its statuses and its help links.
import { describe, expect, it } from "vitest";
import { HELP_TOPICS } from "../help/topics";
import { nextSuffix, PORTFOLIO, PORTFOLIO_STATUSES, PORTFOLIO_TEXTS, STATUS_WORDS } from "./portfolio";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

describe("the portfolio (slice 54)", () => {
  it("has the four fixed statuses, each with its word", () => {
    expect(PORTFOLIO_STATUSES).toEqual(["live", "build", "designed", "idea"]);
    expect(PORTFOLIO_STATUSES.map((s) => STATUS_WORDS[s])).toEqual(["Live", "In build", "Designed", "Idea"]);
    expect(nextSuffix("designed")).toBe(" · designed");
    expect(nextSuffix("build")).toBe(" · in build");
  });

  it("has the PRD's shape: a flow of three and two outputs, eight chips, four next cards, five columns, four across", () => {
    expect(PORTFOLIO.flow.map((c) => c.label)).toEqual(["Sources", "InfoMapper", "InfoCube"]);
    expect(PORTFOLIO.arrows).toEqual(["import", "feeds"]);
    expect(PORTFOLIO.outputs.map((c) => c.label)).toEqual(["InfoDocumenter", "InfoCatalog"]);
    expect(PORTFOLIO.platform.chips).toHaveLength(8);
    expect(PORTFOLIO.next.map((n) => [n.status, n.title])).toEqual([
      ["idea", "Re-import a changed file"],
      ["build", "Your own AI agent"],
      ["idea", "Working together, live"],
      ["idea", "Installed at the client"],
    ]);
    expect(PORTFOLIO.columns.map((c) => c.name)).toEqual(["InfoLabs platform", "InfoMapper", "InfoCube", "InfoDocumenter", "InfoCatalog"]);
    expect(PORTFOLIO.across.map((a) => a.title)).toEqual(["Your own AI agent", "Working together, live", "Installed at the client", "A public demo environment"]);
  });

  it("every status is one of the four; Next never says Live", () => {
    const all = [...PORTFOLIO.next.map((n) => n.status), ...PORTFOLIO.across.map((n) => n.status), ...PORTFOLIO.columns.flatMap((c) => c.next.map((n) => n.status))];
    for (const s of all) expect(PORTFOLIO_STATUSES).toContain(s);
    for (const c of PORTFOLIO.columns) {
      expect(c.today.length, c.name).toBeGreaterThan(0);
      expect(c.next.length, c.name).toBeGreaterThan(0);
      for (const n of c.next) expect(n.status, `${c.name}: ${n.text}`).not.toBe("live");
    }
  });

  it("keys are unique and texts are not repeated within a list", () => {
    const keys = [...PORTFOLIO.flow, ...PORTFOLIO.outputs].map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(PORTFOLIO.columns.map((c) => c.key)).size).toBe(PORTFOLIO.columns.length);
    for (const c of PORTFOLIO.columns) {
      const texts = [...c.today, ...c.next.map((n) => n.text)];
      expect(new Set(texts).size, c.name).toBe(texts.length);
    }
  });

  it("every help link names an active help topic", () => {
    const active = new Set(HELP_TOPICS.map((t) => t.id));
    const links = [...PORTFOLIO.flow, ...PORTFOLIO.outputs, ...PORTFOLIO.columns].map((x) => x.help);
    for (const id of links) expect(active, id).toContain(id);
    expect(PORTFOLIO.flow.find((c) => c.key === "sources")!.help).toBe("b_systems");
    expect(PORTFOLIO.columns.find((c) => c.key === "platform")!.help).toBe("a_orgs");
    expect(PORTFOLIO.columns.find((c) => c.key === "infomapper")!.help).toBe("a_projects");
  });

  it("the date is the file's own, a real day written «D Month YYYY»", () => {
    const m = /^(\d{1,2}) (\w+) (\d{4})$/.exec(PORTFOLIO.asOf);
    expect(m).not.toBeNull();
    const [, d, month, y] = m!;
    const date = new Date(Date.UTC(Number(y), MONTHS.indexOf(month!), Number(d)));
    expect(MONTHS.indexOf(month!)).toBeGreaterThanOrEqual(0);
    expect(date.getUTCDate()).toBe(Number(d));
    expect(PORTFOLIO_TEXTS.stateLine(PORTFOLIO.asOf)).toBe(
      `State on ${PORTFOLIO.asOf}. “Today” is live and used on a real model; “next” is in build, designed or an idea in the backlog.`,
    );
  });
});
