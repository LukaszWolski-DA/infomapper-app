// What the chat's window starts with (slice 70, step 2), read on the server: nobody signed in, an organization this session
// has not unlocked, or the workspace with what the person may do about its agent access.

import type { Uuid } from "../ids";

export type AskStart =
  | { readonly at: "signed-out" }
  | { readonly at: "locked"; readonly organization: string }
  | {
      readonly at: "open";
      /** Whom the window is opened for: every tool call names them, so nobody else reads with it. */
      readonly person: Uuid;
      readonly workspace: { readonly id: Uuid; readonly name: string };
      /** Agent access is on, or it is the help's example. */
      readonly on: boolean;
      /** The person may turn it on, were the workspace not archived. */
      readonly manages: boolean;
      readonly archived: boolean;
    };
