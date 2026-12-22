"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { inAppOf } from "@/lib/inapp";

/**
 * Counts preview page opens in our own statistics (no personal data), noting the in-app browser, and a return
 * from checkout without paying (Stripe's "back" link adds ?nazad=1).
 */
export function PreviewSeen() {
  useEffect(() => {
    const app = inAppOf(navigator.userAgent) ?? "preglednik";
    const back = new URLSearchParams(location.search).get("nazad") === "1";
    track(back ? "checkout_back" : "preview_view", { app });
  }, []);
  return null;
}
