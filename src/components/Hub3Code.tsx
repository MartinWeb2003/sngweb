"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { hub3Payload } from "@/lib/hub3";

/** HUB3 payment barcode: scan it in a Croatian bank app ("Slikaj i plati") and the payment is filled in. */
export function Hub3Code({ amountEur, recipient, iban, description, fileName }: {
  amountEur: number;
  recipient: string;
  iban: string;
  description: string;
  fileName: string;
}) {
  const [png, setPng] = useState("");

  useEffect(() => {
    let live = true;
    import("bwip-js/browser").then((bwip) => {
      if (!live) return;
      const canvas = document.createElement("canvas");
      // pdf417 options (columns, eclevel) are not in the typings
      bwip.toCanvas(canvas, {
        bcid: "pdf417",
        text: hub3Payload({ amountEur, recipient, iban, description }),
        columns: 9,
        eclevel: 4,
        scale: 3,
        rowmult: 3,
        paddingwidth: 8,
        paddingheight: 8,
        backgroundcolor: "FFFFFF",
      } as Parameters<typeof bwip.toCanvas>[1]);
      setPng(canvas.toDataURL("image/png"));
    });
    return () => {
      live = false;
    };
  }, [amountEur, recipient, iban, description]);

  return (
    <div className="mt-4 rounded-xl bg-white p-3">
      <p className="text-sm font-semibold">Ili slikaj i plati</p>
      <p className="text-sm text-ink-soft">
        U aplikaciji svoje banke odaberi „Slikaj i plati” i skeniraj kod. Na mobitelu ga spremi pa ga u aplikaciji učitaj iz
        galerije.
      </p>
      <div className="mt-3 flex flex-col items-center gap-2">
        {png ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={png} alt="HUB3 barkod za plaćanje" className="w-full max-w-sm" />
        ) : (
          <div className="h-24 w-full max-w-sm animate-pulse rounded bg-cream-2" />
        )}
        {png && (
          <a href={png} download={fileName} className="inline-flex items-center gap-1 text-sm font-semibold text-coral-dark underline underline-offset-2">
            <Download className="size-4" /> Spremi kod u galeriju
          </a>
        )}
      </div>
    </div>
  );
}
