import type { ReactNode } from "react";

/** Biz kartlarının arka plan çizimleri (100x100 alanda, kartın sağ altına oturur). */
const T = "currentColor";

export const ART: Record<string, ReactNode> = {
  // Konuşma balonları
  "/sorular": (
    <>
      <path d="M14 22h50a10 10 0 0 1 10 10v22a10 10 0 0 1-10 10H36l-14 12v-12h-8A10 10 0 0 1 4 54V32a10 10 0 0 1 10-10z" fill={T} opacity=".28" />
      <path d="M44 46h40a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10h-6v10l-12-10H44a10 10 0 0 1-10-10V56a10 10 0 0 1 10-10z" fill={T} opacity=".5" />
      <text x="64" y="76" fontSize="24" fontWeight="800" fill="#fff" textAnchor="middle">?</text>
      <circle cx="26" cy="43" r="3.5" fill="#fff" opacity=".9" />
      <circle cx="39" cy="43" r="3.5" fill="#fff" opacity=".9" />
      <circle cx="52" cy="43" r="3.5" fill="#fff" opacity=".9" />
    </>
  ),
  // Plak + notalar
  "/sarkilar": (
    <>
      <circle cx="60" cy="62" r="36" fill={T} opacity=".55" />
      <circle cx="60" cy="62" r="28" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="1.5" />
      <circle cx="60" cy="62" r="20" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="1.5" />
      <circle cx="60" cy="62" r="10" fill="#fff" opacity=".85" />
      <circle cx="60" cy="62" r="3" fill={T} />
      <path d="M14 14v26a7 7 0 1 1-4-6.3V18l18-4v20a7 7 0 1 1-4-6.3V10z" fill={T} opacity=".4" />
    </>
  ),
  // Kalpli zarf
  "/sensiz": (
    <>
      <rect x="10" y="34" width="80" height="56" rx="9" fill={T} opacity=".35" />
      <path d="M10 42l40 26 40-26" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 30c-6-10-22-6-18 6 2 6 18 16 18 16s16-10 18-16c4-12-12-16-18-6z" fill={T} opacity=".7" />
      <path d="M82 14c-3-5-11-3-9 3 1 3 9 8 9 8s8-5 9-8c2-6-6-8-9-3z" fill={T} opacity=".45" />
    </>
  ),
  // Alışveriş çantası
  "/liste": (
    <>
      <path d="M22 36h56l-5 54H27z" fill={T} opacity=".45" />
      <path d="M36 40V30a14 14 0 0 1 28 0v10" fill="none" stroke={T} strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" />
      <circle cx="74" cy="28" r="12" fill={T} opacity=".3" />
      <path d="M74 16c4 2 6 6 6 10" stroke={T} strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M40 62l7 7 14-14" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // Ay ve yıldızlar
  "/hayaller": (
    <>
      <path d="M66 18a34 34 0 1 0 22 52A28 28 0 0 1 66 18z" fill={T} opacity=".5" />
      <path d="M24 16l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={T} opacity=".6" />
      <path d="M38 52l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={T} opacity=".45" />
      <circle cx="14" cy="60" r="2.5" fill={T} opacity=".5" />
      <circle cx="46" cy="30" r="2" fill={T} opacity=".5" />
    </>
  ),
  // Polaroid yığını
  "/anilar": (
    <>
      <g transform="rotate(-12 50 55)">
        <rect x="18" y="20" width="56" height="64" rx="4" fill={T} opacity=".3" />
      </g>
      <g transform="rotate(8 55 55)">
        <rect x="28" y="22" width="56" height="64" rx="4" fill="#fff" opacity=".85" />
        <rect x="33" y="27" width="46" height="42" rx="2" fill={T} opacity=".55" />
        <circle cx="45" cy="40" r="5" fill="#fff" opacity=".8" />
        <path d="M33 69l14-16 10 10 8-7 14 13z" fill="#fff" opacity=".55" />
      </g>
    </>
  ),
  // Harita, kesik çizgili yol ve iğne
  "/konum": (
    <>
      <path d="M6 40l28-10 32 10 28-10v56l-28 10-32-10-28 10z" fill={T} opacity=".25" />
      <path d="M34 30v56M66 40v56" stroke="#fff" strokeOpacity=".4" strokeWidth="1.5" />
      <path d="M16 80c10-8 22-2 30-12s14-18 24-20" fill="none" stroke={T} strokeOpacity=".7" strokeWidth="3" strokeDasharray="5 5" strokeLinecap="round" />
      <path d="M72 8a14 14 0 0 1 14 14c0 11-14 26-14 26S58 33 58 22A14 14 0 0 1 72 8z" fill={T} opacity=".75" />
      <circle cx="72" cy="22" r="5" fill="#fff" />
    </>
  ),
  // Çubuk grafik
  "/istatistik": (
    <>
      <rect x="10" y="58" width="16" height="34" rx="4" fill={T} opacity=".3" />
      <rect x="32" y="42" width="16" height="50" rx="4" fill={T} opacity=".42" />
      <rect x="54" y="50" width="16" height="42" rx="4" fill={T} opacity=".35" />
      <rect x="76" y="22" width="16" height="70" rx="4" fill={T} opacity=".55" />
      <path d="M14 46l22-16 22 8 26-24" fill="none" stroke={T} strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="84" cy="14" r="4" fill={T} />
    </>
  ),
};

/** Küçük ikon tekrarından oluşan duvar kağıdı deseni */
export function patternUrl(emoji: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><text x='4' y='18' font-size='14' opacity='.22'>${emoji}</text><text x='26' y='40' font-size='14' opacity='.22'>${emoji}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
