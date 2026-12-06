import Link from "next/link";
import { Mail } from "lucide-react";
import { siteConfig } from "@/config/site";
import { landings } from "@/config/landings";
import { Logo } from "./Logo";
import { CookieSettingsButton } from "./Tracking";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21h3z" />
    </svg>
  );
}

function GmailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7.5V18a1 1 0 0 0 1 1h3v-7.5l5 3.75 5-3.75V19h3a1 1 0 0 0 1-1V7.5a1.5 1.5 0 0 0-2.4-1.2L12 11 5.4 6.3A1.5 1.5 0 0 0 3 7.5z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function Footer() {
  const { facebook, instagram } = siteConfig.socialLinks;
  return (
    <footer className="bg-ink text-white/75">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo className="text-white" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed">{siteConfig.tagline} na hrvatskom. Spremno za WhatsApp, Viber i Gmail.</p>
          <a href={`mailto:${siteConfig.ownerEmail}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white hover:text-amber">
            <Mail className="size-4" /> {siteConfig.ownerEmail}
          </a>
          <div className="mt-2 flex gap-2">
            <a
              href={`mailto:${siteConfig.ownerEmail}`}
              aria-label="Pošalji e-mail na Gmail"
              title={siteConfig.ownerEmail}
              className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <GmailIcon />
            </a>
            {facebook && (
              <a href={facebook} target="_blank" rel="noopener" aria-label="Facebook" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                <FacebookIcon />
              </a>
            )}
            {instagram && (
              <a href={instagram} target="_blank" rel="noopener" aria-label="Instagram" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                <InstagramIcon />
              </a>
            )}
          </div>
        </div>

        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-white">Prigode</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {landings.map((l) => (
              <li key={l.slug} className="flex min-h-9 items-center">
                {l.navLabel}
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Stranica">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-white">Stranica</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {[
              ["/", "Početna"],
              ["/#ponuda", "Ponuda"],
              ["/#kako-radi", "Kako radi"],
              ["/#narudzba", "Naruči pjesmu"],
              ["/privatnost", "Privatnost"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-9 items-center hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <CookieSettingsButton className="inline-flex min-h-9 items-center text-left hover:text-white" />
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {siteConfig.brandName}. Sva prava pridržana.
      </div>
    </footer>
  );
}
