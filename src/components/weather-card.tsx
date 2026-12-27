"use client";

import { useEffect, useState } from "react";

// Bugün sayfasındaki tarih + hava durumu kartı. Hava durumu Open-Meteo'dan (anahtarsız, ücretsiz)
// telefonun kendisi tarafından alınır; konum yaklaşık (2 ondalık) gönderilir. Sonuç 30 dk saklanır.

type Coords = { lat: number; lng: number };
type Weather = { temp: number; code: number; day: boolean; max: number; min: number; at: number };

const KEY = "weather-v1";
const POS_KEY = "weather-pos";
const FALLBACK: Coords = { lat: 41.01, lng: 28.98 }; // İstanbul

type Kind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

function kindOf(code: number): Kind {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain"; // 51-67, 80-82
}

const TEXT: Record<Kind, string> = {
  clear: "Açık",
  partly: "Az bulutlu",
  cloudy: "Bulutlu",
  fog: "Sisli",
  rain: "Yağmurlu",
  snow: "Karlı",
  storm: "Fırtınalı",
};

const ln = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** İnce çizgi hava simgeleri */
function WIcon({ k, day, size = 18 }: { k: Kind; day: boolean; size?: number }) {
  const cloud = <path {...ln} d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.2 9.1 4.5 4.5 0 0 0 7 18z" />;
  const body =
    k === "clear" ? (
      day ? (
        <>
          <circle {...ln} cx="12" cy="12" r="4" />
          <path {...ln} d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
        </>
      ) : (
        <path {...ln} d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />
      )
    ) : k === "partly" ? (
      <>
        <path {...ln} d="M9.5 6.2A4 4 0 0 1 15.8 9" />
        <path {...ln} d="M9 3.5v1M4.5 8H5.5M5.8 4.8l.7.7" />
        <path {...ln} d="M8 20h9a3.5 3.5 0 0 0 .5-6.96A4.8 4.8 0 0 0 8.3 12.2 3.9 3.9 0 0 0 8 20z" />
      </>
    ) : k === "cloudy" ? (
      cloud
    ) : k === "fog" ? (
      <path {...ln} d="M4 9h16M6 13h12M4 17h16" />
    ) : k === "snow" ? (
      <path {...ln} d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5" />
    ) : k === "storm" ? (
      <>
        <path {...ln} d="M7 15h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.2 6.1 4.5 4.5 0 0 0 7 15z" />
        <path {...ln} d="m12.5 15-2 4h3l-2 3" />
      </>
    ) : (
      <>
        <path {...ln} d="M7 15h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.2 6.1 4.5 4.5 0 0 0 7 15z" />
        <path {...ln} d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5" />
      </>
    );
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0">
      {body}
    </svg>
  );
}

/** Kartın arkasında havaya uygun hafif efekt (renkli arka plan yok, sadece ışık ve doku) */
function Effect({ k, day }: { k: Kind; day: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {k === "clear" && day && <span className="wx-sun" />}
      {k === "clear" && !day && (
        <>
          <span className="wx-moon" />
          <span className="wx-stars" />
        </>
      )}
      {(k === "partly" || k === "cloudy") && (
        <>
          {k === "partly" && day && <span className="wx-sun wx-sun-soft" />}
          <span className="wx-cloud" />
          <span className="wx-cloud wx-cloud-2" />
        </>
      )}
      {k === "fog" && <span className="wx-fog" />}
      {(k === "rain" || k === "storm") && <span className="weather-rain" />}
      {k === "storm" && <span className="wx-flash" />}
      {k === "snow" && <span className="weather-snow" />}
    </span>
  );
}

async function fetchWeather(c: Coords): Promise<Weather> {
  const u =
    `https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lng.toFixed(2)}` +
    "&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1";
  const r = await fetch(u);
  if (!r.ok) throw new Error("hava");
  const j = await r.json();
  return {
    temp: Math.round(j.current.temperature_2m),
    code: j.current.weather_code,
    day: j.current.is_day === 1,
    max: Math.round(j.daily.temperature_2m_max[0]),
    min: Math.round(j.daily.temperature_2m_min[0]),
    at: Date.now(),
  };
}

