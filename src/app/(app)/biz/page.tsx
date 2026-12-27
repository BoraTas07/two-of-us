import Link from "next/link";
import Hero from "@/components/hero";
import { Icon, type IconName } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { weekProgress, weeklyGoalTarget, xpTotals } from "@/lib/game";
import { todayStr, weekStart } from "@/lib/time";
import { loadState, personSummary } from "@/lib/views";
import { ProgressBar } from "@/components/ui";
import GoalEditor from "@/components/goal-editor";
import { todayQuestion } from "@/lib/questions";
import { openCount } from "@/lib/shopping";
import { listDreams } from "@/lib/dreams";
import { songsForDay } from "@/lib/songs";
import { unseenMoments } from "@/lib/moments";
import { distanceMeters, locationOf, sharingOf } from "@/lib/location";

function locAgo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return min < 1 ? "az önce" : min < 60 ? `${min} dk önce` : min < 1440 ? `${Math.round(min / 60)} sa önce` : "1+ gün önce";
}

/** Biz sayfasının sade toprak paleti: kiremit, zeytin yeşili, kum; zemin krem */
const EARTH = ["#b4583c", "#6f7445", "#c9a97c"];
const CREAM = "#f6efe3";
const INK = "#3b2f27";

function km(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km`;
}

export const metadata = { title: "Biz — Two Of Us" };

export default async function UsPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const vq = (await searchParams).v;
  const look = vq === "2" || vq === "3" ? vq : "1";
  const { me, partner } = await requireUser();
  const today = todayStr();
  const week = weekStart(today);
  const state = await loadState(today);
  const totals = await xpTotals();
  const people = [await personSummary(me, state, totals), await personSummary(partner, state, totals, me.id)];
  const target = await weeklyGoalTarget();
  const progress = await weekProgress(week);
  const reached = progress.total >= target;
  const [{ n: goalsDone }] = await sql<{ n: number }[]>`select count(*)::int as n from goal_weeks`;
  const badgeRows = await sql<{ profile_id: number; badge_id: string; earned_at: Date }[]>`
    select profile_id, badge_id, earned_at from profile_badges`;
  const [songs, unseenM, mySharing, myLoc, partnerLoc, question, shopCount, dreams] = await Promise.all([
    songsForDay(today),
    unseenMoments(me.id),
    sharingOf(me.id),
    locationOf(me.id),
    locationOf(partner.id),
    todayQuestion(),
    openCount(),
    listDreams(),
  ]);
  const openDreams = dreams.filter((d) => !d.done_at).length;
  const owned = (pid: number) => new Map(badgeRows.filter((b) => b.profile_id === pid).map((b) => [b.badge_id, b.earned_at]));

  const earned = (pid: number) => owned(pid).size;
  const locText = partnerLoc ? `${locAgo(partnerLoc.updatedAt)}${myLoc ? ` · ${km(distanceMeters(myLoc, partnerLoc))}` : ""}` : mySharing ? "Açık" : "Kapalı";
  const partnerSong = songs.find((x) => x.profile_id === partner.id);
  const answered = question.answers.some((a) => a.profile_id === me.id);

  type Cat = { href: string; icon: IconName; emoji: string; label: string; sub: string };
  const cats: Cat[] = [
    { href: "/sorular", icon: "question", emoji: "❓", label: "Günün sorusu", sub: answered ? "Cevapladın" : "Cevapla" },
    { href: "/sarkilar", icon: "music", emoji: "🎵", label: "Şarkı", sub: partnerSong ? partnerSong.title : "Paylaş" },
    { href: "/sensiz", icon: "mail", emoji: "💌", label: "Sensiz", sub: unseenM.count ? `${unseenM.count} yeni` : "Paylaş" },
    { href: "/liste", icon: "cart", emoji: "🛒", label: "Alışveriş", sub: shopCount ? `${shopCount} ürün` : "Liste boş" },
    { href: "/hayaller", icon: "star", emoji: "✨", label: "Hayaller", sub: `${openDreams} sırada` },
    { href: "/anilar", icon: "calendar", emoji: "📸", label: "Anılar", sub: "Günler" },
    { href: "/konum", icon: "pin", emoji: "📍", label: "Konum", sub: locText },
    { href: "/istatistik", icon: "chart", emoji: "📊", label: "İstatistik", sub: "30 gün" },
  ];

  // Karşılaştırma ölçüleri
  const [A, Bp] = people;
  const metrics: { label: string; emoji: string; a: number; b: number; fmt?: (n: number) => string }[] = [
    { label: "Bugün", emoji: "✅", a: A.todayCount.done, b: Bp.todayCount.done },
    { label: "Seri", emoji: "🔥", a: A.streak, b: Bp.streak },
    { label: "Havuç", emoji: "🥕", a: A.xp, b: Bp.xp },
    { label: "Bu hafta ortak", emoji: "💞", a: progress.byProfile.get(A.profile.id) ?? 0, b: progress.byProfile.get(Bp.profile.id) ?? 0 },
    { label: "Rozet", emoji: "🏅", a: earned(A.profile.id), b: earned(Bp.profile.id) },
  ];
  const goalLine = reached ? "Haftalık hedef tamam 🎉" : `Haftalık ortak hedef ${progress.total}/${target} 🥕`;

  const howItWorks = (
    <details className="card mt-6 p-4 text-sm font-semibold text-muted">
      <summary className="cursor-pointer list-none font-black text-ink">Nasıl çalışır? ›</summary>
      <ul className="mt-2 list-inside list-disc space-y-1">
        <li>Görev bitirince 🥕 havuç kazanırsın. Toplam havucun arttıkça seviye atlarsın; mağazada harcaman seviyeni düşürmez.</li>
        <li>O günün tüm görevlerini bitirirsen 🔥 serin bir gün uzar.</li>
        <li>Bir gün kaçırırsan 🧊 joker otomatik devreye girer ve serini korur. Her ay 2 joker yenilenir.</li>
        <li>7 ve 30 günlük serilerde bonus havuç var.</li>
        <li>Haftalık ortak hedefi sadece 💞 ortak görevler doldurur. Ulaşırsanız ikinize de +50 🥕.</li>
      </ul>
    </details>
  );
  const hero = (
    <Hero
      title="Biz"
      desc={
        <>
          {me.name} & {partner.name} · ortak köşeniz
        </>
      }
    />
  );

  return (
    <>
      {hero}
      <div className="relative -mx-4 overflow-hidden px-4 pt-1 pb-4">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-10 -left-16 h-64 w-64 rounded-full opacity-40 blur-3xl" style={{ background: EARTH[0] }} />
          <div className="absolute top-24 -right-16 h-64 w-64 rounded-full opacity-40 blur-3xl" style={{ background: EARTH[1] }} />
          <div className="absolute bottom-0 left-1/4 h-56 w-56 rounded-full opacity-45 blur-3xl" style={{ background: EARTH[2] }} />
        </div>
        <div
          className="relative rounded-[1.6rem] border border-white/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.8),0_8px_24px_rgba(60,40,30,.10)] backdrop-blur-xl"
          style={{ background: `color-mix(in srgb, ${CREAM} 72%, transparent)` }}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
            <div className="flex flex-col items-center">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-white/70 bg-white/60 text-[30px] shadow-[0_4px_12px_rgba(60,40,30,.10)]">
                {A.profile.emoji}
              </span>
              <div className="mt-1 font-black">{A.profile.name}</div>
              <div className="text-[11px] font-extrabold" style={{ color: "var(--muted)" }}>
                Sv. {A.level.level} · {A.level.title}
              </div>
            </div>
            <div className="font-serif text-2xl text-ink/50">&amp;</div>
            <div className="flex flex-col items-center">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-white/70 bg-white/60 text-[30px] shadow-[0_4px_12px_rgba(60,40,30,.10)]">
                {Bp.profile.emoji}
              </span>
              <div className="mt-1 font-black">{Bp.profile.name}</div>
              <div className="text-[11px] font-extrabold" style={{ color: "var(--muted)" }}>
                Sv. {Bp.level.level} · {Bp.level.title}
              </div>
            </div>
          </div>
          <div className="mt-3 divide-y divide-white/70">
            {metrics.map((m) => (
              <div key={m.label} className="grid grid-cols-[1fr_auto_1fr] items-center py-1.5 text-center">
                <span className={`text-lg ${m.a > m.b ? "font-black" : "font-semibold text-ink/60"}`} style={m.a > m.b ? { color: EARTH[0] } : undefined}>
                  {m.a}
                </span>
                <span className="min-w-28 text-xs font-bold text-ink/70">
                  {m.emoji} {m.label}
                </span>
                <span className={`text-lg ${m.b > m.a ? "font-black" : "font-semibold text-ink/60"}`} style={m.b > m.a ? { color: EARTH[0] } : undefined}>
                  {m.b}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2">
            <ProgressBar value={progress.total} max={target} color={EARTH[1]} height={8} />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-ink/70">
                {goalLine}
                <span className="block font-semibold text-ink/55">
                  {reached ? "İkinize de +50 🥕 verildi" : "Ulaşınca ikinize de +50 🥕"} · {goalsDone} kez başardınız
                </span>
              </div>
              <GoalEditor target={target} />
            </div>
          </div>
        </div>
        <nav aria-label="Bölümler" className="relative mt-4 grid grid-cols-2 gap-3">
          {cats.map((c, i) => {
            // Sade toprak paleti: kiremit, zeytin, kum (kremin üstünde)
            const tone = EARTH[i % 3];
            const onTone = tone === EARTH[2] ? INK : CREAM;
            if (look === "3")
              return (
                <Link
                  key={c.href}
                  href={c.href}
                  className="relative flex h-32 flex-col justify-between overflow-hidden rounded-[1.6rem] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_8px_20px_rgba(60,40,30,.14)] transition active:scale-[0.97]"
                  style={{ background: tone, color: onTone }}
                >
                  <Icon name={c.icon} size={24} strokeWidth={1.6} />
                  <span className="min-w-0">
                    <span className="block text-[17px] leading-tight font-bold">{c.label}</span>
                    <span className="mt-0.5 block truncate text-[13px] font-medium opacity-75">{c.sub}</span>
                  </span>
                </Link>
              );
            return (
              <Link
                key={c.href}
                href={c.href}
                className="relative flex h-32 flex-col justify-between overflow-hidden rounded-[1.6rem] border border-white/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.8),0_8px_20px_rgba(60,40,30,.08)] backdrop-blur-xl transition active:scale-[0.97]"
                style={{ background: `color-mix(in srgb, ${CREAM} 82%, transparent)` }}
              >
                {look === "2" ? (
                  <>
                    <span aria-hidden className="absolute -right-6 -bottom-6 h-[88px] w-[88px] rounded-full" style={{ background: tone }} />
                    <span aria-hidden className="absolute right-3.5 bottom-3.5" style={{ color: onTone }}>
                      <Icon name={c.icon} size={22} strokeWidth={1.7} />
                    </span>
                    <span />
                  </>
                ) : (
                  <span className="flex items-start justify-between" style={{ color: tone }}>
                    <Icon name={c.icon} size={26} strokeWidth={1.5} />
                    <span className="text-lg leading-none opacity-40" style={{ color: INK }}>
                      ›
                    </span>
                  </span>
                )}
                <span className={`relative min-w-0 ${look === "2" ? "pr-12" : ""}`} style={{ color: INK }}>
                  <span className="block text-[17px] leading-tight font-bold">{c.label}</span>
                  <span className="mt-0.5 block truncate text-[13px] font-medium opacity-60">{c.sub}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      {howItWorks}
    </>
  );
}
