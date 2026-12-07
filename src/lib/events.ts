import "server-only";
import { ensureSchema, sql } from "./db";
import { notifyLater } from "./game";
import { expand, timeText, VIBE_COLORS, VIBE_PATTERNS, type CalEvent, type EventKind, type Repeat } from "./events-core";
import { sendPush, markSent } from "./push";
import { storeNotification } from "./notifications";
import { addDays, formatShort } from "./time";
import type { Profile } from "./types";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export async function allEvents(): Promise<CalEvent[]> {
  await ensureSchema();
  return sql<CalEvent[]>`
    select id, title, kind, person_id, start_date, end_date, all_day, start_time, end_time, repeat, repeat_days,
      repeat_until, notes, remind, created_by, vibe_color, vibe_pattern
    from events where not archived order by start_date, id`;
}

export type EventInput = {
  id?: number;
  title: string;
  kind: EventKind;
  who: "me" | "partner" | "both";
  start_date: string;
  end_date: string;
  all_day: boolean;
  start_time: string;
  end_time: string;
  repeat: Repeat;
  repeat_days: number[];
  repeat_until: string;
  notes: string;
  remind: number | null;
  vibe_color: string | null;
  vibe_pattern: string | null;
};

export async function saveEvent(me: Profile, partner: Profile, v: EventInput): Promise<string | null> {
  await ensureSchema();
  const title = v.title.trim().slice(0, 80);
  if (!title) return "Bir başlık yaz.";
  if (!["etkinlik", "calisma", "vibe"].includes(v.kind)) return "Tür seç.";
  const vColor = v.kind === "vibe" ? (VIBE_COLORS.some((c) => c.key === v.vibe_color) ? v.vibe_color : "sevgililer") : null;
  const vPattern = v.kind === "vibe" ? (VIBE_PATTERNS.some((p) => p.key === v.vibe_pattern) ? v.vibe_pattern : "duz") : null;
  if (!DATE.test(v.start_date)) return "Başlangıç tarihi seç.";
  const end = DATE.test(v.end_date) && v.end_date >= v.start_date ? v.end_date : v.start_date;
  const allDay = !!v.all_day;
  const st = !allDay && TIME.test(v.start_time) ? v.start_time : null;
  const et = !allDay && TIME.test(v.end_time) ? v.end_time : null;
  if (!allDay && !st) return "Başlangıç saati seç ya da \"Tüm gün\"ü işaretle.";
  if (st && et && end === v.start_date && et <= st) return "Bitiş saati başlangıçtan sonra olmalı.";
  if (!["none", "weekly", "monthly", "yearly"].includes(v.repeat)) return "Tekrar seç.";
  const days = v.repeat === "weekly" ? [...new Set(v.repeat_days.filter((d) => d >= 0 && d <= 6))].sort() : [];
  const until = v.repeat !== "none" && DATE.test(v.repeat_until) ? v.repeat_until : null;
  if (until && until < v.start_date) return "Tekrar bitişi başlangıçtan önce olamaz.";
  const person = v.who === "me" ? me.id : v.who === "partner" ? partner.id : null;
  const remind = v.remind && [10, 15, 30, 60, 120, 1440].includes(v.remind) ? v.remind : null;
  const notes = v.notes.trim().slice(0, 500);

  if (v.id) {
    const [row] = await sql`
      update events set title = ${title}, kind = ${v.kind}, person_id = ${person}, start_date = ${v.start_date}, end_date = ${end},
        all_day = ${allDay}, start_time = ${st}, end_time = ${et}, repeat = ${v.repeat}, repeat_days = ${days}::int[],
        repeat_until = ${until}, notes = ${notes}, remind = ${remind}, vibe_color = ${vColor}, vibe_pattern = ${vPattern}
      where id = ${v.id} and not archived returning id`;
    if (!row) return "Etkinlik bulunamadı.";
    return null;
  }
  await sql`
    insert into events (title, kind, person_id, start_date, end_date, all_day, start_time, end_time, repeat, repeat_days,
      repeat_until, notes, remind, created_by, vibe_color, vibe_pattern)
    values (${title}, ${v.kind}, ${person}, ${v.start_date}, ${end}, ${allDay}, ${st}, ${et}, ${v.repeat}, ${days}::int[],
      ${until}, ${notes}, ${remind}, ${me.id}, ${vColor}, ${vPattern})`;
  const when = `${formatShort(v.start_date)}${end !== v.start_date ? ` – ${formatShort(end)}` : ""}${st ? ` · ${st}` : ""}`;
  notifyLater(partner.id, {
    title: v.kind === "vibe" ? `💗 ${me.name} takvime bir vibe ekledi` : `📅 ${me.name} takvime ${v.kind === "calisma" ? "çalışma saati" : "etkinlik"} ekledi`,
    body: `${title} · ${when}${v.repeat !== "none" ? " · tekrarlı" : ""}`,
    url: `/takvim?gun=${v.start_date}`,
    tag: "calendar",
  });
  return null;
}

export async function deleteEvent(id: number): Promise<void> {
  await sql`update events set archived = true where id = ${id}`;
}

/** Zamanlayıcıdan: zamanı gelen hatırlatmaları gönderir (dakikada bir) */
export async function sendEventReminders(today: string, hm: string, profiles: Profile[]): Promise<string[]> {
  const sent: string[] = [];
  const evs = (await allEvents()).filter((e) => e.remind);
  if (!evs.length) return sent;
  // Yarına kadar bak: "1 gün önce" hatırlatması bugünden yarının etkinliğine gider
  const occ = expand(evs, today, addDays(today, 1));
  const now = toMin(hm);
  for (const [day, list] of occ) {
    for (const { ev, first } of list) {
      if (!first) continue;
      const startMin = (day === today ? 0 : 1440) + (ev.all_day || !ev.start_time ? 9 * 60 : toMin(ev.start_time));
      const fireAt = startMin - (ev.remind ?? 0);
      if (now < fireAt || now > fireAt + 30) continue; // kaçırılırsa 30 dk içinde yine gönder
      if (!(await markSent(`ev:${ev.id}:${day}`))) continue;
      const to = ev.person_id ? profiles.filter((p) => p.id === ev.person_id) : profiles;
      for (const p of to) {
        const msg = {
          title: `📅 ${ev.title}`,
          body: `${day === today ? "Bugün" : "Yarın"} · ${timeText(ev)}`,
          url: `/takvim?gun=${day}`,
          tag: `event-${ev.id}`,
        };
        await storeNotification(p.id, msg);
        await sendPush(p.id, msg);
      }
      sent.push(`takvim: ${ev.title}`);
    }
  }
  return sent;
}

function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
