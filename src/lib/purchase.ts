import "server-only";
import { packageOfRow } from "@/config/packages";
import { occasionCategory, siteConfig } from "@/config/site";
import type { OrderRow } from "./db";
import { capiEnabled, sendCapiEvent } from "./meta-capi";
import { orderEventId } from "./order";
import { isTestOrder } from "./test-order";

/**
 * Server-side "Purchase" for Meta, sent when the owner marks an order paid ("Potvrdi uplatu" in the order
 * e-mail, or moving the card out of "Čeka uplatu" on /admin). revolut.me links cannot redirect back to the
 * site, so the browser never sees the payment; this is the only reliable Purchase signal.
 * Only for customers who accepted cookies when ordering. The event_id is fixed per order, so a repeated
 * click (or moving the card back and forth) is deduplicated by Meta.
 */
export async function sendPurchaseEvent(row: OrderRow): Promise<boolean> {
  if (!capiEnabled() || !row.tracking_consent || isTestOrder(row)) return false;
  return sendCapiEvent({
    name: "Purchase",
    eventId: orderEventId("purchase", row.id),
    sourceUrl: row.source_url || siteConfig.siteUrl,
    ctx: {
      ip: row.client_ip ?? undefined,
      ua: row.client_ua ?? undefined,
      fbp: row.meta_fbp ?? undefined,
      fbc: row.meta_fbc ?? undefined,
    },
    email: row.customer_email,
    phone: row.customer_phone,
    customData: {
      currency: "EUR",
      value: row.total_eur,
      order_id: row.id,
      content_type: "product",
      content_ids: [packageOfRow(row)?.id ?? (row.video ? "pjesma-video" : "pjesma")],
      content_category: occasionCategory(row.occasion),
      num_items: 1,
    },
  });
}
