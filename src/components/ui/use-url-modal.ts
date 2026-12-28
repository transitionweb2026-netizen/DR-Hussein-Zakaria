"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";

/** Opens a list item in a modal while putting that item's real, standalone
 * detail-page URL in the address bar (native history.pushState, which the
 * App Router syncs into usePathname). Back closes it and restores the
 * listing URL, Forward reopens it, and a direct load / refresh / shared
 * link of the same URL renders the full standalone page from the server.
 *
 * `items` are matched to the current pathname via `urlOf`, so the hook can
 * also reopen the right item when history lands back on a pushed entry. */
export function useUrlModal<T>(items: T[], urlOf: (item: T) => string) {
  const [active, setActive] = useState<T | null>(null);
  const pushedRef = useRef(false);
  const listingUrlRef = useRef<string | null>(null);
  const itemsRef = useRef(items);
  const urlOfRef = useRef(urlOf);

  useEffect(() => {
    itemsRef.current = items;
    urlOfRef.current = urlOf;
  });

  const findByPath = (path: string) =>
    itemsRef.current.find((item) => urlOfRef.current(item) === decodeURI(path)) ?? null;

  useEffect(() => {
    const onPopState = () => {
      const match = findByPath(window.location.pathname);
      pushedRef.current = Boolean(match);
      setActive(match);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  /** Click handler for the card's <a href>: only an unmodified primary
   * click is intercepted; ctrl/cmd/shift/middle-click and target=_blank
   * keep their normal browser behaviour (new tab / window). */
  const onCardClick = useCallback((event: MouseEvent<HTMLAnchorElement>, item: T) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.currentTarget.target === "_blank"
    ) {
      return;
    }
    event.preventDefault();
    const url = urlOfRef.current(item);
    if (window.location.pathname !== url) {
      listingUrlRef.current = window.location.pathname + window.location.search;
      window.history.pushState(null, "", url);
      pushedRef.current = true;
    }
    setActive(item);
  }, []);

  const close = useCallback(() => {
    if (pushedRef.current) {
      // popstate (above) clears `active` once the browser is back on the listing URL.
      window.history.back();
      return;
    }
    setActive(null);
    if (listingUrlRef.current && window.location.pathname !== listingUrlRef.current) {
      window.history.replaceState(null, "", listingUrlRef.current);
    }
  }, []);

  return { active, onCardClick, close };
}
