import { getActiveNavItems } from "./global-settings";
import { pickLocale } from "@/lib/i18n-content";

/** Breadcrumb labels reuse the CMS navigation labels (Home, Services,
 * Articles...) so detail pages add no new copy. */
export async function getNavLabel(href: string, locale: string, fallback: string) {
  const items = await getActiveNavItems();
  const item = items.find((i) => i.href === href);
  return pickLocale(item?.label, locale, fallback);
}
