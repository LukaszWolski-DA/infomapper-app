// What a person puts into Claude Desktop to connect it (slice 65, step 3b): the entry of its config file, which runs
// `mcp-remote` as a small bridge to this app's `/mcp`. The version is pinned; the token is in the bridge's environment,
// not in its arguments, so it is not in the list of running programs.

export const MCP_BRIDGE = "mcp-remote@0.18.0";

/** The whole config text for a token, for the app at `origin` (the address the person's browser shows). */
export const claudeDesktopConfig = (origin: string, token: string): string =>
  JSON.stringify(
    {
      mcpServers: {
        infomapper: {
          command: "npx",
          args: ["-y", MCP_BRIDGE, `${origin}/mcp`, "--transport", "http-only", "--no-oauth", "--header", "Authorization:${AUTH_HEADER}"],
          env: { AUTH_HEADER: `Bearer ${token}` },
        },
      },
    },
    null,
    2,
  );
