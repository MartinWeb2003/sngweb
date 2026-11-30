import { cookies } from "next/headers";
import { checkPassword, newSessionCookie } from "@/lib/admin-auth";

/** Small in-memory brake on password guessing: 10 attempts per 15 minutes per IP. */
const attempts = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < 15 * 60_000);
  const back = (q: string) => Response.redirect(new URL(`/admin${q}`, req.url), 303);
  if (recent.length >= 10) return back("?greska=previse");

  const form = await req.formData();
  if (!checkPassword(String(form.get("password") ?? ""))) {
    attempts.set(ip, [...recent, now]);
    return back("?greska=lozinka");
  }

  attempts.delete(ip);
  const c = newSessionCookie();
  (await cookies()).set(c.name, c.value, c.options);
  return back("");
}
