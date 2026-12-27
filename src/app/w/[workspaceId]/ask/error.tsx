"use client";

// The chat's own error page (slice 70): «Try again» loads it in full, and so does the link, as on its «not found».

import { ErrorMessage, primaryButton } from "@/app/_components/error-message";
import { StartPageLink } from "./start-page-link";

export default function AskError() {
  return (
    <ErrorMessage testId="page-error" heading="Something went wrong." text="This page could not be shown.">
      <button type="button" className={primaryButton} onClick={() => window.location.reload()} data-testid="button-try-again">
        Try again
      </button>
      <StartPageLink />
    </ErrorMessage>
  );
}