function savedPos(): Coords | null {
  try {
    return JSON.parse(localStorage.getItem(POS_KEY) ?? "null");
  } catch {
    return null;
  }
}

function askPosition(): Promise<Coords | null> {
  return new Promise((res) => {
    if (!("geolocation" in navigator)) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => res(null),
      { timeout: 8000, maximumAge: 6 * 3600 * 1000, enableHighAccuracy: false },
    );
  });
}

export default function WeatherCard({
  dayNum,
  monthName,
  weekdayName,
  hint,
  look,
}: {
  dayNum: number;
  monthName: string;
  weekdayName: string;
  hint: Coords | null;
  look?: string;
}) {
  const [w, setW] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cached: Weather | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
        if (cached) setW(cached);
        if (cached && Date.now() - cached.at < 30 * 60 * 1000) return;
      } catch {}
      let pos = hint ?? savedPos();
      if (!pos) {
        pos = await askPosition();
        if (pos) localStorage.setItem(POS_KEY, JSON.stringify({ lat: +pos.lat.toFixed(2), lng: +pos.lng.toFixed(2) }));
      }
      try {
        const fresh = await fetchWeather(pos ?? FALLBACK);
        if (!alive) return;
        setW(fresh);
        localStorage.setItem(KEY, JSON.stringify(fresh));
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [hint]);

  const k = w ? kindOf(w.code) : null;
  const day = w?.day ?? true;
  const label = `${dayNum} ${monthName} ${weekdayName}${w && k ? `, ${TEXT[k]}, ${w.temp} derece` : ""}`;
  const weatherLine =
    w && k ? (
      <span className="flex items-center gap-1.5">
        <WIcon k={k} day={day} size={17} />
        <span className="text-[15px] font-semibold">{w.temp}°</span>
        <span className="truncate text-[12px] opacity-80">{TEXT[k]}</span>
      </span>
    ) : (
      <span className="text-[12px] opacity-70">{failed ? "Hava bilgisi yok" : "Hava durumu…"}</span>
    );
  const glass = "border border-white/25 bg-white/[0.12] shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_30px_-12px_rgb(0_0_0/0.4)] backdrop-blur-md";

  // 2: kutusuz, sağa yaslı yazı; efekt yazının arkasında hafifçe parlar
  if (look === "2")
    return (
      <div className="relative w-[8.4rem] shrink-0 py-2 pr-1 text-right text-white" aria-label={label}>
        {k && (
          <span className="absolute -inset-x-3 -inset-y-2 [mask-image:radial-gradient(closest-side,black,transparent)]">
            <Effect k={k} day={day} />
          </span>
        )}
        <div className="relative">
          <div className="text-[12px] font-semibold tracking-[0.18em] uppercase opacity-75">{weekdayName}</div>
          <div className="mt-0.5 text-[22px] leading-tight font-medium">
            {dayNum} {monthName}
          </div>
          <div className="mt-1.5 flex justify-end">{weatherLine}</div>
        </div>
      </div>
    );

  // 3: cam kapsül, büyük gün adı
  if (look === "3")
    return (
      <div className={`relative w-[8.8rem] shrink-0 overflow-hidden rounded-[1.6rem] px-3.5 py-3 text-white ${glass}`} aria-label={label}>
        {k && <Effect k={k} day={day} />}
        <div className="relative">
          <div className="text-[24px] leading-none font-light">{weekdayName}</div>
          <div className="mt-1 text-[13px] font-medium opacity-80">
            {dayNum} {monthName}
          </div>
          <div className="mt-3">{weatherLine}</div>
        </div>
      </div>
    );

  // 1 (varsayılan): cam kart
  return (
    <div className={`relative w-[8.6rem] shrink-0 overflow-hidden rounded-[1.4rem] p-3 text-white ${glass}`} aria-label={label}>
      {k && <Effect k={k} day={day} />}
      <div className="relative">
        <div className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-70">{weekdayName}</div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-[30px] leading-none font-semibold tracking-tight">{dayNum}</span>
          <span className="text-[14px] font-medium opacity-85">{monthName}</span>
        </div>
        <div className="mt-2.5 border-t border-white/20 pt-2">{weatherLine}</div>
      </div>
    </div>
  );
}
