import Link from "next/link";
import Hero from "@/components/hero";
import { Icon, type IconName } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { BADGES } from "@/lib/badges";
import { sql } from "@/lib/db";
import { weekProgress, weeklyGoalTarget, xpTotals } from "@/lib/game";
import { addDays, formatShort, todayStr, weekStart } from "@/lib/time";
import { colorOf } from "@/lib/types";
import { loadState, personSummary } from "@/lib/views";
import { Avatar, Flame, ProgressBar, SectionTitle } from "@/components/ui";
import GoalEditor from "@/components/goal-editor";
import SongCard from "@/components/song-card";
import { QuestionCard } from "@/components/question-card";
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

type Variant = "a" | "b" | "c" | "now";

export default async function UsPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const vq = (await searchParams).v;
  const v: Variant = vq === "a" || vq === "b" || vq === "c" ? vq : "now";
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

  const tiles: { href: string; icon: IconName; label: string; sub: string; tone: string }[] = [
    { href: "/liste", icon: "cart", label: "Alışveriş", sub: shopCount ? `${shopCount} ürün` : "Liste boş", tone: "sage" },
    { href: "/hayaller", icon: "star", label: "Hayaller", sub: `${openDreams} sırada`, tone: "xp" },
    { href: "/anilar", icon: "calendar", label: "Anılar", sub: "Günler", tone: "rose" },
    { href: "/sorular", icon: "question", label: "Sorular", sub: "Arşiv & ekle", tone: "ice" },
    { href: "/sensiz", icon: "mail", label: "Sensiz", sub: unseenM.count ? `${unseenM.count} yeni` : "Paylaş", tone: "brand" },
    { href: "/istatistik", icon: "chart", label: "İstatistik", sub: "30 gün", tone: "accent" },
  ];
  const toneBg: Record<string, string> = {
    sage: "var(--sage)", xp: "var(--xp)", rose: "var(--rose)", ice: "var(--ice)", brand: "var(--brand)", accent: "var(--accent)",
  };
  const toneSoft: Record<string, string> = {
    sage: "var(--sage-soft)", xp: "var(--xp-soft)", rose: "var(--rose-soft)", ice: "var(--ice-soft)", brand: "var(--brand-soft)",
    accent: "color-mix(in srgb, var(--accent) 16%, var(--surface))",
  };
  const earnedCount = (pid: number) => owned(pid).size;
  const goalPct = Math.min(100, Math.round((progress.total / Math.max(1, target)) * 100));

  // Kazanılan rozetler büyük, kilitliler tek satırda katlanır
  const badgesCompact = (
    <>
      {[me, partner].map((p) => {
        const mine = owned(p.id);
        const got = BADGES.filter((b) => mine.has(b.id));
        const locked = BADGES.filter((b) => !mine.has(b.id));
        return (
          <section key={p.id}>
            <SectionTitle right={<span className="text-sm font-bold text-muted">{mine.size}/{BADGES.length}</span>}>
              {p.emoji} {p.id === me.id ? "Rozetlerin" : `${p.name} rozetleri`}
            </SectionTitle>
            <div className="card p-3">
              <div className="flex flex-wrap gap-2">
                {got.length ? (
                  got.map((b) => (
                    <span key={b.id} className="flex items-center gap-1.5 rounded-full bg-xp-soft py-1.5 pr-3 pl-2 text-sm font-black text-xp-ink" title={b.description}>
                      <span className="text-xl">{b.emoji}</span>
                      {b.name}
                    </span>
                  ))
                ) : (
                  <span className="text-sm font-semibold text-muted">Henüz rozet yok</span>
                )}
              </div>
              <details className="group mt-2">
                <summary className="cursor-pointer list-none text-sm font-extrabold text-brand">
                  🔒 {locked.length} rozet daha <span className="group-open:hidden">· göster</span>
                  <span className="hidden group-open:inline">· gizle</span>
                </summary>
                <ul className="mt-2 space-y-1.5">
                  {locked.map((b) => (
                    <li key={b.id} className="flex items-center gap-2 text-sm">
                      <span className="text-lg opacity-40 grayscale">{b.emoji}</span>
                      <span className="font-extrabold">{b.name}</span>
                      <span className="text-xs font-semibold text-muted">· {b.description}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </section>
        );
      })}
    </>
  );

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

  const questionSong = (
    <>
      <section id="soru" className="scroll-mt-24">
        <SectionTitle right={<Link href="/sorular" className="text-sm font-extrabold text-brand">Arşiv</Link>}>
          ❓ Günün sorusu
        </SectionTitle>
        <QuestionCard
          q={question}
          me={{ id: me.id, name: me.name, emoji: me.emoji }}
          partner={{ id: partner.id, name: partner.name, emoji: partner.emoji }}
        />
      </section>
      <section id="sarki" className="scroll-mt-24">
        <SectionTitle right={<Link href="/sarkilar" className="text-sm font-extrabold text-brand">Arşiv</Link>}>
          🎵 Günün şarkısı
        </SectionTitle>
        <SongCard
          mine={songs.find((x) => x.profile_id === me.id) ?? null}
          theirs={songs.find((x) => x.profile_id === partner.id) ?? null}
          partner={{ name: partner.name, emoji: partner.emoji }}
        />
      </section>
    </>
  );

  const locText = partnerLoc
    ? `${partner.name} · ${locAgo(partnerLoc.updatedAt)}${myLoc ? ` · ${km(distanceMeters(myLoc, partnerLoc))}` : ""}`
    : `Konum${mySharing ? "" : " · paylaşım kapalı"}`;

  // ---------------------------------------------------------------- A: renkli kutular
  if (v === "a")
    return (
      <>
        <Hero title="Biz" desc={<>{me.name} & {partner.name} · ortak köşeniz</>} />
        <nav aria-label="Birlikte" className="mt-1 grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className="flex flex-col items-start rounded-[1.3rem] p-3" style={{ background: toneSoft[t.tone] }}>
              <span className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: toneBg[t.tone] }}>
                <Icon name={t.icon} size={20} strokeWidth={2} />
              </span>
              <span className="mt-2 text-[15px] font-black text-ink">{t.label}</span>
              <span className="text-xs font-bold text-ink/70">{t.sub}</span>
            </Link>
          ))}
        </nav>
        <Link href="/konum" className="mt-2 flex items-center gap-3 rounded-[1.3rem] p-3" style={{ background: toneSoft.ice }}>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-ice text-white"><Icon name="pin" size={20} strokeWidth={2} /></span>
          <span className="min-w-0 flex-1 truncate text-sm font-black text-ink">{locText}</span>
          {mySharing && <span className="chip bg-sage text-white">Konumun açık</span>}
          <span className="font-black text-ink">›</span>
        </Link>
        {questionSong}
        <SectionTitle>🏆 Haftalık ortak hedef</SectionTitle>
        <div className="card p-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-baseline gap-1 font-black">
                <span className="font-serif text-4xl">{progress.total}</span>
                <span className="text-lg text-muted">/ {target} 🥕</span>
              </div>
              <div className="text-xs font-bold text-muted">
                {formatShort(week)} – {formatShort(addDays(week, 6))} · {goalsDone} kez başardınız
              </div>
            </div>
            <GoalEditor target={target} />
          </div>
          <div className="mt-3">
            <ProgressBar value={progress.total} max={target} color="var(--rose)" height={14} />
          </div>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            {reached ? "Bu haftanın hedefi tamam! İkinize de bonus havuç verildi 🎉" : `Hedefe ${target - progress.total} havuç kaldı · ulaşınca ikinize +50 🥕`}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {people.map((p) => {
            const c = colorOf(p.profile.color);
            return (
              <div key={p.profile.id} className="overflow-hidden rounded-[1.4rem] bg-surface text-center shadow-[0_2px_0_var(--line)]">
                <div className="h-10" style={{ background: c.bg }} />
                <div className="-mt-7 flex justify-center">
                  <Avatar emoji={p.profile.emoji} color={p.profile.color} size={56} ring />
                </div>
                <div className="px-3 pb-3">
                  <div className="mt-1 font-black">{p.profile.name}</div>
                  <div className="text-xs font-extrabold" style={{ color: c.dark }}>Seviye {p.level.level} · {p.level.title}</div>
                  <div className="mt-2"><ProgressBar value={p.level.intoLevel} max={p.level.needed} color={c.bg} height={8} /></div>
                  <div className="mt-2 flex items-center justify-center gap-3 text-sm">
                    <Flame streak={p.streak} lit={p.todayDone} size={16} />
                    <span className="font-black text-ice">🧊{p.profile.freezes}</span>
                    <span className="font-black text-xp-ink">{p.xp}🥕</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {badgesCompact}
        {howItWorks}
      </>
    );

  // ---------------------------------------------------------------- B: çift kartı
  if (v === "b")
    return (
      <>
        <Hero title="Biz" desc={<>{me.name} & {partner.name} · ortak köşeniz</>} />
        <div className="rounded-[1.6rem] p-4 text-white shadow-lg" style={{ background: "linear-gradient(150deg, var(--head), var(--brand-dark))" }}>
          <div className="flex items-center justify-between">
            {people.map((p, i) => (
              <div key={p.profile.id} className={`flex items-center gap-2 ${i ? "flex-row-reverse text-right" : ""}`}>
                <Avatar emoji={p.profile.emoji} color={p.profile.color} size={48} ring />
                <div>
                  <div className="font-black">{p.profile.name}</div>
                  <div className="text-xs font-semibold text-white/75">Sv. {p.level.level} · 🔥{p.streak} · 🧊{p.profile.freezes}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <div className="text-xs font-bold tracking-wide text-white/70 uppercase">Haftalık ortak hedef</div>
              <div className="font-serif text-3xl">{progress.total} <span className="text-lg text-white/70">/ {target} 🥕</span></div>
            </div>
            <div className="text-right text-xs font-semibold text-white/75">{goalsDone} kez başardınız<br />{reached ? "Bu hafta tamam 🎉" : `${target - progress.total} kaldı · +50 🥕`}</div>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-white" style={{ width: `${goalPct}%` }} />
          </div>
        </div>
        <nav aria-label="Birlikte" className="mt-4 grid grid-cols-3 gap-y-4">
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className="flex flex-col items-center text-center">
              <span className="grid h-14 w-14 place-items-center rounded-[1.1rem] bg-surface text-brand shadow-[0_3px_0_var(--line)]">
                <Icon name={t.icon} size={24} strokeWidth={2} />
              </span>
              <span className="mt-1.5 text-sm font-black text-ink">{t.label}</span>
              <span className="text-[11px] font-bold text-muted">{t.sub}</span>
            </Link>
          ))}
        </nav>
        <Link href="/konum" className="card mt-4 flex items-center gap-2 p-3 text-sm font-black">
          <span className="text-lg">📍</span>
          <span className="min-w-0 flex-1 truncate">{locText}</span>
          {mySharing && <span className="chip bg-sage-soft text-sage-ink">Konumun açık</span>}
          <span className="text-brand">›</span>
        </Link>
        {questionSong}
        <SectionTitle right={<span className="text-sm font-bold text-muted">{earnedCount(me.id) + earnedCount(partner.id)} kazanıldı</span>}>🏅 Rozetler</SectionTitle>
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
          {[me, partner].flatMap((p) =>
            BADGES.filter((b) => owned(p.id).has(b.id)).map((b) => (
              <div key={`${p.id}-${b.id}`} className="card flex w-24 shrink-0 snap-start flex-col items-center p-2.5 text-center" title={b.description}>
                <span className="text-3xl">{b.emoji}</span>
                <span className="mt-1 text-xs leading-tight font-black">{b.name}</span>
                <span className="mt-0.5 text-[10px] font-bold text-muted">{p.emoji} {p.name}</span>
              </div>
            )),
          )}
        </div>
        <details className="mt-2 px-1">
          <summary className="cursor-pointer list-none text-sm font-extrabold text-brand">Kilitli rozetleri göster ›</summary>
          <ul className="mt-2 space-y-1.5">
            {BADGES.map((b) => (
              <li key={b.id} className="flex items-center gap-2 text-sm">
                <span className="text-lg">{b.emoji}</span>
                <span className="font-extrabold">{b.name}</span>
                <span className="text-xs font-semibold text-muted">· {b.description}</span>
                <span className="ml-auto text-xs">{[me, partner].filter((p) => owned(p.id).has(b.id)).map((p) => p.emoji).join(" ")}</span>
              </li>
            ))}
          </ul>
        </details>
        {howItWorks}
      </>
    );

  // ---------------------------------------------------------------- C: sade liste
  if (v === "c")
    return (
      <>
        <Hero title="Biz" desc={<>{me.name} & {partner.name} · ortak köşeniz</>} />
        <nav aria-label="Birlikte" className="card mt-1 divide-y divide-line overflow-hidden p-0">
          {[...tiles, { href: "/konum", icon: "pin" as IconName, label: "Konum", sub: partnerLoc ? locText.replace(`${partner.name} · `, "") : mySharing ? "Açık" : "Paylaşım kapalı", tone: "ice" }].map((t) => (
            <Link key={t.href} href={t.href} className="flex items-center gap-3 px-3.5 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[0.7rem] text-white" style={{ background: toneBg[t.tone] }}>
                <Icon name={t.icon} size={19} strokeWidth={2} />
              </span>
              <span className="flex-1 text-[15px] font-black text-ink">{t.label}</span>
              <span className="text-sm font-bold text-muted">{t.sub}</span>
              <span className="text-lg font-black text-muted">›</span>
            </Link>
          ))}
        </nav>
        {questionSong}
        <SectionTitle>🏆 Bu hafta</SectionTitle>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div className="font-black">Ortak hedef · {progress.total}/{target} 🥕</div>
            <GoalEditor target={target} />
          </div>
          <div className="mt-2"><ProgressBar value={progress.total} max={target} color="var(--brand)" height={12} /></div>
          <div className="mt-1 text-xs font-bold text-muted">{reached ? "Tamam 🎉 ikinize +50 🥕 verildi" : `${target - progress.total} havuç kaldı · ${goalsDone} kez başardınız`}</div>
          <div className="mt-4 space-y-3">
            {people.map((p) => {
              const c = colorOf(p.profile.color);
              return (
                <div key={p.profile.id} className="flex items-center gap-3">
                  <Avatar emoji={p.profile.emoji} color={p.profile.color} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between">
                      <span className="font-black">{p.profile.name} <span className="text-xs font-bold" style={{ color: c.dark }}>Sv. {p.level.level} · {p.level.title}</span></span>
                      <span className="text-sm font-black text-xp-ink">{p.xp} 🥕</span>
                    </div>
                    <div className="mt-1"><ProgressBar value={p.level.intoLevel} max={p.level.needed} color={c.bg} height={7} /></div>
                    <div className="mt-1 text-xs font-bold text-muted">🔥 {p.streak} gün seri · 🧊 {p.profile.freezes} joker · 🏅 {earnedCount(p.profile.id)}/{BADGES.length} rozet</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <details className="card mt-3 p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between font-black">
            <span>🏅 Rozetler</span>
            <span className="text-sm font-bold text-muted">{earnedCount(me.id)} · {earnedCount(partner.id)} ›</span>
          </summary>
          <ul className="mt-3 space-y-2">
            {BADGES.map((b) => {
              const who = [me, partner].filter((p) => owned(p.id).has(b.id));
              return (
                <li key={b.id} className="flex items-center gap-2 text-sm">
                  <span className={`text-xl ${who.length ? "" : "opacity-35 grayscale"}`}>{b.emoji}</span>
                  <span className="min-w-0 flex-1"><span className="font-extrabold">{b.name}</span> <span className="text-xs font-semibold text-muted">· {b.description}</span></span>
                  <span className="text-sm">{who.map((p) => p.emoji).join(" ")}</span>
                </li>
              );
            })}
          </ul>
        </details>
        {howItWorks}
      </>
    );

  return (
    <>
      <Hero title="Biz" desc={<>{me.name} & {partner.name} · ortak köşeniz</>} />

      <nav aria-label="Birlikte" className="mt-1 grid grid-cols-3 gap-2">
        {[
          { href: "/liste", icon: "cart", label: "Alışveriş", sub: shopCount ? `${shopCount} ürün` : "Liste boş" },
          { href: "/hayaller", icon: "star", label: "Hayaller", sub: `${openDreams} sırada` },
          { href: "/anilar", icon: "calendar", label: "Anılar", sub: "Günler" },
          { href: "/sorular", icon: "question", label: "Sorular", sub: "Arşiv & ekle" },
          { href: "/sensiz", icon: "mail", label: "Sensiz", sub: unseenM.count ? `${unseenM.count} yeni` : "Paylaş" },
          { href: "/istatistik", icon: "chart", label: "İstatistik", sub: "30 gün" },
        ].map((t) => (
          <Link key={t.href} href={t.href} className="card flex flex-col items-center px-2 py-3 text-center">
            <span className="text-brand">
              <Icon name={t.icon as IconName} size={22} />
            </span>
            <span className="mt-1 text-sm font-black">{t.label}</span>
            <span className="text-[11px] font-semibold text-muted">{t.sub}</span>
          </Link>
        ))}
      </nav>

      <section id="soru" className="scroll-mt-24">
        <SectionTitle right={<Link href="/sorular" className="text-sm font-extrabold text-brand">Arşiv</Link>}>
          ❓ Günün sorusu
        </SectionTitle>
        <QuestionCard
          q={question}
          me={{ id: me.id, name: me.name, emoji: me.emoji }}
          partner={{ id: partner.id, name: partner.name, emoji: partner.emoji }}
        />
      </section>

      <section id="sarki" className="scroll-mt-24">
        <SectionTitle right={<Link href="/sarkilar" className="text-sm font-extrabold text-brand">Arşiv</Link>}>
          🎵 Günün şarkısı
        </SectionTitle>
        <SongCard
          mine={songs.find((x) => x.profile_id === me.id) ?? null}
          theirs={songs.find((x) => x.profile_id === partner.id) ?? null}
          partner={{ name: partner.name, emoji: partner.emoji }}
        />
      </section>

      <section id="konum" className="scroll-mt-24">
        <SectionTitle>📍 Konum</SectionTitle>
        <div className="card p-3">
          <Link href="/konum" className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2.5 text-sm font-semibold">
            <span className="text-lg">📍</span>
            <span className="min-w-0 flex-1 truncate">
              {partnerLoc
                ? `${partner.name} · ${locAgo(partnerLoc.updatedAt)}${myLoc ? ` · ${km(distanceMeters(myLoc, partnerLoc))}` : ""}`
                : `Konum${mySharing ? "" : " · paylaşım kapalı"}`}
            </span>
            {mySharing && <span className="chip bg-sage-soft text-sage-ink">Konumun açık</span>}
            <span className="font-black text-brand">›</span>
          </Link>
        </div>
      </section>

      <SectionTitle>🏆 Hedef ve rozetler</SectionTitle>
      <div className={`card p-4 ${reached ? "bg-rose-soft" : ""}`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="font-black">🏆 Haftalık ortak hedef</div>
            <div className="text-xs font-bold text-muted">
              {formatShort(week)} – {formatShort(addDays(week, 6))} · şimdiye kadar {goalsDone} kez başardınız
            </div>
          </div>
          <GoalEditor target={target} />
        </div>
        <div className="mt-3 flex items-baseline justify-between font-black">
          <span className="text-3xl">{progress.total}</span>
          <span className="text-muted">/ {target} 🥕</span>
        </div>
        <div className="mt-1">
          <ProgressBar value={progress.total} max={target} color="var(--rose)" height={18} />
        </div>
        {/* Kim ne kadar katkı verdi */}
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-line">
          {people.map((p) => (
            <div
              key={p.profile.id}
              style={{
                width: `${progress.total ? ((progress.byProfile.get(p.profile.id) ?? 0) / Math.max(progress.total, target)) * 100 : 0}%`,
                background: colorOf(p.profile.color).bg,
              }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-sm font-bold">
          {people.map((p) => (
            <span key={p.profile.id} className="flex items-center gap-1">
              {p.profile.emoji} {p.profile.name}: {progress.byProfile.get(p.profile.id) ?? 0} 🥕
            </span>
          ))}
        </div>
        <p className="mt-2 text-sm font-semibold text-muted">
          {reached
            ? "Bu haftanın hedefi tamam! İkinize de bonus havuç verildi 🎉"
            : `Hedefe ${target - progress.total} havuç kaldı. Ulaşınca ikinize de +50 🥕!`}
          <br />
          Sadece 💞 ortak görevler bu hedefi ilerletir; kendi görevleriniz saymaz.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {people.map((p) => {
          const c = colorOf(p.profile.color);
          return (
            <div key={p.profile.id} className="card flex flex-col items-center p-4 text-center">
              <Avatar emoji={p.profile.emoji} color={p.profile.color} size={60} />
              <div className="mt-2 font-black">{p.profile.name}</div>
              <div className="text-xs font-extrabold" style={{ color: c.dark }}>
                Seviye {p.level.level} · {p.level.title}
              </div>
              <div className="mt-2 w-full">
                <ProgressBar value={p.level.intoLevel} max={p.level.needed} color={c.bg} height={10} />
              </div>
              <div className="mt-2 flex items-center gap-3 text-sm">
                <Flame streak={p.streak} lit={p.todayDone} size={18} />
                <span className="font-black text-ice">🧊{p.profile.freezes}</span>
              </div>
              <div className="mt-1 text-xs font-bold text-muted">
                {p.xp} 🥕 toplam · en uzun seri {Math.max(p.profile.best_streak, p.streak)}
              </div>
            </div>
          );
        })}
      </div>

      {[me, partner].map((p) => {
        const mine = owned(p.id);
        return (
          <section key={p.id}>
            <SectionTitle right={<span className="text-sm font-bold text-muted">{mine.size}/{BADGES.length}</span>}>
              {p.emoji} {p.id === me.id ? "Rozetlerin" : `${p.name} rozetleri`}
            </SectionTitle>
            <div className="grid grid-cols-4 gap-2">
              {BADGES.map((b) => {
                const has = mine.has(b.id);
                return (
                  <div
                    key={b.id}
                    className={`flex flex-col items-center rounded-2xl p-2 text-center ${has ? "bg-surface shadow-[0_3px_0_var(--line)]" : "bg-line/50"}`}
                    title={b.description}
                  >
                    <span className={`text-3xl ${has ? "" : "opacity-30 grayscale"}`}>{has ? b.emoji : "🔒"}</span>
                    <span className={`mt-1 text-[11px] leading-tight font-extrabold ${has ? "" : "text-muted"}`}>
                      {b.name}
                    </span>
                    {!has && <span className="mt-0.5 text-[9px] leading-tight font-semibold text-muted">{b.description}</span>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <div className="card mt-6 p-4 text-sm font-semibold text-muted">
        <div className="mb-1 font-black text-ink">Nasıl çalışır?</div>
        <ul className="list-inside list-disc space-y-1">
          <li>Görev bitirince 🥕 havuç kazanırsın. Toplam havucun arttıkça seviye atlarsın; mağazada harcaman seviyeni düşürmez.</li>
          <li>O günün tüm görevlerini bitirirsen 🔥 serin bir gün uzar.</li>
          <li>Bir gün kaçırırsan 🧊 joker otomatik devreye girer ve serini korur. Her ay 2 joker yenilenir.</li>
          <li>7 ve 30 günlük serilerde bonus havuç var.</li>
          <li>Haftalık ortak hedefi sadece 💞 ortak görevler doldurur. Ulaşırsanız ikinize de +50 🥕.</li>
        </ul>
      </div>
    </>
  );
}
