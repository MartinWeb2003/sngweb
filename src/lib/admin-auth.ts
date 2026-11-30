import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Admin login: one shared password (ADMIN_PASSWORD). A successful login sets an httpOnly cookie
 * "<expiry>.<hmac>" signed with ORDER_CONFIRM_SECRET + ADMIN_PASSWORD, so changing the password logs everyone out.
 */

export const ADMIN_COOKIE = "mp_admin";
const MAX_AGE_S = 30 * 24 * 3600;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const key = () => `${process.env.ORDER_CONFIRM_SECRET ?? ""}|${password()}`;

export const adminEnabled = () => password().length >= 8 && !!process.env.ORDER_CONFIRM_SECRET;

const sign = (exp: string) => createHmac("sha256", key()).update(`admin:${exp}`).digest("base64url");

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function checkPassword(input: string) {
  return adminEnabled() && safeEqual(createHash(input), createHash(password()));
}

// Hash both sides first so the comparison doesn't leak the password length.
const createHash = (v: string) => createHmac("sha256", "mp-admin-compare").update(v).digest("base64url");

export function newSessionCookie() {
  const exp = String(Date.now() + MAX_AGE_S * 1000);
  return {
    name: ADMIN_COOKIE,
    value: `${exp}.${sign(exp)}`,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      path: "/",
      maxAge: MAX_AGE_S,
    },
  };
}

export async function isAdmin() {
  if (!adminEnabled()) return false;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
  const [exp, sig] = raw.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(exp));
}
