"use client";

import { useLayoutEffect, useRef } from "react";

/** Slides a highlight under the active button. The container draws it from --x, --y, --w and --h. */
export function useGlide<T extends HTMLElement>(active: unknown) {
  const box = useRef<T>(null);
  useLayoutEffect(() => {
    const place = () => {
      const on = box.current?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-selected="true"], [aria-current="page"]');
      if (!box.current) return;
      box.current.dataset.on = String(Boolean(on));
      // Long rows of tabs scroll so the open one is in view.
      if (on && box.current.scrollWidth > box.current.clientWidth) box.current.scrollTo({ left: on.offsetLeft - (box.current.clientWidth - on.offsetWidth) / 2 });
      if (on) for (const [name, value] of [["--x", on.offsetLeft], ["--y", on.offsetTop], ["--w", on.offsetWidth], ["--h", on.offsetHeight]] as const) box.current.style.setProperty(name, `${value}px`);
    };
    place();
    // The first placement is instant. Only later moves slide.
    const ready = requestAnimationFrame(() => { if (box.current) box.current.dataset.ready = "true"; });
    const watch = new ResizeObserver(place);
    if (box.current) watch.observe(box.current);
    return () => { cancelAnimationFrame(ready); watch.disconnect(); };
  }, [active]);
  return box;
}
