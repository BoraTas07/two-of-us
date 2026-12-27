import Link from "next/link";
import { ART, patternUrl } from "@/components/biz-art";
import Hero from "@/components/hero";
import { Icon, type IconName } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { weekProgress, weeklyGoalTarget, xpTotals } from "@/lib/game";
import { todayStr, weekStart } from "@/lib/time";
import { colorOf } from "@/lib/types";
import { loadState, personSummary } from "@/lib/views";
import { Avatar, ProgressBar } from "@/components/ui";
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

function km(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km`;
}

export const metadata = { title: "Biz — Two Of Us" };

export default async function UsPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const vq = (await searchParams).v;
  const art = vq === "1" || vq === "2" || vq === "3" || vq === "4" ? vq : null;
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
  const locText = partnerLoc
    ? `${locAgo(partnerLoc.updatedAt)}${myLoc ? ` · ${km(distanceMeters(myLoc, partnerLoc))}` : ""}`
    : mySharing ? "Açık" : "Kapalı";
  const partnerSong = songs.find((x) => x.profile_id === partner.id);
  const answered = question.answers.some((a) => a.profile_id === me.id);

  type Cat = { href: string; icon: IconName; emoji: string; label: string; sub: string; tone: string };
  const cats: Cat[] = [
    { href: "/sorular", icon: "question", emoji: "❓", label: "Günün sorusu", sub: answered ? "Cevapladın" : "Cevapla", tone: "var(--ice)" },
    { href: "/sarkilar", icon: "music", emoji: "🎵", label: "Şarkı", sub: partnerSong ? partnerSong.title : "Paylaş", tone: "var(--rose)" },
    { href: "/sensiz", icon: "mail", emoji: "💌", label: "Sensiz", sub: unseenM.count ? `${unseenM.count} yeni` : "Paylaş", tone: "var(--brand)" },
    { href: "/liste", icon: "cart", emoji: "🛒", label: "Alışveriş", sub: shopCount ? `${shopCount} ürün` : "Liste boş", tone: "var(--sage)" },
    { href: "/hayaller", icon: "star", emoji: "✨", label: "Hayaller", sub: `${openDreams} sırada`, tone: "var(--xp)" },
    { href: "/anilar", icon: "calendar", emoji: "📸", label: "Anılar", sub: "Günler", tone: "var(--accent)" },
    { href: "/konum", icon: "pin", emoji: "📍", label: "Konum", sub: locText, tone: "var(--ice)" },
    { href: "/istatistik", icon: "chart", emoji: "📊", label: "İstatistik", sub: "30 gün", tone: "var(--sage)" },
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
  const cA = colorOf(A.profile.color), cB = colorOf(Bp.profile.color);
  const goalLine = reached ? "Haftalık hedef tamam 🎉" : `Haftalık ortak hedef ${progress.total}/${target} 🥕`;

  // Cam kart sınıfları
  const glassLight = "border border-white/60 bg-white/45 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_8px_24px_rgba(60,40,30,.10)]";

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
  const hero = <Hero title="Biz" desc={<>{me.name} & {partner.name} · ortak köşeniz</>} />;

    return (
      <>
        {hero}
        <div className="relative -mx-4 overflow-hidden px-4 pt-1 pb-4">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-10 -left-16 h-64 w-64 rounded-full opacity-60 blur-3xl" style={{ background: cA.bg }} />
            <div className="absolute top-24 -right-16 h-64 w-64 rounded-full opacity-60 blur-3xl" style={{ background: cB.bg }} />
            <div className="absolute bottom-0 left-1/4 h-56 w-56 rounded-full opacity-45 blur-3xl" style={{ background: "var(--head)" }} />
          </div>
          <div className={`relative rounded-[1.6rem] p-4 ${glassLight}`}>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
              <div className="flex flex-col items-center">
                <Avatar emoji={A.profile.emoji} color={A.profile.color} size={56} ring />
                <div className="mt-1 font-black">{A.profile.name}</div>
                <div className="text-[11px] font-extrabold" style={{ color: cA.dark }}>Sv. {A.level.level} · {A.level.title}</div>
              </div>
              <div className="font-serif text-2xl text-ink/50">&amp;</div>
              <div className="flex flex-col items-center">
                <Avatar emoji={Bp.profile.emoji} color={Bp.profile.color} size={56} ring />
                <div className="mt-1 font-black">{Bp.profile.name}</div>
                <div className="text-[11px] font-extrabold" style={{ color: cB.dark }}>Sv. {Bp.level.level} · {Bp.level.title}</div>
              </div>
            </div>
            <div className="mt-3 divide-y divide-white/70">
              {metrics.map((m) => (
                <div key={m.label} className="grid grid-cols-[1fr_auto_1fr] items-center py-1.5 text-center">
                  <span className={`text-lg ${m.a > m.b ? "font-black" : "font-semibold text-ink/60"}`} style={m.a > m.b ? { color: cA.dark } : undefined}>{m.a}</span>
                  <span className="min-w-28 text-xs font-bold text-ink/70">{m.emoji} {m.label}</span>
                  <span className={`text-lg ${m.b > m.a ? "font-black" : "font-semibold text-ink/60"}`} style={m.b > m.a ? { color: cB.dark } : undefined}>{m.b}</span>
                </div>
              ))}
            </div>
            <div className="mt-2">
              <ProgressBar value={progress.total} max={target} color="var(--head)" height={8} />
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
            {cats.map((c) => {
              const solid = art === "4";
              const bg =
                art === "2"
                  ? `${patternUrl(c.emoji)}, linear-gradient(145deg, color-mix(in srgb, ${c.tone} 24%, transparent), transparent 70%)`
                  : solid
                    ? `linear-gradient(150deg, color-mix(in srgb, ${c.tone} 88%, white), color-mix(in srgb, ${c.tone} 80%, black))`
                    : `linear-gradient(145deg, color-mix(in srgb, ${c.tone} 22%, transparent), transparent 65%)`;
              return (
                <Link
                  key={c.href}
                  href={c.href}
                  className={`relative flex h-32 flex-col justify-between overflow-hidden rounded-[1.6rem] p-4 transition active:scale-[0.97] ${
                    solid ? "border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_rgba(60,40,30,.18)]" : glassLight
                  }`}
                  style={{ backgroundImage: bg }}
                >
                  {!art && (
                    <span aria-hidden className="pointer-events-none absolute -right-5 -bottom-5 opacity-[0.13]" style={{ color: c.tone }}>
                      <Icon name={c.icon} size={104} strokeWidth={1.4} />
                    </span>
                  )}
                  {art === "1" && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -right-3 -bottom-4 text-[66px] leading-none drop-shadow-[0_8px_12px_rgba(0,0,0,.18)]"
                      style={{ transform: "rotate(-14deg)" }}
                    >
                      {c.emoji}
                    </span>
                  )}
                  {(art === "3" || solid) && (
                    <svg
                      aria-hidden
                      viewBox="0 0 100 100"
                      className={`pointer-events-none absolute -right-2 -bottom-2 h-[92px] w-[92px] ${solid ? "opacity-35" : ""}`}
                      style={{ color: solid ? "#fff" : c.tone }}
                    >
                      {ART[c.href]}
                    </svg>
                  )}
                  {solid ? (
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/25 text-white backdrop-blur">
                      <Icon name={c.icon} size={22} strokeWidth={2} />
                    </span>
                  ) : art === "1" ? (
                    <span />
                  ) : (
                    <span className="grid h-11 w-11 place-items-center rounded-2xl text-white shadow-[0_6px_14px_rgba(0,0,0,.15)]" style={{ background: c.tone }}>
                      <Icon name={c.icon} size={22} strokeWidth={2} />
                    </span>
                  )}
                  <span className="relative min-w-0">
                    <span className={`block text-[17px] leading-tight font-black ${solid ? "text-white" : "text-ink"}`}>{c.label}</span>
                    <span className={`mt-0.5 block truncate text-[13px] font-semibold ${solid ? "text-white/80" : "text-ink/65"}`}>{c.sub}</span>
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
