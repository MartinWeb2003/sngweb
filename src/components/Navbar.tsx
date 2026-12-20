"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { showPrices, siteConfig } from "@/config/site";
import { FromPrice } from "./Price";
import { Logo } from "./Logo";

const links = [
  { href: "/#ponuda", label: "Ponuda" },
  ...(showPrices() ? [{ href: "/#cijene", label: "Cijene" }] : []),
  { href: "/#kako-radi", label: "Kako radi" },
];

function CtaLabel() {
  return showPrices() ? <span>Naruči pjesmu, od <FromPrice /></span> : <span>Poslušaj besplatno</span>;
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background,box-shadow] ${
        scrolled || open ? "bg-cream/90 shadow-[0_1px_0_var(--color-line)] backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Glavna navigacija">
        <Link href="/" className="rounded-lg" aria-label={`${siteConfig.brandName}, početna`} onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-4 py-2 text-sm font-medium text-ink-soft hover:bg-cream-2 hover:text-ink">
              {l.label}
            </Link>
          ))}
          <Link
            href="/#narudzba"
            className="ml-3 inline-flex min-h-11 items-center rounded-full bg-coral px-5 text-sm font-semibold text-white shadow-sm hover:bg-coral-dark"
          >
            <CtaLabel />
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-full hover:bg-cream-2 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Zatvori izbornik" : "Otvori izbornik"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="h-[calc(100dvh-4rem)] border-t border-line bg-cream px-4 pb-8 pt-4 md:hidden">
          <ul className="flex flex-col gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center rounded-xl px-3 font-display text-lg font-semibold hover:bg-cream-2"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/#narudzba"
            onClick={() => setOpen(false)}
            className="mt-6 flex min-h-12 items-center justify-center rounded-full bg-coral font-semibold text-white"
          >
            <CtaLabel />
          </Link>
        </div>
      )}
    </header>
  );
}
