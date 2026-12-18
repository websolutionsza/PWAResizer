"use client";

import { useEffect } from "react";

/** Registers the offline service worker after the app has loaded. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline support is best-effort; ignore registration failures.
      });
    }
  }, []);
  return null;
}
