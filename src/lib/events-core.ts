// Ortak takvim: etkinlikleri bir tarih aralığındaki günlere yayar (tekrarlar dahil).
// Saf fonksiyonlar: hem sunucu hem tarayıcı hem de testler kullanır.
import { addDays, daysBetween, weekday } from "./time";
import { THEMES, THEME_ORDER, type ThemeKey } from "./themes";

export type EventKind = "etkinlik" | "calisma" | "vibe";
export type Repeat = "none" | "weekly" | "monthly" | "yearly";

export type CalEvent = {
  id: number;
  title: string;
  kind: EventKind;
  /** null = ikimiz */
  person_id: number | null;
  start_date: string;
  end_date: string;
  all_day: boolean;
  start_time: string | null;
  end_time: string | null;
  repeat: Repeat;
  /** Haftalık tekrarda günler (0 = Pazartesi) */
  repeat_days: number[];
  repeat_until: string | null;
  notes: string;
  /** Kaç dakika önce hatırlatılsın (null: hatırlatma yok) */
  remind: number | null;
  created_by: number;
  /** Vibe: kutuyu kaplayan renk ve desen */
  vibe_color: string | null;
  vibe_pattern: string | null;
};

// Vibe renkleri ve desenleri uygulamanın temalarından gelir: renk = temanın başlık rengi,
// desen = temanın motifi (kar, kalp, yaprak…) ya da temanın kendi fotoğrafı.
export const VIBE_COLORS: { key: ThemeKey; name: string; color: string; photo: string }[] = THEME_ORDER.map((k) => ({
  key: k,
  name: THEMES[k].name,
  color: THEMES[k].head,
  photo: THEMES[k].photo,
}));

const svg = (inner: string, w = 16, h = 16) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${inner}</svg>`)}")`;
const W = "fill='white' fill-opacity='.5'";

/** Vibe desenleri: temaların motifleri (rengin üstüne beyaz, yarı saydam) */
export const VIBE_PATTERNS: { key: string; name: string; css: string | null }[] = [
  { key: "duz", name: "Düz", css: null },
  { key: "foto", name: "Fotoğraf", css: null },
  { key: "kar", name: "Kar", css: svg("<path d='M8 2v12M2.8 5l10.4 6M2.8 11l10.4-6' stroke='white' stroke-opacity='.55' stroke-width='1.2' stroke-linecap='round'/>", 18, 18) },
  {
    key: "ekose",
    name: "Ekose",
    css: "repeating-linear-gradient(0deg, rgb(255 255 255 / .18) 0 4px, transparent 4px 10px), repeating-linear-gradient(90deg, rgb(255 255 255 / .18) 0 4px, transparent 4px 10px)",
  },
  { key: "kalp", name: "Kalp", css: svg(`<path d='M8 13C4 10.2 2.8 8.3 2.8 6.6a2.5 2.5 0 0 1 5.2-1 2.5 2.5 0 0 1 5.2 1c0 1.7-1.2 3.6-5.2 6.4Z' ${W}/>`) },
  { key: "cicek", name: "Çiçek", css: svg(`<g ${W}><circle cx='8' cy='4.6' r='2.2'/><circle cx='11.4' cy='7.6' r='2.2'/><circle cx='10' cy='11.6' r='2.2'/><circle cx='6' cy='11.6' r='2.2'/><circle cx='4.6' cy='7.6' r='2.2'/></g>`, 18, 18) },
  { key: "dalga", name: "Dalga", css: svg("<path d='M0 9q4-5 8 0t8 0' stroke='white' stroke-opacity='.5' stroke-width='1.6' fill='none'/>", 16, 12) },
  { key: "yaprak", name: "Yaprak", css: svg(`<path d='M3 13C3 7 7 3 13 3c0 6-4 10-10 10Z' ${W}/><path d='M3 13 10 6' stroke='white' stroke-opacity='.3'/>`, 18, 18) },
  { key: "yildiz", name: "Yıldız", css: svg(`<path d='M8 2.5l1.3 3 3.2.3-2.4 2.1.7 3.2L8 9.4 5.2 11.1l.7-3.2-2.4-2.1 3.2-.3Z' ${W}/>`) },
  { key: "konfeti", name: "Konfeti", css: svg(`<g ${W}><rect x='2' y='3' width='3' height='1.6' transform='rotate(25 3 4)'/><rect x='10' y='2' width='3' height='1.6' transform='rotate(-30 11 3)'/><rect x='6' y='9' width='3' height='1.6' transform='rotate(60 7 10)'/><circle cx='13' cy='12' r='1.1'/><circle cx='3' cy='12.5' r='1.1'/></g>`, 16, 16) },
];

