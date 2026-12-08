/**
 * The last order this browser placed and has not paid yet, so a visitor who left for the payment page
 * (or closed the tab) can come back and pay with one tap. Lives in localStorage only. Client-only.
 */
export interface PendingOrder {
  orderId: string;
  total: number;
  /** Lasting pay link from the server (Stripe via /plati, or revolut.me). */
  payLink?: string;
  /** ms since epoch */
  at: number;
}

const KEY = "mp_pending_order";
/** After this long we stop reminding. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function savePending(p: Omit<PendingOrder, "at">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...p, at: Date.now() }));
  } catch {
    /* storage blocked (private mode): the confirmation screen still has the pay button */
  }
}

export function readPending(): PendingOrder | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as PendingOrder | null;
    if (!p?.orderId || typeof p.total !== "number" || Date.now() - p.at > MAX_AGE_MS) return null;
    return p;
  } catch {
    return null;
  }
}

export function clearPending() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
