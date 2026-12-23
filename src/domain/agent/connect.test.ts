import { describe, expect, it } from "vitest";
import { claudeDesktopConfig, MCP_BRIDGE } from "./connect";

describe("Claude Desktop's config (slice 65)", () => {
  it("runs the pinned bridge to the app's own address, the token in its environment only", () => {
    const config = JSON.parse(claudeDesktopConfig("http://127.0.0.1:3001", "the-token"));
    const { command, args, env } = config.mcpServers.infomapper;
    expect(command).toBe("npx");
    expect(args).toEqual(["-y", MCP_BRIDGE, "http://127.0.0.1:3001/mcp", "--transport", "http-only", "--no-oauth", "--header", "Authorization:${AUTH_HEADER}"]);
    expect(MCP_BRIDGE).toMatch(/@\d+\.\d+\.\d+$/);
    expect(env).toEqual({ AUTH_HEADER: "Bearer the-token" });
    expect(JSON.stringify(args)).not.toContain("the-token");
  });
});
