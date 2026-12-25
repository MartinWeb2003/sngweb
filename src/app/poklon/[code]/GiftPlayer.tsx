"use client";

import { useEffect } from "react";
import { AudioCard } from "@/components/AudioCard";
import { track } from "@/lib/analytics";

export function GiftPlayer({ src, name, who, title }: { src: string; name: string; who: string; title?: string }) {
  useEffect(() => track("gift_view"), []);
  return (
    <AudioCard
      src={src}
      seed={name + (title ?? "")}
      cover={name}
      kicker="Pojačaj zvuk"
      title={title ? `„${title}“` : `Pjesma ${who}`}
      sub={title ? who : undefined}
      onPlay={() => track("gift_play")}
    />
  );
}
