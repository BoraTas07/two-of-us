import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatLong, nowHM } from "@/lib/time";
import { todayView } from "@/lib/views";
import { Avatar, Blobs, SectionTitle } from "@/components/ui";
import type { TaskItem } from "@/lib/views";
import Hero from "@/components/hero";
import { Icon } from "@/components/icons";
import TaskCard from "@/components/task-card";
import PendingCard from "@/components/pending-card";
import PushBanner from "@/components/push-banner";
import NudgeButton from "@/components/nudge-button";
import { pendingRewardCounts } from "@/lib/shop";
import { objectionsToAnswer } from "@/lib/objections";
import { SwapOffer } from "@/components/swap";
import { currentTheme } from "@/lib/theme-server";

function Notice({ href, icon, tone, children }: { href: string; icon: string; tone: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm ${tone}`}>
      <span className="text-lg leading-none">{icon}</span>
      <span className="min-w-0 flex-1 truncate font-semibold">{children}</span>
      <span className="font-black text-brand">›</span>
    </Link>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 mb-2 px-1 text-[11px] font-semibold tracking-wider text-ink/60 uppercase">{children}</div>;
}

function greeting() {
  const h = Number(nowHM().slice(0, 2));
  if (h < 5) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

function Ring({ pct, size = 64 }: { pct: number; size?: number }) {
  const R = 26,
    C = 2 * Math.PI * R;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
        <circle cx="30" cy="30" r={R} fill="none" stroke="color-mix(in srgb, var(--brand) 15%, transparent)" strokeWidth="6" />
        <circle
          cx="30"
          cy="30"
          r={R}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(C * pct) / 100} ${C}`}
        />
      </svg>
      <span className="font-serif text-lg">%{pct}</span>
    </span>
  );
}

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const gq = (await searchParams).g;
  const look = gq === "1" || gq === "2" || gq === "3" ? gq : null;
  const { me, partner } = await requireUser();
  const v = await todayView(me, partner);
  const rewards = await pendingRewardCounts(me.id);
  const toAnswer = await objectionsToAnswer(me.id);
  const theme = await currentTheme();
  const people = {
    me: { id: me.id, name: me.name, emoji: me.emoji, color: me.color },
    partner: {
      id: partner.id,
      name: partner.name,
      emoji: partner.emoji,
      color: partner.color,
    },
  };
  const myCount = v.me.todayCount;
  const allDone = myCount.due > 0 && myCount.done >= myCount.due;

  const pct = myCount.due ? Math.round((myCount.done / myCount.due) * 100) : 0;
  const planText =
    myCount.due === 0
      ? "Bugün planlı görevin yok."
      : allDone
        ? "Bugünlük hepsi tamam. Serin güvende."
        : `${myCount.due - myCount.done} görevin kaldı; hepsini bitirirsen serin büyür.`;
  const everything = [...v.mine, ...v.shared];
  const todo = everything.filter((t) => !t.done);
  const finished = everything.filter((t) => t.done);
  const timeline = [...todo.sort((a, b) => (a.remindTime ?? "99").localeCompare(b.remindTime ?? "99")), ...finished];
  const groups: { title: string; items: TaskItem[] }[] = [
    {
      title: "🌱 Alışkanlıklar",
      items: v.mine.filter((t) => t.kind === "habit"),
    },
    {
      title: "🔁 Tekrarlayan",
      items: v.mine.filter((t) => t.kind === "recurring"),
    },
    {
      title: "📌 Tek seferlik",
      items: v.mine.filter((t) => t.kind === "once"),
    },
    { title: "💞 Birlikte", items: v.shared },
  ]
    .filter((g) => g.items.length)
    .map((g) => ({
      ...g,
      items: [...g.items.filter((t) => !t.done), ...g.items.filter((t) => t.done)],
    }));

  return (
    <>
      <Hero
        big
        sub={`Bugün · ${formatLong(v.today)}`}
        title={
          theme.greeting ?? (
            <>
              {greeting()},<br />
              {me.name}.
            </>
          )
        }
      >
        <div className="mt-4 flex gap-2">
          {v.week.map((d) => (
            <div
              key={d.day}
              className={`flex-1 rounded-2xl py-1.5 text-center text-[11px] ${d.today ? "bg-[#f6ece4] text-head" : "bg-white/12 text-white/75"}`}
            >
              {d.wd}
              <b className={`block font-serif text-[17px] leading-tight font-medium ${d.today ? "text-head" : "text-white"}`}>{d.num}</b>
              <span
                className={`mx-auto mt-0.5 block h-1 w-1 rounded-full ${d.done ? (d.today ? "bg-head" : "bg-white") : "bg-transparent"}`}
              />
            </div>
          ))}
        </div>
      </Hero>

      <div className="mt-3 space-y-2 empty:hidden">
        <PushBanner />
        {toAnswer.map((o) => (
          <Notice key={o.id} href={`/gorevler/${o.task_id}`} icon="⚖️" tone="bg-warn-soft">
            <b>{partner.name} itiraz etti</b> · {o.emoji} {o.title}
            {o.kind === "amount" ? ` · ${o.proposed_xp} 🥕 öneriyor` : ""}
          </Notice>
        ))}
        {rewards.toFulfill > 0 && (
          <Notice href="/magaza" icon="🎀" tone="bg-rose-soft">
            <b>
              {partner.name} senden {rewards.toFulfill > 1 ? `${rewards.toFulfill} ödül` : "bir ödül"} talep ediyor
            </b>{" "}
            · teslim edince işaretle
          </Notice>
        )}
      </div>

      {v.swapOffers.length > 0 && (
        <div id="takas" className="mt-3 scroll-mt-24 space-y-2">
          {v.swapOffers.map((o) => (
            <SwapOffer key={o.id} id={o.id} title={o.title} emoji={o.emoji} xp={o.xp} bonus={o.bonus} partnerName={partner.name} />
          ))}
        </div>
      )}

      {v.pending.length > 0 && (
        <div id="onay" className="scroll-mt-24">
          <SectionTitle>🙋 {partner.name} onayını bekliyor</SectionTitle>
          <div className="space-y-2">
            {v.pending.map((p) => (
              <PendingCard key={p.id} p={p} partnerName={partner.name} />
            ))}
          </div>
        </div>
      )}

      {look ? (
        <div className="relative isolate -mx-4 mt-3 px-4 pb-1">
          <Blobs />
          {/* Özet: ilerleme halkası */}
          <div className="glass flex items-center gap-4 rounded-[1.5rem] p-4">
            <Ring pct={pct} />
            <div className="min-w-0">
              <h2 className="text-xl">Bugünün planı</h2>
              <div className="text-sm font-semibold text-ink/70">
                {myCount.done}/{myCount.due} görev tamam
              </div>
              <p className="mt-0.5 text-xs text-ink/60">{planText}</p>
            </div>
          </div>
          {look === "1" && (
            <>
              {todo.length > 0 && <GroupTitle>Sıradaki · {todo.length}</GroupTitle>}
              <div className="space-y-2">
                {todo.map((t) => (
                  <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} look="glass" />
                ))}
              </div>
              {finished.length > 0 && (
                <details className="group mt-3">
                  <summary className="cursor-pointer list-none px-1 text-sm font-semibold text-ink/70">
                    ✓ Tamamlananlar · {finished.length} <span className="group-open:hidden">▾</span>
                    <span className="hidden group-open:inline">▴</span>
                  </summary>
                  <div className="mt-2 space-y-2">
                    {finished.map((t) => (
                      <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} look="glass" />
                    ))}
                  </div>
                </details>
              )}
            </>
          )}
          {look === "2" && (
            <div className="glass mt-3 rounded-[1.5rem] px-3 py-2">
              {timeline.map((t, i) => (
                <div key={t.id} className="flex gap-2">
                  <div className="w-11 shrink-0 pt-4 text-right text-xs font-semibold text-ink/60">
                    {t.remindTime ?? (t.kind === "habit" ? "gün içi" : "—")}
                  </div>
                  <div className="relative flex w-4 shrink-0 justify-center">
                    <span
                      className={`absolute top-0 bottom-0 w-px ${i === 0 ? "top-5" : ""} ${i === timeline.length - 1 ? "bottom-auto h-5" : ""} bg-ink/15`}
                    />
                    <span
                      className={`relative mt-[18px] h-2.5 w-2.5 rounded-full ${t.done ? "bg-brand" : "border-2 border-brand bg-surface"}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <TaskCard item={t} me={people.me} partner={people.partner} today={v.today} variant="row" look="glass" />
                  </div>
                </div>
              ))}
              {timeline.length === 0 && <p className="py-4 text-center text-sm text-muted">Bugün sana ait görev yok. Keyfine bak.</p>}
            </div>
          )}
          {look === "3" &&
            groups.map((g) => (
              <div key={g.title} className="glass mt-3 rounded-[1.5rem] px-4 pt-3 pb-1">
                <div className="flex items-center gap-2">
                  <h3 className="flex-1 font-serif text-lg">{g.title}</h3>
                  <span className="text-xs font-semibold text-ink/60">
                    {g.items.filter((t) => t.done).length}/{g.items.length}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{
                      width: `${(g.items.filter((t) => t.done).length / g.items.length) * 100}%`,
                    }}
                  />
                </div>
                <div className="divide-y divide-white/70">
                  {g.items.map((t) => (
                    <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} variant="row" look="glass" />
                  ))}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="card mt-4 px-4 pt-4 pb-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">Bugünün planı</h2>
            <span className="text-xs text-muted">
              {myCount.done} / {myCount.due} · %{pct}
            </span>
          </div>
          <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-line/70">
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted">
            {myCount.due === 0
              ? "Bugün planlı görevin yok."
              : allDone
                ? "Bugünlük hepsi tamam. Serin güvende."
                : `${myCount.due - myCount.done} görevin kaldı; hepsini bitirirsen serin büyür.`}
          </p>
          <div className="mt-1 divide-y divide-line/70">
            {v.mine.map((t) => (
              <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} variant="row" />
            ))}
          </div>
          {v.shared.length > 0 && (
            <>
              <div className="mt-2 border-t border-line/70 pt-3 text-[11px] font-semibold tracking-wider text-muted uppercase">
                Birlikte
              </div>
              <div className="divide-y divide-line/70">
                {v.shared.map((t) => (
                  <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} variant="row" />
                ))}
              </div>
            </>
          )}
          {v.mine.length === 0 && v.shared.length === 0 && (
            <p className="py-4 text-center text-sm text-muted">Bugün sana ait görev yok. Keyfine bak.</p>
          )}
        </div>
      )}

      <div className={`mt-3 rounded-[1.25rem] bg-accent p-4 text-[#f3efe6] ${theme.def.plaid ? "ekose" : ""}`}>
        <div className="flex items-center gap-3">
          <Avatar emoji={partner.emoji} color={partner.color} size={42} />
          <div className="min-w-0 flex-1">
            <div className="font-serif text-lg leading-tight">
              {partner.name} bugün ·{" "}
              {v.partner.todayCount.due === 0 ? "plan yok" : `${v.partner.todayCount.done}/${v.partner.todayCount.due}`}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-xs opacity-80">
              <Icon name="flame" size={13} /> {v.partner.streak} gün seri
              {v.partner.todayDone ? " · bugün tamam" : ""}
            </div>
          </div>
          {!v.partner.todayDone && v.partner.todayCount.due > 0 && <NudgeButton name={partner.name} compact />}
        </div>
        {v.theirs.length > 0 && (
          <details className="group mt-3">
            <summary className="cursor-pointer list-none text-sm font-semibold opacity-90">
              <span className="group-open:hidden">Görevlerini gör ▾</span>
              <span className="hidden group-open:inline">Gizle ▴</span>
            </summary>
            <div className="mt-2 space-y-2 text-ink">
              {v.theirs.map((t) => (
                <TaskCard key={t.id} item={t} me={people.me} partner={people.partner} today={v.today} subsOpen={false} />
              ))}
            </div>
          </details>
        )}
      </div>

      <Link href="/biz" className="card mt-3 flex items-center gap-3 px-4 py-3 text-sm">
        <span className="font-serif text-base">Ortak hedef</span>
        <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-line/70">
          <div
            className="h-full rounded-full bg-accent"
            style={{
              width: `${Math.min(100, Math.round((v.goal.total / Math.max(1, v.goal.target)) * 100))}%`,
            }}
          />
        </div>
        <span className="text-xs text-muted">
          {Math.min(v.goal.total, v.goal.target)}/{v.goal.target}
        </span>
      </Link>
    </>
  );
}
