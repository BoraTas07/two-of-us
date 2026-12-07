"use client";

import { useEffect, useState } from "react";
import LocationMap, { type MapPerson } from "./location-map";

type Loc = { lat: number; lng: number; accuracy: number | null; updatedAt: string };
type Person = { id: number; name: string; emoji: string; color: string; sharing: boolean; loc: Loc | null };
export type LiveData = { me: Person; partner: Person; now: string };

function meters(a: Loc, b: Loc) {
  const R = 6371000;
  const toR = (x: number) => (x * Math.PI) / 180;
  const h =
    Math.sin(toR(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(toR(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function distanceText(m: number): string {
  if (m < 50) return "yan yanasınız 💞";
  if (m < 1000) return `aranızda ~${Math.round(m / 10) * 10} m`;
  return `aranızda ~${(m / 1000).toLocaleString("tr-TR", { maximumFractionDigits: m < 10000 ? 1 : 0 })} km`;
}

function ago(sec: number): string {
  if (sec < 10) return "şimdi";
  if (sec < 60) return `${sec} sn önce`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} dk önce`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} saat önce` : `${Math.round(h / 24)} gün önce`;
}

/** Canlı takip: 3 saniyede bir yeni konumu alır, harita yeniden kurulmadan işaretçiler kayar */
export default function LiveLocation({ initial }: { initial: LiveData }) {
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(() => Date.parse(initial.now));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch("/api/konum", { cache: "no-store" });
          if (r.ok) setData(await r.json());
        } catch {
          // bağlantı yoksa bir sonrakinde dener
        }
      }
      timer = setTimeout(poll, 3000);
    };
    timer = setTimeout(poll, 3000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(tick);
    };
  }, []);

  const people: MapPerson[] = [data.partner, data.me]
    .filter((p) => p.loc)
    .map((p) => ({ name: p.name, emoji: p.emoji, color: p.color, ...p.loc! }));
  const p = data.partner;
  const age = p.loc ? Math.max(0, Math.round((now - Date.parse(p.loc.updatedAt)) / 1000)) : null;
  const live = age !== null && age < 45;

  return (
    <div className="card p-3">
      {people.length ? (
        <LocationMap people={people} />
      ) : (
        <div className="flex h-48 flex-col items-center justify-center text-center text-sm font-semibold text-muted">
          <span className="text-4xl">🗺️</span>
          İkiniz de konum paylaşmıyorsunuz.
        </div>
      )}
      <div className="mt-3 flex items-center gap-3 px-1">
        <span className="text-2xl">{p.emoji}</span>
        <div className="min-w-0 flex-1 text-sm">
          <div className="flex items-center gap-2 font-semibold">
            {p.name}
            {live ? (
              <span className="flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[11px] text-sage-ink">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                </span>
                Canlı
              </span>
            ) : (
              p.loc && <span className="text-xs font-normal text-muted">son görülme {ago(age!)}</span>
            )}
          </div>
          <div className="text-muted">
            {p.loc
              ? data.me.loc
                ? distanceText(meters(data.me.loc, p.loc)) + (p.loc.accuracy ? ` · ±${Math.round(p.loc.accuracy)} m` : "")
                : "Mesafe için senin konumun da gerekli"
              : p.sharing
                ? "Uygulamayı açınca konumu burada canlı görünecek."
                : "Konumunu paylaşmıyor."}
          </div>
        </div>
        {p.loc && (
          <a href={`https://www.google.com/maps?q=${p.loc.lat},${p.loc.lng}`} target="_blank" rel="noopener" className="chip bg-line px-3 py-1.5 text-ink">
            Haritada aç
          </a>
        )}
      </div>
    </div>
  );
}
