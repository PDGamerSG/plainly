"use client";

import { useEffect } from "react";

/** Registers the service worker, then asks it to store the main pages for offline use. */
export function ServiceWorker() {
  useEffect(() => {
    // Not in development, where it would serve stale code, and not inside a partner's page.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || window.parent !== window) return;
    const start = async () => {
      await navigator.serviceWorker.register("/sw.js");
      const { active } = await navigator.serviceWorker.ready;
      if (sessionStorage.getItem("plainly.precached")) return;
      sessionStorage.setItem("plainly.precached", "1");
      active?.postMessage("plainly:precache");
    };
    // After load, so it never competes with the page itself.
    const run = () => void start().catch(() => {});
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    return () => window.removeEventListener("load", run);
  }, []);
  return null;
}
