import { formatPrice } from "@/config/site";
import { fromPrice } from "@/config/packages";

/** Lowest package price, e.g. "7 €" (used as "već od 7 €"). */
export function FromPrice() {
  return <>{formatPrice(fromPrice())}</>;
}
