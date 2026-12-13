"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Grid that shows the first row fully, then fades out over the second row: fully transparent two thirds
 * of the way down it, and cut there. Works for any column count (1 on phones, 3 on desktop).
 */
export function FadeRows({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [cut, setCut] = useState<{ height: number; fadeFrom: number } | null>(null);

  useLayoutEffect(() => {
    const ul = ref.current;
    if (!ul) return;
    const measure = () => {
      const items = Array.from(ul.children) as HTMLElement[];
      if (items.length === 0) return;
      const top0 = items[0].offsetTop;
      const row1 = items.filter((el) => el.offsetTop === top0);
      const rest = items.filter((el) => el.offsetTop > top0);
      if (rest.length === 0) return setCut(null);
      const top1 = Math.min(...rest.map((el) => el.offsetTop));
      const row2 = rest.filter((el) => el.offsetTop === top1);
      const row1Bottom = Math.max(...row1.map((el) => el.offsetTop + el.offsetHeight)) - top0;
      const row2Height = Math.max(...row2.map((el) => el.offsetHeight));
      setCut({ fadeFrom: row1Bottom, height: top1 - top0 + (row2Height * 2) / 3 });
    };
    // Measure without the cut, then apply it.
    setCut(null);
    const id = requestAnimationFrame(measure);
    const ro = new ResizeObserver(() => measure());
    ro.observe(ul);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, []);

  const mask = cut ? `linear-gradient(to bottom, #000 0, #000 ${cut.fadeFrom}px, transparent ${cut.height}px)` : undefined;
  return (
    <div style={cut ? { height: cut.height, overflow: "hidden", maskImage: mask, WebkitMaskImage: mask } : undefined}>
      <ul ref={ref} className={className}>
        {children}
      </ul>
    </div>
  );
}
