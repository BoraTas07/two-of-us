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
  partly: "Parçalı bulutlu",
  cloudy: "Bulutlu",
  fog: "Sisli",
  rain: "Yağmurlu",
  snow: "Karlı",
  storm: "Fırtınalı",
};

function emojiOf(k: Kind, day: boolean) {
  return { clear: day ? "☀️" : "🌙", partly: day ? "⛅" : "☁️", cloudy: "☁️", fog: "🌫️", rain: "🌧️", snow: "❄️", storm: "⛈️" }[k];
}

/** Kartın arka planı: havaya ve gündüz/geceye göre */
function backgroundOf(k: Kind, day: boolean) {
  if (!day) {
    if (k === "clear") return "linear-gradient(160deg,#1d2b53 0%,#3b3f7a 60%,#6b5b95 100%)";
    if (k === "snow") return "linear-gradient(160deg,#3a4a6b,#7d8fb3)";
    if (k === "rain" || k === "storm") return "linear-gradient(160deg,#1f2937,#374a5e)";
    return "linear-gradient(160deg,#2b3242,#4b5568)";
  }
  return {
    clear: "linear-gradient(160deg,#4fa3e8 0%,#7cc3f0 55%,#ffd88a 100%)",
    partly: "linear-gradient(160deg,#5c9bd6 0%,#9cc3e4 60%,#e9eef3 100%)",
    cloudy: "linear-gradient(160deg,#8a9bb0,#c3ccd8)",
    fog: "linear-gradient(160deg,#a9b1ba,#dfe3e7)",
    rain: "linear-gradient(160deg,#4b6078,#7f93a8)",
    snow: "linear-gradient(160deg,#a8c6e6,#eef5fc)",
    storm: "linear-gradient(160deg,#3b3355,#6a5f86)",
  }[k];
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

export default function WeatherCard({ dayNum, monthName, weekdayName, hint }: { dayNum: number; monthName: string; weekdayName: string; hint: Coords | null }) {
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
  const light = !!k && day && (k === "snow" || k === "fog" || k === "partly");
  return (
    <div
      className={`relative w-[8.6rem] shrink-0 overflow-hidden rounded-[1.4rem] border border-white/30 p-3 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] ${light ? "text-[#2a3340]" : "text-white"}`}
      style={{ background: k ? backgroundOf(k, day) : "rgb(255 255 255 / 0.14)", backdropFilter: k ? undefined : "blur(12px)" }}
      aria-label={`${dayNum} ${monthName} ${weekdayName}${w && k ? `, ${TEXT[k]}, ${w.temp} derece` : ""}`}
    >
      {k === "rain" || k === "storm" ? <span aria-hidden className="weather-rain" /> : null}
      {k === "snow" ? <span aria-hidden className="weather-snow" /> : null}
      <span aria-hidden className="pointer-events-none absolute top-2 right-2 text-[34px] leading-none drop-shadow-[0_4px_8px_rgb(0_0_0/0.15)]">
        {k ? emojiOf(k, day) : ""}
      </span>
      <div className="relative">
        <div className="font-serif text-[2.1rem] leading-none">{dayNum}</div>
        <div className="mt-1 text-[12px] leading-tight font-semibold opacity-90">
          {monthName}
          <br />
          {weekdayName}
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 border-t border-current/20 pt-1.5">
          {w && k ? (
            <>
              <span className="text-lg leading-none font-bold">{w.temp}°</span>
              <span className="truncate text-[11px] font-semibold opacity-85">{TEXT[k]}</span>
            </>
          ) : (
            <span className="text-[11px] font-semibold opacity-75">{failed ? "Hava bilgisi yok" : "Hava durumu…"}</span>
          )}
        </div>
        {w && (
          <div className="text-[10px] font-semibold opacity-75">
            ↑ {w.max}° · ↓ {w.min}°
          </div>
        )}
      </div>
    </div>
  );
}
