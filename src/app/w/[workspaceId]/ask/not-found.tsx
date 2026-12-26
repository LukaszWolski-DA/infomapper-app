import { ErrorMessage } from "@/app/_components/error-message";
import { StartPageLink } from "./start-page-link";

// The chat's own «not found» (slice 70): its link loads the start page in full. The app's own page has a Next.js link, which
// would open the whole app in a document that may reach the AI provider.

export default function NotFound() {
  return (
    <ErrorMessage testId="page-not-found" heading="This page does not exist." text="The link may be out of date, or what it pointed to was deleted.">
      <StartPageLink />
    </ErrorMessage>
  );
}
