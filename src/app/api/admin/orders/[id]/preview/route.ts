import { isAdmin } from "@/lib/admin-auth";
import { dbEnabled, getOrder, savePreview, uploadPreview } from "@/lib/db";
import { cancelMails } from "@/lib/mail";
import { sendPreviewMails } from "@/lib/preview-mail";
import { confirmEnabled } from "@/lib/sign";

/** Vercel functions take request bodies up to ~4.5 MB; a 60 s MP3 is about 1 MB. */
const MAX_BYTES = 4 * 1024 * 1024;
const EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const err = (error: string, status: number) => Response.json({ error }, { status });

/**
 * "Pošalji pregled" from the admin board: POST multipart with either `file` (uploaded to Supabase Storage)
 * or `url` (any https link). E-mails the customer the /pregled page and schedules two follow-ups.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return err("Nisi prijavljen.", 401);
  if (!dbEnabled()) return err("Baza nije spojena.", 503);
  if (!confirmEnabled()) return err("ORDER_CONFIRM_SECRET nije postavljen, link za plaćanje se ne može potpisati.", 503);

  const { id } = await params;
  const row = await getOrder(id);
  if (!row) return err("Narudžba ne postoji.", 404);
  if (row.status !== "ceka_uplatu") return err("Narudžba je već plaćena, pregled više ne treba.", 409);

  const form = await req.formData().catch(() => null);
  if (!form) return err("Neispravan zahtjev.", 400);

  let previewUrl = "";
  const file = form.get("file");
  if (file instanceof Blob && file.size > 0) {
    if (file.size > MAX_BYTES) return err("Datoteka je veća od 4 MB. Skrati pregled ili zalijepi link.", 413);
    const ext = EXT[file.type] ?? (file instanceof File ? file.name.split(".").pop()?.toLowerCase() : "") ?? "";
    if (!ext || !Object.values(EXT).includes(ext)) return err("Pošalji MP3, M4A, WAV ili MP4.", 415);
    const up = await uploadPreview(row.id, file, ext);
    if (typeof up !== "string") return err(up.error, 502);
    previewUrl = up;
  } else {
    const raw = String(form.get("url") ?? "").trim();
    try {
      const u = new URL(raw);
      if (u.protocol !== "https:") throw new Error();
      previewUrl = u.toString();
    } catch {
      return err("Dodaj datoteku ili zalijepi https link na pregled.", 400);
    }
  }

  const { emailed, ids, pageUrl } = await sendPreviewMails(row, previewUrl);
  if (!emailed && process.env.RESEND_API_KEY) {
    await cancelMails(ids);
    return err("Mail kupcu nije poslan. Pokušaj ponovno.", 502);
  }
  const stored = await savePreview(row.id, previewUrl, ids);
  // Follow-ups we can't find again would reach people after they paid.
  if (!stored && ids.length) await cancelMails(ids);

  const order = (await getOrder(row.id)) ?? row;
  return Response.json({ order, emailed, stored, pageUrl });
}
