import { requireUser } from "@/lib/auth";
import { allEvents } from "@/lib/events";
import { todayStr } from "@/lib/time";
import { colorOf } from "@/lib/types";
import Hero from "@/components/hero";
import Calendar from "@/components/calendar";

export const metadata = { title: "Takvim — Two Of Us" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ gun?: string }> }) {
  const { me, partner } = await requireUser();
  const sp = await searchParams;
  const today = todayStr();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.gun ?? "") ? sp.gun! : today;
  const events = await allEvents();
  const P = (p: typeof me) => ({ id: p.id, name: p.name, emoji: p.emoji, bg: colorOf(p.color).bg, soft: colorOf(p.color).soft });
  return (
    <>
      <Hero title="Takvim" desc="Ortak takviminiz: etkinlikler ve çalışma saatleri" />
      <Calendar key={day} events={events} me={P(me)} partner={P(partner)} today={today} initialDay={day} />
    </>
  );
}