/** Vibe'ın kutuya uygulanacak arka planı (vibe_color = tema anahtarı) */
export function vibeBackground(ev: Pick<CalEvent, "vibe_color" | "vibe_pattern">): string {
  const t = VIBE_COLORS.find((c) => c.key === ev.vibe_color) ?? VIBE_COLORS.find((c) => c.key === "sevgililer")!;
  if (ev.vibe_pattern === "foto")
    return `linear-gradient(180deg, ${t.color}99, ${t.color}cc), url(${t.photo}) center / cover, ${t.color}`;
  const p = VIBE_PATTERNS.find((x) => x.key === ev.vibe_pattern);
  return p?.css ? `${p.css}, ${t.color}` : t.color;
}

/** Bir etkinliğin bir gündeki görünümü */
export type Occurrence = { day: string; ev: CalEvent; /** çok günlük etkinlikte ilk gün mü / son gün mü */ first: boolean; last: boolean };

function lastDayOfMonth(d: string) {
  const [y, m] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Bu gün, tekrarlı etkinliğin bir başlangıç günü mü? */
export function startsOn(ev: CalEvent, day: string): boolean {
  if (day < ev.start_date) return false;
  if (ev.repeat_until && day > ev.repeat_until) return false;
  switch (ev.repeat) {
    case "none":
      return day === ev.start_date;
    case "weekly": {
      const days = ev.repeat_days.length ? ev.repeat_days : [weekday(ev.start_date)];
      return days.includes(weekday(day));
    }
    case "monthly": {
      const dom = Number(ev.start_date.slice(8, 10));
      const d = Number(day.slice(8, 10));
      // 31'inde başlayan aylık etkinlik kısa aylarda ayın son günü görünür
      return d === Math.min(dom, lastDayOfMonth(day));
    }
    case "yearly":
      return day.slice(5) === ev.start_date.slice(5) || (ev.start_date.slice(5) === "02-29" && day.slice(5) === "02-28" && lastDayOfMonth(day) === 28 && day.slice(5, 7) === "02");
  }
}

/** [from, to] aralığındaki her gün için etkinlikler (sıralı: tüm gün önce, sonra saate göre) */
export function expand(events: CalEvent[], from: string, to: string): Map<string, Occurrence[]> {
  const out = new Map<string, Occurrence[]>();
  const push = (day: string, o: Occurrence) => {
    if (day < from || day > to) return;
    (out.get(day) ?? out.set(day, []).get(day)!).push(o);
  };
  for (const ev of events) {
    // Etkinlik ve çalışma sadece başladığı günde görünür; vibe kapsadığı bütün günleri boyar
    const span = ev.kind === "vibe" ? Math.max(0, daysBetween(ev.start_date, ev.end_date)) : 0;
    // Çok günlük etkinlik, aralığın başından önce başlamış olabilir
    for (let d = addDays(from, -span); d <= to; d = addDays(d, 1)) {
      if (!startsOn(ev, d)) continue;
      for (let k = 0; k <= span; k++) push(addDays(d, k), { day: addDays(d, k), ev, first: k === 0, last: k === span });
    }
  }
  for (const list of out.values())
    list.sort(
      (a, b) =>
        Number(!a.ev.all_day) - Number(!b.ev.all_day) ||
        (a.ev.start_time ?? "").localeCompare(b.ev.start_time ?? "") ||
        a.ev.id - b.ev.id,
    );
  return out;
}

/** "09:00–18:00" ya da "Tüm gün" */
export function timeText(ev: CalEvent): string {
  if (ev.all_day || !ev.start_time) return "Tüm gün";
  return ev.end_time ? `${ev.start_time}–${ev.end_time}` : ev.start_time;
}

/** Hücredeki kısa saat: "9:00" */
export function shortTime(t: string | null): string {
  if (!t) return "";
  const [h, m] = t.split(":");
  return m === "00" ? `${Number(h)}` : `${Number(h)}:${m}`;
}
