"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

/** Counts preview page opens in our own statistics (no personal data). */
export function PreviewSeen() {
  useEffect(() => track("preview_view"), []);
  return null;
}
