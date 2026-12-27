"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { deleteEventAction, saveEventAction } from "@/app/actions";
import { expand, shortTime, timeText, vibeBackground, VIBE_COLORS, VIBE_PATTERNS, type CalEvent, type EventKind, type Repeat } from "@/lib/events-core";
import { addDays, formatLong, MONTHS, weekday, WEEKDAYS_LONG, WEEKDAYS_SHORT } from "@/lib/time";
import { Portal } from "./photo";

type Person = { id: number; name: string; emoji: string; bg: string; soft: string };

function monthStart(m: string) {
  return `${m}-01`;
}
function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function Calendar({
  events,
  me,
  partner,
  today,
  initialDay,
  look,
}: {
  events: CalEvent[];
  me: Person;
  partner: Person;
  today: string;
  initialDay: string;
  /** Tasarım önizlemesi */
  look?: "1" | "2" | "3";
}) {
  const [month, setMonth] = useState(initialDay.slice(0, 7));
  const [day, setDay] = useState(initialDay);
  const [editing, setEditing] = useState<Partial<CalEvent> | null>(null);
  const [filter, setFilter] = useState<"hepsi" | "ben" | "o" | "ortak" | "calisma">("hepsi");

  // 6 haftalık matris: ayın 1'inin olduğu haftanın pazartesisinden başlar
  const first = monthStart(month);
  const gridStart = addDays(first, -weekday(first));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const shown = events.filter((e) =>
    filter === "hepsi" ? true : filter === "ben" ? e.person_id === me.id : filter === "o" ? e.person_id === partner.id : filter === "ortak" ? e.person_id === null : e.kind === "calisma",
  );
  const occ = useMemo(() => expand(shown, cells[0], cells[41]), [shown, cells]);
  const colorOf = (ev: CalEvent) =>
    ev.person_id === me.id ? { bg: me.bg, soft: me.soft } : ev.person_id === partner.id ? { bg: partner.bg, soft: partner.soft } : { bg: "var(--brand)", soft: "var(--brand-soft)" };
  const who = (ev: CalEvent) => (ev.person_id === me.id ? me : ev.person_id === partner.id ? partner : null);
  const [y, m] = month.split("-").map(Number);
  const dayList = occ.get(day) ?? [];
  const newEvent = () =>
    setEditing({ start_date: day, end_date: day, all_day: true, kind: "etkinlik", repeat: "none", repeat_days: [], person_id: null, vibe_color: null, vibe_pattern: null });

  if (look)
    return (
      <>
        <CalendarLook
          look={look}
          shown={shown}
          occ={occ}
          cells={cells}
          month={month}
          setMonth={setMonth}
          day={day}
          setDay={setDay}
          today={today}
          me={me}
          partner={partner}
          filter={filter}
          setFilter={setFilter}
          onEdit={setEditing}
          onNew={newEvent}
          colorOf={colorOf}
          who={who}
        />
        {editing && <EventSheet ev={editing} me={me} partner={partner} onClose={() => setEditing(null)} />}
      </>
    );

  return (
    <div>
      <div className="card p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <button className="btn bg-bg px-3 py-1.5 text-ink" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Önceki ay">
            ‹
          </button>
          <button
            className="font-serif text-lg"
            onClick={() => {
              setMonth(today.slice(0, 7));
              setDay(today);
            }}
            title="Bugüne dön"
          >
            {MONTHS[m - 1]} {y}
          </button>
          <button className="btn bg-bg px-3 py-1.5 text-ink" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Sonraki ay">
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 border-t border-l border-line/70 text-center">
          {WEEKDAYS_SHORT.map((w) => (
            <div key={w} className="border-r border-b border-line/70 py-1 text-[10.5px] font-semibold text-muted">
              {w}
            </div>
          ))}
          {cells.map((d) => {
            const all = occ.get(d) ?? [];
            const vibe = all.find((o) => o.ev.kind === "vibe")?.ev;
            const list = all.filter((o) => o.ev.kind !== "vibe");
            const inMonth = d.slice(0, 7) === month;
            const sel = d === day;
            return (
              <button
                key={d}
                onClick={() => setDay(d)}
                className={`relative flex min-h-[78px] flex-col items-stretch border-r border-b border-line/70 p-0.5 text-left ${sel && !vibe ? "bg-brand-soft" : ""} ${inMonth ? "" : "opacity-40"} ${sel ? "z-[1] ring-2 ring-brand ring-inset" : ""}`}
                style={vibe ? { background: vibeBackground(vibe), color: "#fff" } : undefined}
                aria-label={`${formatLong(d)}${vibe ? `, ${vibe.title}` : ""}${list.length ? `, ${list.length} etkinlik` : ""}`}
                aria-pressed={sel}
              >
                <span
                  className={`mx-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold ${
                    d === today ? (vibe ? "bg-white text-ink" : "bg-brand text-on-brand") : ""
                  }`}
                >
                  {Number(d.slice(8))}
                </span>
                {vibe && (
                  <span className="mx-0.5 block truncate text-center text-[9.5px] leading-3 font-semibold drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]">
                    {vibe.title}
                  </span>
                )}
                <span className="mt-auto flex flex-col">
                  {list.slice(0, vibe ? 2 : 3).map(({ ev, first }) => {
                    const c = colorOf(ev);
                    return (
                      <span
                        key={ev.id}
                        className="mb-[2px] block truncate rounded-[4px] px-1 text-[9.5px] leading-[14px]"
                        style={
                          ev.kind === "calisma"
                            ? { color: c.bg, boxShadow: `inset 2px 0 0 ${c.bg}`, background: vibe ? "rgb(255 255 255 / .9)" : c.soft }
                            : { background: c.bg, color: "#fff", boxShadow: vibe ? "0 0 0 1px rgb(255 255 255 / .7)" : undefined }
                        }
                      >
                        {first && !ev.all_day && ev.start_time ? `${shortTime(ev.start_time)} ` : ""}
                        {ev.title}
                      </span>
                    );
                  })}
                  {list.length > (vibe ? 2 : 3) && <span className="text-[9.5px] leading-3 opacity-80">+{list.length - (vibe ? 2 : 3)}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
          {(
            [
              ["hepsi", "Hepsi"],
              ["ben", me.name],
              ["o", partner.name],
              ["ortak", "Ortak"],
              ["calisma", "Çalışma"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`chip px-2.5 py-1 ${filter === k ? "bg-brand text-on-brand" : "bg-bg text-muted"}`}
            >
              {k === "ben" && <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: me.bg }} />}
              {k === "o" && <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: partner.bg }} />}
              {k === "ortak" && <span className="mr-1 inline-block h-2 w-2 rounded-full bg-brand" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between px-1">
        <h2 className="text-lg">{formatLong(day)}</h2>
        <button
          className="btn bg-brand px-3 py-1.5 text-sm text-on-brand"
          onClick={() => setEditing({ start_date: day, end_date: day, all_day: true, kind: "etkinlik", repeat: "none", repeat_days: [], person_id: null, vibe_color: null, vibe_pattern: null })}
        >
          + Ekle
        </button>
      </div>
      <div className="mt-2 space-y-2">
        {dayList.length === 0 && <p className="card p-4 text-center text-sm text-muted">Bu gün boş.</p>}
        {dayList.map(({ ev }) => {
          const c = colorOf(ev);
          const p = who(ev);
          return (
            <button key={ev.id} className="card flex w-full items-center gap-3 p-3 text-left" onClick={() => setEditing(ev)}>
              {ev.kind === "vibe" ? (
                <span className="h-10 w-10 shrink-0 self-center rounded-xl" style={{ background: vibeBackground(ev) }} />
              ) : (
                <span className="w-1 self-stretch rounded-full" style={{ background: c.bg }} />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{ev.title}</span>
                <span className="block text-xs text-muted">
                  {timeText(ev)}
                  {ev.kind === "calisma" ? " · çalışma" : ev.kind === "vibe" ? " · vibe" : ""}
                  {ev.repeat !== "none" ? " · tekrarlı" : ""}
                  {ev.end_date !== ev.start_date && ev.kind !== "vibe" ? ` · bitiş ${formatLong(ev.end_date).split(" ").slice(0, 2).join(" ")}` : ""}
                  {ev.kind === "vibe" && ev.end_date !== ev.start_date && ev.repeat === "none" ? ` · ${formatLong(ev.start_date).split(" ").slice(0, 2).join(" ")} – ${formatLong(ev.end_date).split(" ").slice(0, 2).join(" ")}` : ""}
                  {ev.remind ? " · ⏰" : ""}
                </span>
                {ev.notes && <span className="mt-0.5 block truncate text-xs text-muted">{ev.notes}</span>}
              </span>
              <span className="text-lg" title={p ? p.name : "İkimiz"}>
                {p ? p.emoji : `${me.emoji}${partner.emoji}`}
              </span>
            </button>
          );
        })}
      </div>

      {editing && <EventSheet ev={editing} me={me} partner={partner} onClose={() => setEditing(null)} />}
    </div>
  );
}

type Filter = "hepsi" | "ben" | "o" | "ortak" | "calisma";
type Occ = Map<string, { ev: CalEvent; first: boolean }[]>;

function CalendarLook({
  look,
  shown,
  occ,
  cells,
  month,
  setMonth,
  day,
  setDay,
  today,
  me,
  partner,
  filter,
  setFilter,
  onEdit,
  onNew,
  colorOf,
  who,
}: {
  look: "1" | "2" | "3";
  shown: CalEvent[];
  occ: Occ;
  cells: string[];
  month: string;
  setMonth: (m: string) => void;
  day: string;
  setDay: (d: string) => void;
  today: string;
  me: Person;
  partner: Person;
  filter: Filter;
  setFilter: (f: Filter) => void;
  onEdit: (ev: CalEvent) => void;
  onNew: () => void;
  colorOf: (ev: CalEvent) => { bg: string; soft: string };
  who: (ev: CalEvent) => Person | null;
}) {
  const [y, m] = month.split("-").map(Number);
  const [showMonth, setShowMonth] = useState(false);
  // Şu anki saat çizgisi (sunucu saatiyle değil, telefonun saatiyle)
  const [nowMin, setNowMin] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      setNowMin(n.getHours() * 60 + n.getMinutes());
    };
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, []);
  const goToday = () => {
    setMonth(today.slice(0, 7));
    setDay(today);
  };
  const pick = (d: string) => {
    setDay(d);
    if (d.slice(0, 7) !== month) setMonth(d.slice(0, 7));
  };

  const filters = (
    <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5" data-noswipe>
      {(
        [
          ["hepsi", "Hepsi", null],
          ["ben", me.name, me.bg],
          ["o", partner.name, partner.bg],
          ["ortak", "Ortak", "var(--brand)"],
          ["calisma", "Çalışma", null],
        ] as const
      ).map(([k, label, dot]) => (
        <button
          key={k}
          onClick={() => setFilter(k)}
          className={`chip shrink-0 px-3 py-1.5 ${filter === k ? "bg-brand text-on-brand" : "bg-white/50 text-ink/70"}`}
        >
          {dot && <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: dot }} />}
          {label}
        </button>
      ))}
    </div>
  );

  // Ay ızgarası: kenarlıksız yuvarlak günler, etkinlikler renkli noktalar
  const grid = (compact: boolean) => (
    <div data-noswipe>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-ink/50">
        {WEEKDAYS_SHORT.map((w) => (
          <div key={w} className="py-1">
            {w.slice(0, compact ? 1 : 3)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const all = occ.get(d) ?? [];
          const vibe = all.find((o) => o.ev.kind === "vibe")?.ev;
          const list = all.filter((o) => o.ev.kind !== "vibe");
          const inMonth = d.slice(0, 7) === month;
          const sel = d === day;
          const isToday = d === today;
          return (
            <button
              key={d}
              onClick={() => pick(d)}
              className={`relative flex flex-col items-center rounded-[0.9rem] pt-1.5 transition ${compact ? "h-11" : "h-[3.6rem]"} ${inMonth ? "" : "opacity-35"} ${
                sel ? "ring-2 ring-brand" : ""
              } ${!vibe && sel ? "bg-white/70" : !vibe ? "hover:bg-white/40" : ""}`}
              style={vibe ? { background: vibeBackground(vibe), color: "#fff" } : undefined}
              aria-label={`${formatLong(d)}${vibe ? `, ${vibe.title}` : ""}${list.length ? `, ${list.length} etkinlik` : ""}`}
              aria-pressed={sel}
            >
              <span
                className={`grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold ${
                  isToday ? (vibe ? "bg-white text-ink" : "bg-brand text-on-brand") : ""
                }`}
              >
                {Number(d.slice(8))}
              </span>
              {!compact && vibe && (
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] leading-3 font-semibold drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]">{vibe.title}</span>
              )}
              <span className="absolute bottom-1.5 flex gap-[3px]">
                {list.slice(0, 3).map(({ ev }) => (
                  <span
                    key={ev.id}
                    className={`h-[5px] rounded-full ${ev.kind === "calisma" ? "w-2.5 opacity-60" : "w-[5px]"}`}
                    style={{ background: vibe ? "#fff" : colorOf(ev).bg }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const header = (
    <div className="flex items-center gap-2">
      <button onClick={goToday} className="min-w-0 flex-1 text-left" title="Bugüne dön">
        <span className="font-serif text-2xl">{MONTHS[m - 1]}</span> <span className="text-lg text-ink/50">{y}</span>
      </button>
      {(month !== today.slice(0, 7) || day !== today) && (
        <button onClick={goToday} className="chip bg-white/60 px-2.5 py-1 text-ink/80">
          Bugün
        </button>
      )}
      <button className="grid h-9 w-9 place-items-center rounded-full bg-white/60 text-lg" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Önceki ay">
        ‹
      </button>
      <button className="grid h-9 w-9 place-items-center rounded-full bg-white/60 text-lg" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Sonraki ay">
        ›
      </button>
    </div>
  );

  const eventRow = ({ ev }: { ev: CalEvent }) => {
    const c = colorOf(ev);
    const p = who(ev);
    return (
      <button key={ev.id} className="glass flex w-full items-center gap-3 rounded-[1.2rem] p-3 text-left" onClick={() => onEdit(ev)}>
        {ev.kind === "vibe" ? (
          <span className="h-11 w-11 shrink-0 rounded-[0.9rem]" style={{ background: vibeBackground(ev) }} />
        ) : (
          <span className="flex w-11 shrink-0 flex-col items-center text-center">
            <span className="text-sm font-bold">{ev.all_day || !ev.start_time ? "Tüm" : ev.start_time}</span>
            <span className="text-[11px] text-ink/55">{ev.all_day || !ev.start_time ? "gün" : (ev.end_time ?? "")}</span>
          </span>
        )}
        <span className="w-1 self-stretch rounded-full" style={{ background: ev.kind === "vibe" ? "transparent" : c.bg }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{ev.title}</span>
          <span className="block text-xs text-ink/60">
            {ev.kind === "calisma" ? "Çalışma" : ev.kind === "vibe" ? "Vibe" : "Etkinlik"}
            {ev.repeat !== "none" ? " · tekrarlı" : ""}
            {ev.remind ? " · ⏰" : ""}
            {ev.notes ? ` · ${ev.notes}` : ""}
          </span>
        </span>
        <span className="text-lg" title={p ? p.name : "İkimiz"}>
          {p ? p.emoji : `${me.emoji}${partner.emoji}`}
        </span>
      </button>
    );
  };

  const dayList = occ.get(day) ?? [];
  const dayHead = (
    <div className="mt-5 flex items-end justify-between px-1">
      <div>
        <div className="text-xs font-semibold tracking-wider text-ink/55 uppercase">{day === today ? "Bugün" : WEEKDAYS_LONG[weekday(day)]}</div>
        <h2 className="font-serif text-2xl">{formatLong(day).split(" ").slice(0, 2).join(" ")}</h2>
      </div>
      <button className="btn bg-brand px-3.5 py-2 text-sm text-on-brand" onClick={onNew}>
        + Ekle
      </button>
    </div>
  );
  const empty = <p className="glass rounded-[1.2rem] p-4 text-center text-sm text-ink/60">Bu gün boş. Bir şey planlayın mı? 💫</p>;

  // ---------------------------------------------------------------- 1: cam ay + gün ajandası
  if (look === "1")
    return (
      <>
        <div className="glass rounded-[1.7rem] p-3.5">
          {header}
          <div className="mt-3">{grid(false)}</div>
          {filters}
        </div>
        {dayHead}
        <div className="mt-2 space-y-2">{dayList.length ? dayList.map(eventRow) : empty}</div>
      </>
    );

  // ---------------------------------------------------------------- 2: küçük ay + yaklaşanlar listesi
  if (look === "2") {
    const upto = addDays(day, 14);
    // Çalışma saatleri her gün tekrarlanıp listeyi kalabalıklaştırmasın: sadece "Çalışma" filtresinde
    const ahead = expand(filter === "calisma" ? shown : shown.filter((e) => e.kind !== "calisma"), day, upto);
    const days = [...ahead.keys()].sort().filter((d) => (ahead.get(d) ?? []).length);
    return (
      <>
        <div className="glass rounded-[1.7rem] p-3.5">
          {header}
          <div className="mt-2">{grid(true)}</div>
          {filters}
        </div>
        <div className="mt-5 flex items-end justify-between px-1">
          <h2 className="font-serif text-2xl">Yaklaşanlar</h2>
          <button className="btn bg-brand px-3.5 py-2 text-sm text-on-brand" onClick={onNew}>
            + Ekle
          </button>
        </div>
        <div className="mt-2 space-y-3">
          {days.length === 0 && empty}
          {days.map((d) => (
            <div key={d} className="flex gap-3">
              <button onClick={() => pick(d)} className={`flex w-12 shrink-0 flex-col items-center self-start rounded-2xl py-2 ${d === today ? "bg-brand text-on-brand" : "glass"}`}>
                <span className="text-[10px] font-semibold uppercase opacity-75">{WEEKDAYS_SHORT[weekday(d)]}</span>
                <span className="font-serif text-xl leading-none">{Number(d.slice(8))}</span>
                <span className="text-[10px] opacity-70">{MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}</span>
              </button>
              <div className="min-w-0 flex-1 space-y-2">{(ahead.get(d) ?? []).map(eventRow)}</div>
            </div>
          ))}
        </div>
      </>
    );
  }

  // ---------------------------------------------------------------- 3: hafta şeridi + saatlik gün planı
  const ws = addDays(day, -weekday(day));
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const weekOcc = expand(shown, week[0], week[6]);
  const H0 = 7, H1 = 24, PX = 44;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const timed = dayList.filter(({ ev }) => !ev.all_day && ev.start_time && ev.kind !== "vibe");
  const allDay = dayList.filter(({ ev }) => ev.all_day || !ev.start_time || ev.kind === "vibe");
  // Çakışanlar yan yana
  const cols: number[] = [];
  const lanes: string[] = [];
  timed.forEach(({ ev }, i) => {
    const st = ev.start_time!;
    let lane = lanes.findIndex((end) => end <= st);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = ev.end_time ?? st;
    cols[i] = lane;
  });
  const laneCount = Math.max(1, lanes.length);
  return (
    <>
      <div className="glass rounded-[1.7rem] p-3.5">
        <div className="flex items-center gap-2">
          <button onClick={() => setShowMonth(!showMonth)} className="min-w-0 flex-1 text-left">
            <span className="font-serif text-2xl">{MONTHS[Number(day.slice(5, 7)) - 1]}</span>{" "}
            <span className="text-lg text-ink/50">{day.slice(0, 4)}</span> <span className="text-sm text-ink/50">{showMonth ? "▴" : "▾"}</span>
          </button>
          {day !== today && (
            <button onClick={goToday} className="chip bg-white/60 px-2.5 py-1 text-ink/80">
              Bugün
            </button>
          )}
          <button className="grid h-9 w-9 place-items-center rounded-full bg-white/60 text-lg" onClick={() => pick(addDays(day, -7))} aria-label="Önceki hafta">
            ‹
          </button>
          <button className="grid h-9 w-9 place-items-center rounded-full bg-white/60 text-lg" onClick={() => pick(addDays(day, 7))} aria-label="Sonraki hafta">
            ›
          </button>
        </div>
        {showMonth ? (
          <div className="mt-2">{grid(true)}</div>
        ) : (
          <div className="mt-3 grid grid-cols-7 gap-1" data-noswipe>
            {week.map((d) => {
              const list = weekOcc.get(d) ?? [];
              const vibe = list.find((o) => o.ev.kind === "vibe")?.ev;
              const sel = d === day;
              return (
                <button
                  key={d}
                  onClick={() => pick(d)}
                  className={`flex flex-col items-center rounded-2xl py-2 ${sel ? "bg-brand text-on-brand shadow-md" : vibe ? "text-white" : "bg-white/40"}`}
                  style={!sel && vibe ? { background: vibeBackground(vibe) } : undefined}
                >
                  <span className="text-[10px] font-semibold uppercase opacity-75">{WEEKDAYS_SHORT[weekday(d)]}</span>
                  <span className={`font-serif text-lg leading-tight ${d === today && !sel ? "underline decoration-2 underline-offset-4" : ""}`}>{Number(d.slice(8))}</span>
                  <span className="mt-0.5 flex h-1.5 gap-[2px]">
                    {list
                      .filter((o) => o.ev.kind !== "vibe")
                      .slice(0, 3)
                      .map(({ ev }) => (
                        <span key={ev.id} className="h-1.5 w-1.5 rounded-full" style={{ background: sel || vibe ? "#fff" : colorOf(ev).bg }} />
                      ))}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {filters}
      </div>
      {dayHead}
      {allDay.length > 0 && <div className="mt-2 space-y-2">{allDay.map(eventRow)}</div>}
      <div className="glass relative mt-2 overflow-hidden rounded-[1.4rem] py-2 pr-2" style={{ height: (H1 - H0) * PX + 16 }}>
        {Array.from({ length: H1 - H0 + 1 }, (_, i) => (
          <div key={i} className="absolute right-2 left-0 flex items-center gap-2" style={{ top: 8 + i * PX - 7 }}>
            <span className="w-11 text-right text-[10px] font-semibold text-ink/45">{String(H0 + i).padStart(2, "0")}:00</span>
            <span className="h-px flex-1 bg-ink/10" />
          </div>
        ))}
        {day === today && nowMin !== null && nowMin >= H0 * 60 && nowMin <= H1 * 60 && (
          <div className="absolute right-2 left-12 z-[2] flex items-center" style={{ top: 8 + ((nowMin - H0 * 60) / 60) * PX }}>
            <span className="h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-danger" />
            <span className="h-[2px] flex-1 bg-danger" />
          </div>
        )}
        {timed.map(({ ev }, i) => {
          const st = Math.max(toMin(ev.start_time!), H0 * 60);
          const en = Math.min(ev.end_time ? toMin(ev.end_time) : st + 60, H1 * 60);
          const c = colorOf(ev);
          const w = `calc((100% - 3.5rem) / ${laneCount})`;
          return (
            <button
              key={ev.id}
              onClick={() => onEdit(ev)}
              className="absolute z-[1] overflow-hidden rounded-xl px-2 py-1 text-left text-white shadow-sm"
              style={{
                top: 8 + ((st - H0 * 60) / 60) * PX,
                height: Math.max(26, ((en - st) / 60) * PX - 3),
                left: `calc(3.25rem + ${w} * ${cols[i]})`,
                width: `calc(${w} - 4px)`,
                background: ev.kind === "calisma" ? `color-mix(in srgb, ${c.bg} 55%, transparent)` : c.bg,
              }}
            >
              <span className="block truncate text-xs font-semibold">{ev.title}</span>
              <span className="block truncate text-[10px] opacity-85">{timeText(ev)}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function EventSheet({ ev, me, partner, onClose }: { ev: Partial<CalEvent>; me: Person; partner: Person; onClose: () => void }) {
  const [v, setV] = useState({
    title: ev.title ?? "",
    kind: (ev.kind ?? "etkinlik") as EventKind,
    who: (ev.person_id === me.id ? "me" : ev.person_id === partner.id ? "partner" : "both") as "me" | "partner" | "both",
    start_date: ev.start_date ?? "",
    end_date: ev.end_date ?? ev.start_date ?? "",
    all_day: ev.all_day ?? true,
    start_time: ev.start_time ?? "09:00",
    end_time: ev.end_time ?? "18:00",
    repeat: (ev.repeat ?? "none") as Repeat,
    repeat_days: ev.repeat_days?.length ? ev.repeat_days : ev.start_date ? [weekday(ev.start_date)] : [],
    repeat_until: ev.repeat_until ?? "",
    notes: ev.notes ?? "",
    remind: ev.remind ?? null,
    vibe_color: ev.vibe_color ?? "sevgililer",
    vibe_pattern: ev.vibe_pattern ?? "kalp",
  });
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));

  const save = () =>
    start(async () => {
      setErr(null);
      const r = await saveEventAction({ ...v, id: ev.id });
      if ("error" in r && r.error) setErr(r.error);
      else onClose();
    });
  const remove = () => {
    if (!ev.id || !confirm(`"${ev.title}" silinsin mi?${ev.repeat !== "none" ? " (Tüm tekrarlarıyla)" : ""}`)) return;
    start(async () => {
      await deleteEventAction(ev.id!);
      onClose();
    });
  };
  const seg = (active: boolean) => `flex-1 rounded-xl px-2 py-2 text-sm ${active ? "bg-surface font-semibold text-brand shadow-sm" : "text-muted"}`;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose} role="dialog" aria-modal="true">
        <div
          className="safe-bottom max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-bg p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl">{ev.id ? "Düzenle" : v.kind === "calisma" ? "Çalışma saati ekle" : v.kind === "vibe" ? "Vibe ekle" : "Etkinlik ekle"}</h2>
            <button onClick={onClose} className="rounded-full p-1 text-muted" aria-label="Kapat">
              ✕
            </button>
          </div>
          <div className="space-y-3">
            <div className="flex gap-1 rounded-2xl bg-line/60 p-1">
              <button className={seg(v.kind === "etkinlik")} onClick={() => set("kind", "etkinlik")}>
                Etkinlik
              </button>
              <button
                className={seg(v.kind === "calisma")}
                onClick={() => setV((s) => ({ ...s, kind: "calisma", all_day: false, repeat: s.repeat === "none" ? "weekly" : s.repeat, repeat_days: s.repeat_days.length > 1 ? s.repeat_days : [0, 1, 2, 3, 4], title: s.title || "İş" }))}
              >
                Çalışma
              </button>
              <button
                className={seg(v.kind === "vibe")}
                onClick={() => setV((s) => ({ ...s, kind: "vibe", who: "both", repeat: s.kind === "calisma" ? "none" : s.repeat, title: s.kind === "calisma" && s.title === "İş" ? "" : s.title }))}
              >
                Vibe
              </button>
            </div>
            {v.kind === "vibe" && (
              <div className="space-y-2 rounded-2xl bg-surface p-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-14 w-14 shrink-0 items-end justify-center rounded-xl pb-1 text-[10px] font-semibold text-white"
                    style={{ background: vibeBackground(v) }}
                  >
                    {v.title.slice(0, 8)}
                  </span>
                  <p className="text-xs text-muted">Seçtiğin renk ve desen takvimde bu günlerin kutusunu tamamen kaplar; diğer etkinlikler kutunun altında görünür.</p>
                </div>
                <div className="text-xs font-semibold text-muted">Renk (temalardan)</div>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Renk">
                  {VIBE_COLORS.map((c) => (
                    <button
                      key={c.key}
                      role="radio"
                      aria-checked={v.vibe_color === c.key}
                      aria-label={c.name}
                      title={c.name}
                      onClick={() => set("vibe_color", c.key)}
                      className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[9.5px] leading-tight text-muted ${v.vibe_color === c.key ? "bg-bg font-semibold text-ink" : ""}`}
                    >
                      <span
                        className={`h-7 w-7 rounded-full ${v.vibe_color === c.key ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : ""}`}
                        style={{ background: c.color }}
                      />
                      <span className="max-w-full truncate px-0.5">{c.name}</span>
                    </button>
                  ))}
                </div>
                <div className="text-xs font-semibold text-muted">Desen (temaların motifleri)</div>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Desen">
                  {VIBE_PATTERNS.map((p) => (
                    <button
                      key={p.key}
                      role="radio"
                      aria-checked={v.vibe_pattern === p.key}
                      onClick={() => set("vibe_pattern", p.key)}
                      className={`flex h-12 items-end justify-center rounded-xl pb-1 text-[10.5px] font-semibold text-white ${v.vibe_pattern === p.key ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : ""}`}
                      style={{ background: vibeBackground({ vibe_color: v.vibe_color, vibe_pattern: p.key }) }}
                    >
                      <span className="drop-shadow-[0_1px_1px_rgb(0_0_0/0.4)]">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <input className="input" value={v.title} onChange={(e) => set("title", e.target.value)} placeholder={v.kind === "calisma" ? "Örn: İş, Vardiya, Ders" : v.kind === "vibe" ? "Örn: Sevgili date'i 💕, Hafta sonu kaçamağı" : "Örn: Doktor, Yemek, Konser"} maxLength={80} aria-label="Başlık" />
            <div className="flex gap-1 rounded-2xl bg-line/60 p-1">
              {(
                [
                  ["me", `${me.emoji} Ben`],
                  ["partner", `${partner.emoji} ${partner.name}`],
                  ["both", "İkimiz"],
                ] as const
              ).map(([k, label]) => (
                <button key={k} className={seg(v.who === k)} onClick={() => set("who", k)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-muted">
                Başlangıç
                <input type="date" className="input mt-1 px-2 py-2 text-sm" value={v.start_date} onChange={(e) => setV((s) => ({ ...s, start_date: e.target.value, end_date: s.end_date < e.target.value ? e.target.value : s.end_date }))} />
              </label>
              <label className="text-xs font-semibold text-muted">
                {v.kind === "vibe" ? "Bitiş (bu güne kadar boyanır)" : "Bitiş"}
                <input type="date" className="input mt-1 px-2 py-2 text-sm" value={v.end_date} min={v.start_date} onChange={(e) => set("end_date", e.target.value)} />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[var(--brand)]" checked={v.all_day} onChange={(e) => set("all_day", e.target.checked)} />
              Tüm gün
            </label>
            {!v.all_day && (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-muted">
                  Saat
                  <input type="time" className="input mt-1 px-2 py-2 text-sm" value={v.start_time} onChange={(e) => set("start_time", e.target.value)} />
                </label>
                <label className="text-xs font-semibold text-muted">
                  Bitiş saati
                  <input type="time" className="input mt-1 px-2 py-2 text-sm" value={v.end_time} onChange={(e) => set("end_time", e.target.value)} />
                </label>
              </div>
            )}
            <div>
              <div className="mb-1 text-xs font-semibold text-muted">Tekrar</div>
              <div className="flex gap-1 rounded-2xl bg-line/60 p-1">
                {(
                  [
                    ["none", "Yok"],
                    ["weekly", "Haftalık"],
                    ["monthly", "Aylık"],
                    ["yearly", "Yıllık"],
                  ] as const
                ).map(([k, label]) => (
                  <button key={k} className={seg(v.repeat === k)} onClick={() => set("repeat", k)}>
                    {label}
                  </button>
                ))}
              </div>
              {v.repeat === "weekly" && (
                <div className="mt-2 flex gap-1">
                  {WEEKDAYS_SHORT.map((w, i) => {
                    const on = v.repeat_days.includes(i);
                    return (
                      <button
                        key={w}
                        className={`flex-1 rounded-xl py-1.5 text-xs ${on ? "bg-brand text-on-brand" : "bg-surface text-muted"}`}
                        onClick={() => set("repeat_days", on ? v.repeat_days.filter((d) => d !== i) : [...v.repeat_days, i])}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
              )}
              {v.repeat !== "none" && (
                <label className="mt-2 block text-xs font-semibold text-muted">
                  Tekrar şu tarihe kadar (boş: hep)
                  <input type="date" className="input mt-1 px-2 py-2 text-sm" value={v.repeat_until} min={v.start_date} onChange={(e) => set("repeat_until", e.target.value)} />
                </label>
              )}
            </div>
            <label className="block text-xs font-semibold text-muted">
              Hatırlatma
              <select className="input mt-1 px-2 py-2 text-sm" value={v.remind ?? ""} onChange={(e) => set("remind", e.target.value ? Number(e.target.value) : null)}>
                <option value="">Yok</option>
                <option value="15">15 dakika önce</option>
                <option value="30">30 dakika önce</option>
                <option value="60">1 saat önce</option>
                <option value="120">2 saat önce</option>
                <option value="1440">1 gün önce</option>
              </select>
            </label>
            <textarea className="input min-h-16 text-sm" value={v.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Not (isteğe bağlı)" maxLength={500} aria-label="Not" />
            {err && <p className="text-sm font-semibold text-danger">{err}</p>}
            <div className="flex gap-2">
              {ev.id && (
                <button className="btn bg-surface text-danger" onClick={remove} disabled={busy}>
                  Sil
                </button>
              )}
              <button className="btn flex-1 bg-brand text-on-brand" onClick={save} disabled={busy}>
                {busy ? "..." : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
