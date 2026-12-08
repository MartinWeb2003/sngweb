"use client";

import { useEffect } from "react";
import { clearPending } from "@/lib/pending";

/** Paid: forget the "your order is waiting" reminder in this browser. */
export function ClearPending() {
  useEffect(() => clearPending(), []);
  return null;
}
