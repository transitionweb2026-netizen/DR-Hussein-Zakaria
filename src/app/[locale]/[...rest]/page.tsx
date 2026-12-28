import { notFound } from "next/navigation";

/** Any unknown path under /en or /ar renders the localized not-found page
 * (inside the site's own layout, with a real 404 status) instead of
 * Next's bare default one. */
export default function CatchAllPage() {
  notFound();
}
