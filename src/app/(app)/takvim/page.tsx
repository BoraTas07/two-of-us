import { requireUser } from "@/lib/auth";
import { allEvents } from "@/lib/events";
import { todayStr } from "@/lib/time";
import { colorOf } from "@/lib/types";
import Hero from "@/components/hero";
import { Blobs } from "@/components/ui";
import Calendar from "@/components/calendar";

export const metadata = { title: "Takvim — Two Of Us" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ gun?: string; g?: string }> }) {
  const { me, partner } = await requireUser();
  const sp = await searchParams;
  const today = todayStr();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.gun ?? "") ? sp.gun! : today;
  const events = await allEvents();
  const look = sp.g === "1" || sp.g === "2" || sp.g === "3" ? sp.g : undefined;
  const P = (p: typeof me) => ({ id: p.id, name: p.name, emoji: p.emoji, bg: colorOf(p.color).bg, soft: colorOf(p.color).soft });
  return (
    <>
      <Hero title="Takvim" desc="Ortak takviminiz: etkinlikler ve çalışma saatleri" />
      {look ? (
        <div className="relative isolate -mx-4 px-4 pb-2">
          <Blobs a={colorOf(me.color).bg} b={colorOf(partner.color).bg} />
          <Calendar key={day} events={events} me={P(me)} partner={P(partner)} today={today} initialDay={day} look={look} />
        </div>
      ) : (
        <Calendar key={day} events={events} me={P(me)} partner={P(partner)} today={today} initialDay={day} />
      )}
    </>
  );
}
