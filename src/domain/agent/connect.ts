// How a person connects an AI tool of their own (slice 65, step 3b; slice 69, D-T14): the ways the token dialog shows, one
// record each, «Any tool» first. The server knows none of them: every tool sends the same header to the same address
// (AC-9). A later ready example is one more record here. In a step or a note `code` is a text to type or look for and
// **bold** a place in the tool.
//
// Claude Desktop reads a config file and starts `mcp-remote` as a small bridge to this app's `/mcp`. The version is pinned;
// the token is in the bridge's environment, not in its arguments, so it is not in the list of running programs.

export const MCP_BRIDGE = "mcp-remote@0.18.0";

const json = (value: unknown) => JSON.stringify(value, null, 2);
const bearer = (token: string) => `Bearer ${token}`;

/** The whole config text for a token, for the app at `origin` (the address the person's browser shows). */
export const claudeDesktopConfig = (origin: string, token: string): string =>
  json({
    mcpServers: {
      infomapper: {
        command: "npx",
        args: ["-y", MCP_BRIDGE, `${origin}/mcp`, "--transport", "http-only", "--no-oauth", "--header", "Authorization:${AUTH_HEADER}"],
        env: { AUTH_HEADER: bearer(token) },
      },
    },
  });

/** The variable VS Code reads the token from, so its file never holds it. */
export const TOKEN_VARIABLE = "INFOMAPPER_TOKEN";

export interface ConnectWay {
  readonly id: "any" | "claude-desktop" | "claude-code" | "vs-code";
  readonly name: string;
  readonly steps: readonly string[];
  /** What the person copies, for the app at `origin`. */
  readonly text: (origin: string, token: string) => string;
  readonly copy: { readonly button: string; readonly done: string };
  readonly note: string;
  /** The note is about where the token is kept: it has the warning's bar. */
  readonly keepsToken: boolean;
}

export const CONNECT_WAYS: readonly ConnectWay[] = [
  {
    id: "any",
    name: "Any tool",
    steps: ["Find where your tool adds an MCP server. MCP is the open standard for this.", "Enter the address and the header below."],
    text: (origin, token) => [`Address    ${origin}/mcp`, "Transport  Streamable HTTP", `Header     Authorization: ${bearer(token)}`].join("\n"),
    copy: { button: "Copy", done: "Address and header copied." },
    note: "Works with any tool that supports MCP over HTTP and lets you set a header. The other tabs are ready examples.",
    keepsToken: false,
  },
  {
    id: "claude-desktop",
    name: "Claude Desktop",
    steps: [
      "Claude Desktop runs a small bridge with `npx`, so Node.js must be installed on this computer.",
      "In Claude Desktop open **Settings → Developer → Edit Config**. Add the `infomapper` entry under `mcpServers`, or paste the whole text into an empty file.",
      "Quit Claude Desktop completely (also from the system tray) and start it again. InfoMapper's tools then appear in a new chat.",
    ],
    text: claudeDesktopConfig,
    copy: { button: "Copy config", done: "Config copied." },
    note: "The token is stored as plain text in that file. Revoke it here when you no longer need it, or when the computer is not only yours.",
    keepsToken: true,
  },
  {
    id: "claude-code",
    name: "Claude Code",
    steps: ["Run this in a terminal.", "Start Claude Code again."],
    text: (origin, token) => `claude mcp add --transport http --scope user infomapper ${origin}/mcp --header "Authorization: ${bearer(token)}"`,
    copy: { button: "Copy command", done: "Command copied." },
    note: "The token is stored as plain text in your own Claude Code settings, not in the project.",
    keepsToken: true,
  },
  {
    id: "vs-code",
    name: "VS Code",
    steps: [
      `Save the token as the environment variable \`${TOKEN_VARIABLE}\` on your computer.`,
      "Add this entry to `.copilot/mcp-config.json` in your home folder.",
      "Close VS Code completely and start it again.",
    ],
    text: (origin) => json({ mcpServers: { infomapper: { type: "http", url: `${origin}/mcp`, headers: { Authorization: bearer(`\${${TOKEN_VARIABLE}}`) }, tools: ["*"] } } }),
    copy: { button: "Copy entry", done: "Entry copied." },
    note: "The file holds only the variable's name, so the token cannot end up in a shared project.",
    keepsToken: true,
  },
];

/** The first question to ask, whatever the tool. */
export const FIRST_QUESTION = "Which workspaces can you read in InfoMapper?";
