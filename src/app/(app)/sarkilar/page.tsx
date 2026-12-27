import Hero from "@/components/hero";
import { requireUser } from "@/lib/auth";
import { songHistory, songsForDay } from "@/lib/songs";
import { formatLong, formatRelative, todayStr } from "@/lib/time";
import SongCard, { SongPlayer } from "@/components/song-card";
import { Empty, SectionTitle } from "@/components/ui";

export const metadata = { title: "Şarkılarımız — Two Of Us" };

export default async function SongsPage() {
  const { me, partner } = await requireUser();
  const today = todayStr();
  const [all, todays] = await Promise.all([songHistory(90), songsForDay(today)]);
  const songs = all.filter((s) => s.day !== today);
  const days = [...new Set(songs.map((s) => s.day))];

  return (
    <>
      <Hero back="/biz" title="Şarkılarımız" desc="Her gün birbirinize bir şarkı." />

      <section id="bugun" className="scroll-mt-24">
        <SectionTitle>🎵 Günün şarkısı</SectionTitle>
        <SongCard
          mine={todays.find((x) => x.profile_id === me.id) ?? null}
          theirs={todays.find((x) => x.profile_id === partner.id) ?? null}
          partner={{ name: partner.name, emoji: partner.emoji }}
        />
      </section>
      <SectionTitle>📼 Arşiv</SectionTitle>

      {days.length === 0 ? (
        <div>
          <Empty emoji="🎵">Önceki günlerden şarkı yok. Bugünün şarkısını yukarıdan paylaş!</Empty>
        </div>
      ) : (
        <div className="space-y-4">
          {days.map((d) => (
            <section key={d}>
              <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
                {formatRelative(d, today) === formatLong(d) ? formatLong(d) : `${formatRelative(d, today)} · ${formatLong(d)}`}
              </h2>
              <div className="space-y-2">
                {songs
                  .filter((s) => s.day === d)
                  .map((s) => {
                    const who = s.profile_id === me.id ? me : partner;
                    return (
                      <div key={s.id} className="card flex items-start gap-3 p-3">
                        <span className="text-2xl" title={who.name}>
                          {who.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-black leading-snug">{s.title}</div>
                          {s.artist && <div className="text-sm font-semibold text-muted">{s.artist}</div>}
                          {s.note && <p className="mt-1 text-sm italic">&ldquo;{s.note}&rdquo;</p>}
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <SongPlayer song={s} compact />
                            {s.reaction && (
                              <span className="chip bg-rose-soft text-ink">
                                {s.reaction} {s.profile_id === me.id ? partner.name : "Sen"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
