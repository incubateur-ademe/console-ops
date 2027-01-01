"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVAL_MS = 60_000;

const isServerReachable = () =>
  fetch("/healthz", { cache: "no-store", redirect: "manual" }).then(
    ({ status }) => status < 500,
    () => false,
  );

// Refreshing could remove the button that opened a dialog, and the dialog with it.
const canRefresh = () => document.visibilityState === "visible" && !document.querySelector('[role="dialog"]');

export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    const refresh = async () => {
      if (!canRefresh()) return;
      // A failed refresh makes Next.js reload the document, which would replace the page with a browser error.
      if ((await isServerReachable()) && isMounted && canRefresh()) router.refresh();
    };
    const timer = setInterval(refresh, INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      isMounted = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
