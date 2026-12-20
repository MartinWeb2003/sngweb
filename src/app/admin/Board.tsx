"use client";

import { cleanStory, packageLabel } from "@/config/packages";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Check,
  Copy,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Video,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { formatPrice } from "@/config/site";
import type { OrderRow } from "@/lib/db";
import { formatDateHr, isoDay } from "@/lib/order";
import { STATUSES, statusLabel, type OrderStatus } from "@/lib/status";

const COLUMN_STYLE: Record<OrderStatus, { bar: string; dot: string }> = {
  ceka_uplatu: { bar: "bg-amber", dot: "bg-amber" },
  placeno: { bar: "bg-emerald-500", dot: "bg-emerald-500" },
  u_izradi: { bar: "bg-coral", dot: "bg-coral" },
  isporuceno: { bar: "bg-ink", dot: "bg-ink" },
};

type Toast = { tone: "ok" | "error"; text: string } | null;

/** Kanban board of orders. Drag a card to another column (or use the status buttons in the detail panel). */
export function Board({ initial }: { initial: OrderRow[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initial);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<OrderStatus | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [now, setNow] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fresh server data (refresh / polling) replaces local state.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setOrders(initial);
  }

  // Relative times only after mount (server and browser clocks differ). Poll for new orders every minute.
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => {
      setNow(Date.now());
      router.refresh();
    }, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 800);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) =>
      [o.id, o.recipient_name, o.customer_name ?? "", o.customer_email, o.occasion ?? "", cleanStory(o.story)]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [orders, query]);

  const columns = useMemo(() => {
    const by = Object.fromEntries(STATUSES.map((s) => [s.id, [] as OrderRow[]])) as Record<OrderStatus, OrderRow[]>;
    for (const o of filtered) by[o.status]?.push(o);
    // Work columns: express first, then oldest first (first come, first served). Delivered: newest first.
    for (const s of ["ceka_uplatu", "placeno", "u_izradi"] as const)
      by[s].sort((a, b) => Number(b.express) - Number(a.express) || a.created_at.localeCompare(b.created_at));
    by.isporuceno.sort((a, b) => (b.delivered_at ?? "").localeCompare(a.delivered_at ?? ""));
    return by;
  }, [filtered]);

  const move = async (id: string, status: OrderStatus) => {
    const prev = orders.find((o) => o.id === id);
    if (!prev || prev.status === status) return;
    if (
      prev.status === "ceka_uplatu" &&
      !window.confirm(
        `#${prev.id} NIJE plaćena online (PayPal/Stripe je sami označe plaćenima).\nOznači je plaćenom samo ako si ${formatPrice(prev.total_eur)} sigurno primio drugim putem.\nKupac (${prev.customer_email}) dobiva potvrdu narudžbe.`,
      )
    )
      return;

    setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)));
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { order?: OrderRow; emailed?: boolean; error?: string };
      if (!res.ok || !data.order) throw new Error(data.error ?? "Spremanje nije uspjelo.");
      setOrders((list) => list.map((o) => (o.id === id ? data.order! : o)));
      const paidNow = prev.status === "ceka_uplatu";
      setToast({
        tone: "ok",
        text: `#${id} je sada: ${statusLabel(status)}.${
          paidNow ? (data.emailed ? " Kupac je dobio mail o uplati." : " Mail kupcu nije poslan.") : ""
        }`,
      });
    } catch (e) {
      setOrders((list) => list.map((o) => (o.id === id ? prev : o)));
      setToast({ tone: "error", text: e instanceof Error ? e.message : "Spremanje nije uspjelo." });
      if ((e as Error).message === "Nisi prijavljen.") router.refresh();
    }
  };

  const current = orders.find((o) => o.id === selected) ?? null;

  return (
    <div className="min-h-dvh bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <span className="font-display text-lg font-bold text-ink-soft">/ Narudžbe</span>
          <Link
            href="/admin/statistika"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink/30"
          >
            <BarChart3 className="size-4" /> Statistika
          </Link>
          <div className="ml-auto flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <label className="relative flex-1 sm:w-72 sm:flex-none">
              <span className="sr-only">Pretraži</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ime, e-mail, #PJ-…"
                className="min-h-11 w-full rounded-full border border-line bg-white pl-9 pr-4 text-sm outline-none focus:border-coral focus:ring-4 focus:ring-coral/15"
              />
            </label>
            <button
              type="button"
              onClick={refresh}
              aria-label="Osvježi"
              className="flex size-11 items-center justify-center rounded-full border border-line bg-white hover:border-ink/30"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <form method="post" action="/api/admin/logout">
              <button
                type="submit"
                aria-label="Odjava"
                className="flex size-11 items-center justify-center rounded-full border border-line bg-white hover:border-ink/30"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[96rem] px-4 py-6 sm:px-6">
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {STATUSES.map((col) => {
            const items = columns[col.id];
            const sum = items.reduce((s, o) => s + o.total_eur, 0);
            return (
              <section
                key={col.id}
                aria-label={col.label}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(col.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(null);
                  const id = e.dataTransfer.getData("text/plain");
                  if (id) void move(id, col.id);
                }}
                className={`flex w-[85vw] shrink-0 snap-start flex-col rounded-3xl border bg-cream-2/60 transition sm:w-80 lg:w-auto ${
                  dragOver === col.id ? "border-coral bg-coral/5" : "border-line"
                }`}
              >
                <div className={`h-1.5 rounded-t-3xl ${COLUMN_STYLE[col.id].bar}`} />
                <div className="px-4 pb-2 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold">{col.label}</h2>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold tabular-nums">{items.length}</span>
                  </div>
                  <p className="text-xs text-ink-soft">
                    {col.hint}
                    {items.length > 0 && ` · ${formatPrice(sum)}`}
                  </p>
                </div>
                <ul className="flex min-h-40 flex-1 flex-col gap-2.5 p-3 pt-1">
                  {items.map((o) => (
                    <Card key={o.id} order={o} now={now} onOpen={() => setSelected(o.id)} />
                  ))}
                  {items.length === 0 && (
                    <li className="flex flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-line p-6 text-center text-sm text-ink-soft">
                      Prazno
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      </main>

      {current && <Detail order={current} now={now} onClose={() => setSelected(null)} onMove={(s) => void move(current.id, s)} />}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 w-[min(92vw,30rem)] -translate-x-1/2 animate-rise rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${
            toast.tone === "ok" ? "bg-ink text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── card ───────────────────────── */

function ago(iso: string, now: number | null) {
  if (!now) return "";
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "upravo";
  if (m < 60) return `prije ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `prije ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "jučer" : `prije ${d} dana`;
}

/** Event date today or tomorrow (and not yet delivered) = urgent. */
const urgent = (o: OrderRow) =>
  o.status !== "isporuceno" && !!o.event_date && o.event_date <= isoDay(1);

function Card({ order: o, now, onOpen }: { order: OrderRow; now: number | null; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", o.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onClick={onOpen}
        className={`group w-full cursor-grab rounded-2xl border bg-white p-3 text-left shadow-[0_2px_0_rgba(27,21,18,0.04)] transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${
          o.express ? "border-coral/60" : "border-line"
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
          <span className="font-mono font-semibold text-ink">#{o.id}</span>
          <span suppressHydrationWarning>{ago(o.created_at, now)}</span>
        </div>
        <p className="mt-1.5 truncate font-display text-base font-bold">{o.recipient_name}</p>
        <p className="truncate text-sm text-ink-soft">{o.occasion || cleanStory(o.story)}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-cream-2 px-2 py-0.5 text-xs font-bold tabular-nums">{formatPrice(o.total_eur)}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-cream-2 px-2 py-0.5 text-xs font-semibold">
            {o.video && <Video className="size-3" />} {packageLabel(o)}
          </span>
          {o.express && (
            <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2 py-0.5 text-xs font-bold text-white">
              <Zap className="size-3" /> Hitno
            </span>
          )}
          {o.event_date && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                urgent(o) ? "bg-red-100 text-red-700" : "bg-cream-2"
              }`}
            >
              <CalendarDays className="size-3" /> {formatDateHr(o.event_date)}
            </span>
          )}
        </div>
        <p className="mt-2 truncate text-xs text-ink-soft">{o.customer_name ? `${o.customer_name} · ${o.customer_email}` : o.customer_email}</p>
      </button>
    </li>
  );
}

/* ───────────────────────── detail panel ───────────────────────── */

function Detail({
  order: o,
  now,
  onClose,
  onMove,
}: {
  order: OrderRow;
  now: number | null;
  onClose: () => void;
  onMove: (s: OrderStatus) => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(o.customer_email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const fmt = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleString("hr-HR", { timeZone: "Europe/Zagreb", dateStyle: "short", timeStyle: "short" }) : null;

  const rows: [string, string | null | undefined][] = [
    ["Iznos", formatPrice(o.total_eur)],
    ["Paket", `${packageLabel(o)}${o.express ? " (hitno, isti dan)" : ""}`],
    ["Prigoda", o.occasion],
    ["Stil", o.music_style],
    ["Datum proslave", o.event_date ? formatDateHr(o.event_date) : null],
    ["Kupac", o.customer_name],
    ["Mobitel", o.customer_phone],
    ["Oglas", [o.utm_source, o.utm_medium, o.utm_campaign, o.utm_content].filter(Boolean).join(" / ") || null],
    ["Stranica", o.landing_page],
    ["Naručeno", now ? fmt(o.created_at) : null],
    ["Plaćeno", now ? fmt(o.paid_at) : null],
    ["U izradi od", now ? fmt(o.started_at) : null],
    ["Isporučeno", now ? fmt(o.delivered_at) : null],
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Narudžba #${o.id}`}>
      <button type="button" aria-label="Zatvori" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <aside className="relative flex h-full w-full max-w-md animate-rise flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-4">
          <div>
            <p className="font-mono text-sm font-semibold text-ink-soft">#{o.id}</p>
            <h2 className="font-display text-xl font-extrabold">{o.recipient_name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Zatvori" className="flex size-11 items-center justify-center rounded-full hover:bg-cream">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div>
            <p className="mb-2 text-sm font-semibold">Status</p>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map((s) => {
                const on = o.status === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onMove(s.id)}
                    aria-pressed={on}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition ${
                      on ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30"
                    }`}
                  >
                    <span className={`size-2.5 shrink-0 rounded-full ${COLUMN_STYLE[s.id].dot}`} />
                    {s.label}
                    {on && <Check className="ml-auto size-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Priča</p>
            <p className="whitespace-pre-wrap rounded-2xl bg-cream p-4 text-sm leading-relaxed">{cleanStory(o.story)}</p>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
          </dl>

          <div className="space-y-2">
            <a
              href={`mailto:${o.customer_email}?subject=${encodeURIComponent(`Tvoja pjesma za ${o.recipient_name} (#${o.id})`)}`}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-coral font-semibold text-white hover:bg-coral-dark"
            >
              <Mail className="size-5" /> Piši kupcu
            </a>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copyEmail}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold hover:border-ink/30"
              >
                {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                {copied ? "Kopirano" : o.customer_email}
              </button>
              {o.customer_phone && (
                <a
                  href={`tel:${o.customer_phone.replace(/\s/g, "")}`}
                  aria-label="Nazovi"
                  className="flex size-11 items-center justify-center rounded-full border border-line hover:border-ink/30"
                >
                  <Phone className="size-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
