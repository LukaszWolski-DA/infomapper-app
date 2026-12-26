"use client";

import { Button } from "@/ui/components/button";
import { signOutHere } from "./sign-out";

/** «Sign out» on the page of a person without a workspace (slice 70: it deletes the chat's key first, as the menus do). */
export function SignOutButton({ personId }: { personId: string }) {
  return (
    <Button data-testid="button-sign-out" className="px-3" onClick={() => void signOutHere(personId)}>
      Sign out
    </Button>
  );
}
