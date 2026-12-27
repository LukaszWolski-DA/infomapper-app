import { quietLink } from "@/app/_components/error-message";

/** The way to the start page by a full load: a plain `<a>`, never `next/link`, which keeps this page's policy. */
export function StartPageLink() {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load is the point (Q1 of slice 70)
    <a href="/" className={quietLink} data-testid="link-start-page">
      Go to the start page
    </a>
  );
}
