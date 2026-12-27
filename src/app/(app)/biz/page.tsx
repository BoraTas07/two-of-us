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

type Variant = "2" | "now";

export default async function UsPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const vq = (await searchParams).v;
  const v: Variant = vq === "2" ? vq : "now";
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

  // ---------------------------------------------------------------- 2: açık cam, renkli lekeler, skor tablosu
  if (v === "2")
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
              <div className="mt-1 text-center text-xs font-bold text-ink/70">{goalLine}</div>
            </div>
          </div>
          <nav aria-label="Bölümler" className="relative mt-4 grid grid-cols-2 gap-3">
            {cats.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className={`relative flex h-32 flex-col justify-between overflow-hidden rounded-[1.6rem] p-4 transition active:scale-[0.97] ${glassLight}`}
                style={{ backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${c.tone} 22%, transparent), transparent 65%)` }}
              >
                <span aria-hidden className="pointer-events-none absolute -right-5 -bottom-5 opacity-[0.13]" style={{ color: c.tone }}>
                  <Icon name={c.icon} size={104} strokeWidth={1.4} />
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-2xl text-white shadow-[0_6px_14px_rgba(0,0,0,.15)]" style={{ background: c.tone }}>
                  <Icon name={c.icon} size={22} strokeWidth={2} />
                </span>
                <span className="relative min-w-0">
                  <span className="block text-[17px] leading-tight font-black text-ink">{c.label}</span>
                  <span className="mt-0.5 block truncate text-[13px] font-semibold text-ink/65">{c.sub}</span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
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
