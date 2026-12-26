// The words of the chat's window (slice 70): section 6 of `docs/prd/slice-69-acceptance.md` and section 4 of slice 70's.

export const CHAT_TEXTS = {
  agent: "Agent",
  settings: "Settings",
  tryAgain: "Try again",
  off: {
    title: "The agent is off in this workspace",
    text: "An Owner or an Admin turns it on in the workspace's Settings, under Agent access (read). Until then no agent can read this model.",
    yours: "You can turn it on in the workspace's Settings, under Agent access (read).",
    archived: "The workspace is archived, so agent access cannot be turned on.",
    open: "Open Settings",
  },
  noKey: {
    title: "Ask about your model",
    lead: "The agent reads the model you have open, with your rights, and explains it: where data comes from, what a change reaches, what is not consistent. It never changes anything.",
    own: "You bring your own AI provider and key. The provider bills you directly.",
    connect: "Connect a provider",
    tool: "Use your own AI tool",
    tools: "Any tool that supports MCP can read the model too, with a token instead of a key. For example Claude, VS Code or Cursor.",
  },
  ready: {
    title: "What would you like to know?",
    text: "Select something in InfoMapper, or name it in your question.",
    // on this branch only: step 3 puts the question's field here
    notYet: "Your key is connected. Asking comes with the next step: this version of the window cannot ask yet.",
  },
  noStorage: "This browser keeps nothing here, for example in a private window.",
  signedOut: { title: "You are signed out of InfoMapper", text: "Sign in in the main window, then try again." },
  locked: {
    title: (organization: string) => `${organization} is locked`,
    text: "Open one of its workspaces in the main window and enter the organization's password, then try again.",
  },
  key: {
    title: "Provider and key",
    provider: "Provider",
    anthropic: "Anthropic · Claude",
    openai: "OpenAI · Coming later",
    label: "API key",
    empty: "Enter a key.",
    unlike: "This does not look like an Anthropic key.",
    remember: "Remember on this device",
    remembered:
      "Otherwise the key is forgotten when you close or reload this window. A remembered key can be used by anyone who uses this browser profile. Signing out deletes it.",
    model: "Model",
    safer: "A safer key",
    advice: [
      "Make one only for InfoMapper, for one workspace of your Anthropic account.",
      "Give it an expiry date, and that workspace a spend limit, in the provider's console.",
      "The key stays in this browser. InfoMapper's server never gets it.",
    ],
    consent:
      "I understand that my questions and the parts of the model the agent reads are sent to Anthropic, under my account and at my cost, and that I may share this model with them.",
    already: "Working in another AI tool already?",
    remove: "Remove the key",
    cancel: "Cancel",
    connect: "Connect",
    save: "Save",
  },
} as const;
