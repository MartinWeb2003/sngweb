import { siteConfig } from "@/config/site";

/** The single-line wave that reads as a lowercase "m", plus the wordmark. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="30 50 140 108" className={className} aria-hidden="true">
      <path
        d="M40 146 L40 92 C40 58 80 58 80 92 L80 116 C80 150 120 150 120 116 L120 92 C120 58 160 58 160 92 L160 146"
        fill="none"
        stroke="currentColor"
        strokeWidth="17"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="font-brand text-xl font-bold tracking-tight">{siteConfig.brandName}</span>
    </span>
  );
}
