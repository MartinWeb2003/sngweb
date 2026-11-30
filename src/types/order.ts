export type SampleCategory = "rodendani" | "ljubav" | "pozivnice" | "jinglovi";

export interface SampleItem {
  id: string;
  title: string;
  /** Short line under the title (occasion / style). */
  subtitle: string;
  category: SampleCategory;
  /** "video" renders a 9:16 phone frame, "audio" renders a waveform player. */
  type: "video" | "audio";
  /** Path under /public, e.g. "/samples/rodendan-ivan.mp4". */
  src: string;
  /** Lightweight WebP poster shown before playback (video samples). */
  poster?: string;
  /** Duration label, e.g. "0:34". */
  duration: string;
  /** A few lines of the lyrics, shown on the card. */
  lyrics: string[];
  /** Pre-selects these values in the order form ("Naruči sličan stil"). */
  preset: { occasion: string; musicStyle: string; video: boolean };
}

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
