import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/Logo";
import { formatPrice } from "@/config/site";
import { isAdmin } from "@/lib/admin-auth";
import { analyticsEnabled, listEvents, type StoredEvent } from "@/lib/analytics-server";

export const metadata: Metadata = {
  title: "Statistika",
  robots: { index: false, follow: false },
};

const RANGES = [1, 7, 30, 90] as const;
const TZ = "Europe/Zagreb";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const dayLabel = (k: string) => {
  const [, m, d] = k.split("-");
  return `${Number(d)}.${Number(m)}.`;
};

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 1000) / 10} %` : "–");

function countBy<T>(items: T[], key: (t: T) => string | null | undefined) {
  const m = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

const distinct = (rows: StoredEvent[]) => new Set(rows.map((r) => r.visitor).filter(Boolean)).size;

export default async function StatsPage({ searchParams }: PageProps<"/admin/statistika">) {
  if (!(await isAdmin())) redirect("/admin");
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r) === sp.dana) ?? 30;

  if (!analyticsEnabled()) return <Notice>Baza nije spojena (SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY).</Notice>;

  // "Danas" starts at midnight in Zagreb; longer ranges add the days before.
  const [y, m, d] = dayKey(new Date()).split("-").map(Number);
  const offsetH = Number(new Date().toLocaleString("en-US", { timeZone: TZ, timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)/)?.[1] ?? 0);
  const since = new Date(Date.UTC(y, m - 1, d) - offsetH * 3_600_000 - (days - 1) * 86_400_000);

  const res = await listEvents(since);
  if (!res.ok) {
    return (
      <Notice>
        Ako još nisi, pokreni <code>supabase/006_analytics.sql</code> u Supabase SQL Editoru. Greška: {res.error}
      </Notice>
    );
  }
  const rows = res.rows;
  const views = rows.filter((r) => r.name === "pageview");
  const entries = views.filter((r) => r.entry);
  const visitors = distinct(views);
  const formView = distinct(rows.filter((r) => r.name === "form_view"));
  const formStart = distinct(rows.filter((r) => r.name === "form_start"));
  const orders = rows.filter((r) => r.name === "order");
  const paid = rows.filter((r) => r.name === "paid");
  const revenue = paid.reduce((s, r) => s + (Number(r.props?.iznos) || 0), 0);

  // Per day (Zagreb time)
  const dayKeys: string[] = [];
  for (let i = 0; i < days; i++) dayKeys.push(dayKey(new Date(since.getTime() + 12 * 3_600_000 + i * 86_400_000)));
  const perDay = dayKeys.map((k) => {
    const inDay = (r: StoredEvent) => dayKey(new Date(r.at)) === k;
    return {
      k,
      visitors: distinct(views.filter(inDay)),
      orders: orders.filter(inDay).length,
      paid: paid.filter(inDay).length,
    };
  });
  const maxDay = Math.max(1, ...perDay.map((d) => d.visitors));

  const funnel = [
    { label: "Posjetitelji", n: visitors },
    { label: "Došli do obrasca", n: formView },
    { label: "Počeli ispunjavati", n: formStart },
    { label: "Naručili (otvorili plaćanje)", n: orders.length },
    { label: "Platili", n: paid.length },
  ];

  // The free preview flow, from opening the preview page to paying for it.
  const ev = (n: string) => rows.filter((r) => r.name === n);
  const fromPreview = (r: StoredEvent) => r.props?.tok === "preview";
  const previewFunnel = [
    { label: "Otvorili pregled", n: distinct(ev("preview_view")) },
    { label: "Pustili pjesmu", n: distinct(ev("preview_play")) },
    { label: "Odslušali do kraja", n: distinct(ev("preview_end")) },
    { label: "Kliknuli „Uzmi…”", n: distinct(ev("preview_buy")) },
    { label: "Otvorili plaćanje", n: distinct(ev("checkout_open").filter(fromPreview)) },
    { label: "Platili", n: ev("paid").filter(fromPreview).length },
  ];
  const WHY: Record<string, string> = { glas: "Glas ili glazba", tekst: "Tekst", cijena: "Cijena", gledam: "Samo gledam" };
  const appOf = (r: StoredEvent) => String(r.props?.app ?? "nepoznato");

  return (
    <div className="min-h-dvh bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <span className="font-display text-lg font-bold text-ink-soft">/ Statistika</span>
          <Link
            href="/admin"
            className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink/30"
          >
            <ArrowLeft className="size-4" /> Narudžbe
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav className="flex flex-wrap gap-2" aria-label="Razdoblje">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/statistika?dana=${r}`}
              className={`min-h-10 rounded-full border px-4 py-2 text-sm font-semibold ${r === days ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30"}`}
            >
              {r === 1 ? "Danas" : `${r} dana`}
            </Link>
          ))}
        </nav>

        <section className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Posjetitelji" value={visitors} />
          <Stat label="Posjeti" value={entries.length} />
          <Stat label="Pregledi stranica" value={views.length} />
          <Stat label="Plaćene narudžbe" value={paid.length} />
          <Stat label="Prihod" value={formatPrice(revenue)} />
        </section>

        <Funnel title="Put do kupnje" steps={funnel} />

        <Funnel title="Besplatni pregled → plaćanje" steps={previewFunnel}>
          <p className="mt-4 text-sm text-ink-soft">
            Vratili se s plaćanja bez kupnje: <b className="text-ink">{distinct(ev("checkout_back"))}</b> · Otvorili pregled u pregledniku iz
            Facebooka/Instagrama: <b className="text-ink">{ev("preview_inapp").length}</b>
          </p>
        </Funnel>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Table title="Pregled otvoren u" rows={countBy(ev("preview_view"), appOf)} />
          <Table title="Plaćanje otvoreno u" rows={countBy(ev("checkout_open").filter(fromPreview), appOf)} />
          <Table title="Što ih koči (nakon preslušanog pregleda)" rows={countBy(ev("preview_why"), (r) => WHY[String(r.props?.odgovor)])} />
          <Table title="Koju verziju uzimaju" rows={countBy(ev("preview_buy"), (r) => (r.props?.verzija ? `Verzija ${r.props.verzija}` : null))} />
          <Table
            title="Poklon stranica"
            rows={(
              [
                ["Poslali link", ev("gift_share").length],
                ["Otvorena", ev("gift_view").length],
                ["Puštena pjesma", ev("gift_play").length],
              ] as [string, number][]
            ).filter((r) => r[1])}
          />
        </div>

        {days > 1 && (
          <section className="mt-5 rounded-3xl border border-line bg-white p-5">
            <h2 className="font-display text-lg font-bold">Posjetitelji po danu</h2>
            <div className="mt-4 flex h-44 items-end gap-[2px]">
              {perDay.map((d) => (
                <div
                  key={d.k}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={`${dayLabel(d.k)}: ${d.visitors} posjetitelja, ${d.orders} narudžbi, ${d.paid} plaćeno`}
                >
                  <div className={`rounded-t ${d.paid ? "bg-coral" : "bg-ink/70"}`} style={{ height: `${(d.visitors / maxDay) * 100}%`, minHeight: d.visitors ? 2 : 0 }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-ink-soft">
              <span>{dayLabel(perDay[0].k)}</span>
              <span>Koraljni stupac = dan s plaćenom narudžbom</span>
              <span>{dayLabel(perDay[perDay.length - 1].k)}</span>
            </div>
          </section>
        )}

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Table title="Izvori posjeta" rows={countBy(entries, (r) => r.source)} />
          <Table title="Kampanje (utm_campaign)" rows={countBy(entries, (r) => r.campaign)} />
          <Table title="Stranice" rows={countBy(views, (r) => r.path)} />
          <Table title="Odabrani paketi" rows={countBy(rows.filter((r) => r.name === "package_pick"), (r) => String(r.props?.paket ?? ""))} />
          <Table title="Uređaji" rows={countBy(entries, (r) => r.device)} />
          <Table title="Države" rows={countBy(entries, (r) => r.country)} />
        </div>

        <p className="mt-6 text-xs leading-relaxed text-ink-soft">
          Bez kolačića: broji sve posjete, ne samo one koji su prihvatili kolačiće. Posjetitelj je prepoznat najviše jedan dan
          (isti čovjek sutra je novi posjetitelj). Posjet = ulazak na stranicu. Botovi se ne broje.
        </p>
      </main>
    </div>
  );
}

function Funnel({ title, steps, children }: { title: string; steps: { label: string; n: number }[]; children?: React.ReactNode }) {
  const top = steps[0]?.n ?? 0;
  return (
    <section className="mt-5 rounded-3xl border border-line bg-white p-5">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <ol className="mt-4 space-y-3">
        {steps.map((f, i) => (
          <li key={f.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">{f.label}</span>
              <span className="tabular-nums text-ink-soft">
                <b className="text-ink">{f.n}</b>
                {i > 0 && <> · {pct(f.n, steps[i - 1].n)} od prethodnog</>}
              </span>
            </div>
            <div className="mt-1 h-3 rounded-full bg-cream-2">
              <div className="h-3 rounded-full bg-coral" style={{ width: `${top ? Math.max(f.n ? 1 : 0, (f.n / top) * 100) : 0}%` }} />
            </div>
          </li>
        ))}
      </ol>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="rounded-3xl border border-line bg-white p-5">
      <h2 className="font-display text-base font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">Još nema podataka.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.slice(0, 10).map(([k, n]) => (
            <li key={k} className="relative overflow-hidden rounded-lg">
              <div className="absolute inset-y-0 left-0 bg-amber-soft" style={{ width: `${(n / max) * 100}%` }} />
              <div className="relative flex justify-between gap-3 px-2 py-1 text-sm">
                <span className="truncate">{k}</span>
                <span className="font-semibold tabular-nums">{n}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-10">
      <Logo />
      <div className="mt-8 flex gap-3 rounded-3xl border border-line bg-white p-6">
        <TriangleAlert className="size-6 shrink-0 text-coral" />
        <div>
          <h1 className="font-display text-lg font-extrabold">Statistika još ne radi</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft [&_code]:rounded [&_code]:bg-cream-2 [&_code]:px-1">{children}</p>
        </div>
      </div>
    </main>
  );
}
