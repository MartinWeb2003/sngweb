import type { Metadata } from "next";
import { Lock, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/Logo";
import { adminEnabled, isAdmin } from "@/lib/admin-auth";
import { dbEnabled, listOrders } from "@/lib/db";
import { Board } from "./Board";

export const metadata: Metadata = {
  title: "Narudžbe",
  robots: { index: false, follow: false },
};

const loginErrors: Record<string, string> = {
  lozinka: "Kriva lozinka.",
  previse: "Previše pokušaja. Pričekaj 15 minuta.",
};

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!adminEnabled()) {
    return (
      <Notice title="Admin nije postavljen">
        U <code>.env.local</code> (i u Vercelu) postavi <code>ADMIN_PASSWORD</code> (barem 8 znakova) i{" "}
        <code>ORDER_CONFIRM_SECRET</code>, pa ponovno pokreni stranicu.
      </Notice>
    );
  }

  if (!(await isAdmin())) {
    const sp = await searchParams;
    const err = typeof sp.greska === "string" ? loginErrors[sp.greska] : undefined;
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
        <Logo />
        <form method="post" action="/api/admin/login" className="mt-8 rounded-3xl border border-line bg-white p-6">
          <h1 className="flex items-center gap-2 font-display text-xl font-extrabold">
            <Lock className="size-5 text-coral" /> Narudžbe
          </h1>
          <label htmlFor="password" className="mt-5 block text-sm font-semibold">
            Lozinka
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            className="mt-2 block min-h-12 w-full rounded-xl border border-line bg-cream/40 px-4 outline-none focus:border-coral focus:ring-4 focus:ring-coral/15"
          />
          {err && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-600">
              {err}
            </p>
          )}
          <button type="submit" className="mt-5 min-h-12 w-full rounded-full bg-coral font-semibold text-white hover:bg-coral-dark">
            Prijava
          </button>
        </form>
      </main>
    );
  }

  if (!dbEnabled()) {
    return <Notice title="Baza nije spojena">Postavi SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY.</Notice>;
  }

  const res = await listOrders();
  if (!res.ok) {
    return (
      <Notice title="Ne mogu učitati narudžbe">
        Ako još nisi, pokreni <code>supabase/002_admin_board.sql</code> u Supabase SQL Editoru. Greška: {res.error.slice(0, 200)}
      </Notice>
    );
  }

  return <Board initial={res.rows} />;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-10">
      <Logo />
      <div className="mt-8 flex gap-3 rounded-3xl border border-line bg-white p-6">
        <TriangleAlert className="size-6 shrink-0 text-coral" />
        <div>
          <h1 className="font-display text-lg font-extrabold">{title}</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft [&_code]:rounded [&_code]:bg-cream-2 [&_code]:px-1">{children}</p>
        </div>
      </div>
    </main>
  );
}
