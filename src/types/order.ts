import type { PackageId } from "@/config/packages";

export interface OrderPayload {
  package: PackageId;
  /** Derived from the package on the server (fulfilment flags for admin and e-mails). */
  video: boolean;
  express: boolean;
  occasion: string;
  recipientName: string;
  musicStyle: string;
  storyDetails: string;
  eventDate?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  /** Honeypot: real visitors never fill this in. */
  website?: string;
  /** Which ad / link brought the customer (utm_* and fbclid), saved with the order. */
  attribution?: Attribution;
  /** Meta click id cookie value (or one built from fbclid), only sent when the visitor accepted cookies. */
  fbc?: string;
}

export interface Attribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  fbclid?: string;
  /** ms timestamp of the ad click, used to build Meta's fbc value. */
  fbclidAt?: number;
  /** First page of the visit, e.g. "/?prigoda=bozic". */
  landing?: string;
}

export interface OrderLine {
  label: string;
  price: number;
  /** Regular price when the line is discounted (shown struck through). */
  was?: number;
}

export type OrderResponse =
  | {
      ok: true;
      orderId: string;
      total: number;
      lines: OrderLine[];
      emailed: boolean;
      /** Where to send the buyer right now (Stripe, PayPal or revolut.me). */
      payUrl?: string;
      /** Lasting pay link for later (the "čeka uplatu" bar). */
      payLink?: string;
      provider?: "stripe" | "paypal" | "revolut";
      /** Secret test order: the browser skips the Meta events. */
      test?: boolean;
      /** Preview order: nothing to pay now, the preview comes by e-mail. */
      preview?: boolean;
      /** Automatic preview: the /pregled page that shows progress and then plays it. */
      previewPage?: string;
    }
  | { ok: false; error: string; fields?: Partial<Record<keyof OrderPayload, string>> };

/** Payload of the "mp:preselect" window event (pricing cards and samples → order form). */
export interface PreselectDetail {
  package?: PackageId;
  /** Legacy: true picks the "Pjesma + video" package. */
  video?: boolean;
  express?: boolean;
  occasion?: string;
  musicStyle?: string;
  /** Order wizard: pre-picked "Za koga" chip (config/questions.ts RECIPIENTS). */
  who?: string;
}
