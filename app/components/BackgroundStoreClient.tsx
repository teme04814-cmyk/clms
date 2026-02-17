"use client";

import { useEffect } from "react";

export default function BackgroundStoreClient() {
  useEffect(() => {
    function handleClick(ev: MouseEvent) {
      const target = ev.target as HTMLElement | null;
      if (!target) return;

      // find nearest anchor
      const anchor = target.closest("a") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // Only store for same-origin internal navigations
      try {
        const url = new URL(href, location.href);
        if (url.origin !== location.origin) return;
      } catch {
        return;
      }

      // capture current computed background color of body
      const bg = getComputedStyle(document.body).backgroundColor || "transparent";
      try {
        sessionStorage.setItem("app:prev-bg", bg);
      } catch {
        // ignore storage errors
      }
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
