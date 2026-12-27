import type { ReactNode } from "react";

/** Biz kartlarının sade çizgi çizimleri (100x100 alanda, kartın sağ altına oturur). */
const line = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const ART: Record<string, ReactNode> = {
  // Konuşma balonu
  "/sorular": (
    <>
      <path {...line} d="M22 26h52a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H46L32 84V72H22a10 10 0 0 1-10-10V36a10 10 0 0 1 10-10z" />
      <path {...line} d="M41 42a7 7 0 1 1 10 6c-2 1-3 3-3 5" />
      <circle cx="48" cy="61" r="2.2" fill="currentColor" />
    </>
  ),
  // Plak
  "/sarkilar": (
    <>
      <circle {...line} cx="54" cy="56" r="32" />
      <circle {...line} cx="54" cy="56" r="10" />
      <circle cx="54" cy="56" r="2.5" fill="currentColor" />
    </>
  ),
  // Zarf
  "/sensiz": (
    <>
      <rect {...line} x="14" y="30" width="72" height="50" rx="8" />
      <path {...line} d="M16 34l34 24 34-24" />
    </>
  ),
  // Çanta
  "/liste": (
    <>
      <path {...line} d="M24 38h52l-4 46H28z" />
      <path {...line} d="M38 42V32a12 12 0 0 1 24 0v10" />
    </>
  ),
  // Hilal ve yıldız
  "/hayaller": (
    <>
      <path {...line} d="M62 22a30 30 0 1 0 22 46A26 26 0 0 1 62 22z" />
      <path {...line} d="M30 18v10M25 23h10" />
    </>
  ),
  // Polaroid
  "/anilar": (
    <g transform="rotate(8 50 52)">
      <rect {...line} x="24" y="18" width="52" height="64" rx="4" />
      <path {...line} d="M24 64h52" />
    </g>
  ),
  // Konum iğnesi
  "/konum": (
    <>
      <path {...line} d="M50 14a24 24 0 0 1 24 24c0 18-24 44-24 44S26 56 26 38a24 24 0 0 1 24-24z" />
      <circle {...line} cx="50" cy="38" r="8" />
    </>
  ),
  // Çizgi grafik
  "/istatistik": (
    <>
      <path {...line} d="M16 84h70" />
      <path {...line} d="M18 70l20-18 16 10 28-30" />
      <circle cx="82" cy="32" r="3.5" fill="currentColor" />
    </>
  ),
};
