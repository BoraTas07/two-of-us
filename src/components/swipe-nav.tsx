"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Alt çubuktaki sekmeler, soldan sağa
const TABS = ["/", "/gorevler", "/biz", "/takvim", "/magaza"];
const KEY = "swipe-dir";

/** Kaydırılabilir bir alanın (yatay liste, harita, takvim) içinde mi? Oradaki kaydırma sayfa değiştirmez. */
function insideScroller(el: Element | null): boolean {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.matches("input, textarea, select, [data-noswipe], .leaflet-container, [role=dialog]")) return true;
    const s = getComputedStyle(n);
    if ((s.overflowX === "auto" || s.overflowX === "scroll") && n.scrollWidth > n.clientWidth + 2) return true;
  }
  return false;
}

/** Sekmeler arasında parmakla sağa/sola kaydırarak geçiş + geçişte kısa kayma animasyonu */
export default function SwipeNav({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const idx = TABS.indexOf(path);
  const [anim, setAnim] = useState("");

  useEffect(() => {
    let dir: string | null = null;
    try {
      dir = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnim(dir === "next" ? "animate-slide-next" : dir === "prev" ? "animate-slide-prev" : "");
  }, [path]);

  useEffect(() => {
    if (idx < 0) return;
    // Komşu sekmeler hazır dursun ki geçiş anında olsun
    if (TABS[idx - 1]) router.prefetch(TABS[idx - 1]);
    if (TABS[idx + 1]) router.prefetch(TABS[idx + 1]);

    let x0 = 0, y0 = 0, t0 = 0, ok = false;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = Date.now();
      // Ekran kenarından başlayan hareket telefonun "geri" hareketidir
      ok = e.touches.length === 1 && x0 > 24 && x0 < window.innerWidth - 24 && !insideScroller(e.target as Element);
    };
    const end = (e: TouchEvent) => {
      if (!ok) return;
      ok = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - t0 > 700) return;
      const to = dx < 0 ? TABS[idx + 1] : TABS[idx - 1];
      if (!to) return;
      try {
        sessionStorage.setItem(KEY, dx < 0 ? "next" : "prev");
      } catch {}
      router.push(to);
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [idx, router]);

  return (
    <div key={path} className={anim}>
      {children}
    </div>
  );
}
