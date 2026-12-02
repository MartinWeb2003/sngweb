export interface OrderPayload {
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
}

export interface OrderLine {
  label: string;
  price: number;
}

export type OrderResponse =
  | { ok: true; orderId: string; total: number; lines: OrderLine[]; emailed: boolean }
  | { ok: false; error: string; fields?: Partial<Record<keyof OrderPayload, string>> };

/** Payload of the "mp:preselect" window event (pricing cards and samples → order form). */
export interface PreselectDetail {
  video?: boolean;
  express?: boolean;
  occasion?: string;
  musicStyle?: string;
}
