// Ortak takvim: etkinlikleri bir tarih aralığındaki günlere yayar (tekrarlar dahil).
// Saf fonksiyonlar: hem sunucu hem tarayıcı hem de testler kullanır.
import { addDays, daysBetween, weekday } from "./time";

export type EventKind = "etkinlik" | "calisma";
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
};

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
    const span = Math.max(0, daysBetween(ev.start_date, ev.end_date));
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
