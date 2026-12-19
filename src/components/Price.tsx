import { formatPrice, saleOn, siteConfig, songPrice } from "@/config/site";

/** Song price: "10 €" with the regular "15 €" struck through while the sale runs, else just "15 €". */
export function SongPrice({ wasClassName = "opacity-60" }: { wasClassName?: string }) {
  if (!saleOn()) return <>{formatPrice(siteConfig.pricing.baseSong)}</>;
  return (
    <>
      <s className={`font-normal ${wasClassName}`} aria-label={`umjesto ${formatPrice(siteConfig.pricing.baseSong)}`}>
        {formatPrice(siteConfig.pricing.baseSong)}
      </s>{" "}
      {formatPrice(songPrice())}
    </>
  );
}
