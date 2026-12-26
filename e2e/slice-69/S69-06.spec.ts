// S69-06 (AC-9): any tool that speaks MCP over HTTP and can send a header connects with the two lines of the tab «Any tool»
// alone: it gets the instructions, reads the modelling rules and a model. The token dialog names no tool as the way in; its
// ready examples are for the same address.

import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { chooseOption } from "../choose";
import { signInAs } from "../slice-00/helpers";
import { RETAIL } from "../slice-01a/helpers";
import { EXAMPLE } from "../slice-48/helpers";
import { callTool, createToken, dialog, message, openTokens } from "../slice-65/helpers";
import { expect, test } from "./fixtures";

test("S69-06: a tool connects with the address and the header of «Any tool», and gets the rules", async ({ page, context, baseURL }) => {
  const mcp = `${new URL(baseURL!).origin}/mcp`;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInAs(page, "Anna Nowak");
  await page.goto(`/w/${RETAIL}`);
  await openTokens(page);
  await expect(dialog(page)).toContainText("A token lets an AI tool of your own read models as you");
  const token = await createToken(page, "Any tool – test");

  // «Any tool» first; what it shows is all the client below gets
  const tools = page.getByTestId("seg-token-tool");
  const text = page.getByTestId("text-token-config");
  await expect(tools.getByRole("button")).toHaveText(["Any tool", "Claude Desktop", "Claude Code", "VS Code"]);
  await expect(page.getByTestId("section-connect")).toHaveAttribute("data-tool", "any");
  await expect(page.getByTestId("text-same-rules")).toContainText("Your tool gets the same modelling rules as everyone.");
  await expect(page.getByTestId("text-try-it")).toHaveText("Ask: “Which workspaces can you read in InfoMapper?”");
  await page.getByTestId("button-copy-config").click();
  await expect(message(page)).toHaveText("Address and header copied.");
  const lines = Object.fromEntries((await text.textContent())!.split("\n").map((l) => [l.slice(0, 11).trim(), l.slice(11)]));
  expect(lines.Address).toBe(mcp);
  expect(lines.Transport).toBe("Streamable HTTP");
  const [header, value] = [lines.Header!.slice(0, lines.Header!.indexOf(": ")), lines.Header!.slice(lines.Header!.indexOf(": ") + 2)];

  const client = new Client({ name: "any-tool", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(lines.Address!), { requestInit: { headers: { [header]: value } } }));
  const answer = async (name: string, args: Record<string, unknown> = {}) => {
    const r = (await client.callTool({ name, arguments: args })) as unknown as { isError?: boolean; content: { text: string }[] };
    expect(r.isError ?? false, name).toBe(false);
    return JSON.parse(r.content[0]!.text) as Record<string, unknown>;
  };
  expect(client.getInstructions()).toContain("read get_modeling_guide (topic “core”) before your first answer");
  expect((await client.listTools()).tools.map((t) => t.name)).toContain("get_modeling_guide");
  const core = await answer("get_modeling_guide");
  expect(core.topic).toBe("core");
  expect(core.guide).toContain("Good modelling first, the app second");
  for (const { topic } of core.other_topics as { topic: string }[]) expect((await answer("get_modeling_guide", { topic })).guide, topic).toContain("# ");
  expect(JSON.stringify(await answer("list_workspaces"))).toContain(EXAMPLE.workspace);
  expect(JSON.stringify(await answer("get_model_overview", { workspace_id: EXAMPLE.workspace }))).toContain("Rental");
  await client.close();

  // the ready examples: the same address; the token in two of them, never in VS Code's file (compared here, so a failure
  // prints no token)
  for (const [id, holds] of [["claude-desktop", true], ["claude-code", true], ["vs-code", false]] as const) {
    await chooseOption(tools, id);
    await expect(page.getByTestId("section-connect")).toHaveAttribute("data-tool", id);
    const shown = (await text.textContent())!;
    expect([id, shown.includes(mcp), shown.includes(token)]).toEqual([id, true, holds]);
  }

  // a wrong header value is refused, whatever the tool
  expect((await callTool(page, "not-a-token", "get_modeling_guide")).status).toBe(401);
});
