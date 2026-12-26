import { describe, expect, it } from "vitest";
import { claudeDesktopConfig, CONNECT_WAYS, MCP_BRIDGE, TOKEN_VARIABLE } from "./connect";

const ORIGIN = "http://127.0.0.1:3001", TOKEN = "the-token";
const textOf = (id: string) => CONNECT_WAYS.find((w) => w.id === id)!.text(ORIGIN, TOKEN);

describe("the ways to connect a tool (slice 69, AC-9)", () => {
  it("any tool first, then the three ready examples, each complete", () => {
    expect(CONNECT_WAYS.map((w) => w.name)).toEqual(["Any tool", "Claude Desktop", "Claude Code", "VS Code"]);
    for (const w of CONNECT_WAYS) {
      expect(w.steps.length, w.name).toBeGreaterThan(1);
      expect(w.text(ORIGIN, TOKEN), w.name).toContain(`${ORIGIN}/mcp`);
      expect(w.note, w.name).toMatch(/\.$/);
      // the marks are closed
      for (const t of [...w.steps, w.note]) expect([t.split("`").length % 2, t.split("**").length % 2], t).toEqual([1, 1]);
    }
  });

  it("any tool gets the address, the transport and the header, nothing of one product", () => {
    expect(textOf("any")).toBe("Address    http://127.0.0.1:3001/mcp\nTransport  Streamable HTTP\nHeader     Authorization: Bearer the-token");
    expect(JSON.stringify(CONNECT_WAYS[0])).not.toMatch(/claude|code|npx/i);
  });

  it("Claude Desktop runs the pinned bridge to the app's own address, the token in its environment only", () => {
    const config = JSON.parse(claudeDesktopConfig(ORIGIN, TOKEN));
    const { command, args, env } = config.mcpServers.infomapper;
    expect(command).toBe("npx");
    expect(args).toEqual(["-y", MCP_BRIDGE, "http://127.0.0.1:3001/mcp", "--transport", "http-only", "--no-oauth", "--header", "Authorization:${AUTH_HEADER}"]);
    expect(MCP_BRIDGE).toMatch(/@\d+\.\d+\.\d+$/);
    expect(env).toEqual({ AUTH_HEADER: "Bearer the-token" });
    expect(JSON.stringify(args)).not.toContain("the-token");
    expect(textOf("claude-desktop")).toBe(claudeDesktopConfig(ORIGIN, TOKEN));
  });

  it("Claude Code gets one command for the person, not the project", () => {
    expect(textOf("claude-code")).toBe('claude mcp add --transport http --scope user infomapper http://127.0.0.1:3001/mcp --header "Authorization: Bearer the-token"');
  });

  it("VS Code's file names the variable and never holds the token", () => {
    const text = textOf("vs-code");
    expect(text).not.toContain(TOKEN);
    expect(JSON.parse(text)).toEqual({ mcpServers: { infomapper: { type: "http", url: "http://127.0.0.1:3001/mcp", headers: { Authorization: `Bearer \${${TOKEN_VARIABLE}}` }, tools: ["*"] } } });
  });
});
