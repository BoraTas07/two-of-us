"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const ICONS: Record<string, React.ReactNode> = {
  home: (
    <>
      <path {...stroke} d="M4 11.5 12 5l8 6.5" />
      <path {...stroke} d="M6 10v9h12v-9" />
      <path {...stroke} d="M10 19v-5h4v5" />
    </>
  ),
  list: (
    <>
      <path {...stroke} d="M9 7h11M9 12h11M9 17h11" />
      <path {...stroke} d="m3.5 7 1.2 1.2L7 6M3.5 12l1.2 1.2L7 11M4 17h1.5" />
    </>
  ),
  us: (
    <path
      {...stroke}
      d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7 2.2C19 14.7 12 19 12 19Z"
    />
  ),
  cal: (
    <>
      <rect {...stroke} x="3.5" y="5" width="17" height="15" rx="2" />
      <path {...stroke} d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  shop: (
    <>
      <path {...stroke} d="M5.5 8h13l-1 11.5h-11Z" />
      <path {...stroke} d="M9 10.5V7a3 3 0 0 1 6 0v3.5" />
    </>
  ),
};

const ITEMS = [
  { href: "/", label: "Bugün", icon: "home" },
  { href: "/gorevler", label: "Görevler", icon: "list" },
  { href: "/biz", label: "Biz", icon: "us", big: true },
  { href: "/takvim", label: "Takvim", icon: "cal" },
  { href: "/magaza", label: "Mağaza", icon: "shop" },
];

export default function BottomNav() {
  const path = usePathname();
  const active = (href: string) =>
    href === "/"
      ? path === "/"
      : href === "/gorevler"
        ? path === "/gorevler" || /^\/gorevler\/\d/.test(path)
        : path.startsWith(href) ||
          (href === "/biz" && ["/istatistik", "/anilar", "/hayaller", "/liste", "/sorular", "/sensiz", "/sarkilar", "/konum"].some((p) => path.startsWith(p)));

  return (
    <nav
      data-bottom-nav
      className="fixed inset-x-3 z-30 mx-auto max-w-[26rem] rounded-[1.6rem] border border-line bg-surface/90 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-center justify-around px-1 py-2">
        {ITEMS.map((it) =>
          it.big ? (
            <Link
              key={it.href}
              href={it.href}
              aria-label="Biz"
              aria-current={active(it.href) ? "page" : undefined}
              className={`btn h-12 w-12 rounded-full p-0 text-on-brand ${active(it.href) ? "bg-brand-dark" : "bg-brand"}`}
            >
              <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden>
                {ICONS.us}
              </svg>
            </Link>
          ) : (
            <Link
              key={it.href}
              href={it.href}
              className={`flex w-16 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition-colors ${
                active(it.href) ? "text-brand" : "text-muted"
              }`}
              aria-current={active(it.href) ? "page" : undefined}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
                {ICONS[it.icon]}
              </svg>
              {it.label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
